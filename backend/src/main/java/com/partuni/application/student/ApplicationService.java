package com.partuni.application.student;

import com.partuni.application.domain.ApplicationViews;
import com.partuni.application.domain.SubmittedInformationRepository;
import com.partuni.application.domain.SubmittedInformation;
import com.partuni.application.domain.ApplicationStatusHistoryRepository;
import com.partuni.application.domain.ApplicationStatusHistory;
import com.partuni.application.domain.ApplicationStatus;
import com.partuni.application.domain.ApplicationRepository;
import com.partuni.application.domain.Application;
import com.partuni.common.Emails;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.cv.CVFile;
import com.partuni.cv.CVService;
import com.partuni.cv.CVVersion;
import com.partuni.job.domain.JobPosting;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobAvailability;
import com.partuni.profile.ProfileService;
import com.partuni.profile.StudentProfile;
import com.partuni.profile.StudentProfileRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** UC09 Apply for job (backend-design D2, api.md check order A16). */
@Service
public class ApplicationService {

    static final int COVER_NOTE_MAX = 1000;

    private final ApplicationRepository applications;
    private final SubmittedInformationRepository submittedInfo;
    private final ApplicationStatusHistoryRepository history;
    private final StudentProfileRepository profiles;
    private final JobAccess jobAccess;
    private final CVService cvService;
    private final ProfileService profileService;
    private final ObjectMapper json;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final ApplicationViews views;

    public ApplicationService(ApplicationRepository applications, SubmittedInformationRepository submittedInfo,
                              ApplicationStatusHistoryRepository history, StudentProfileRepository profiles,
                              JobAccess jobAccess, CVService cvService, ProfileService profileService, ObjectMapper json,
                              PlatformTransactionManager txManager, Clock clock,
                              ApplicationViews views) {
        this.applications = applications;
        this.submittedInfo = submittedInfo;
        this.history = history;
        this.profiles = profiles;
        this.jobAccess = jobAccess;
        this.cvService = cvService;
        this.profileService = profileService;
        this.json = json;
        this.tx = new TransactionTemplate(txManager);
        this.clock = clock;
        this.views = views;
    }

    /**
     * Submits once. A concurrent duplicate loses on the UNIQUE(student, job) constraint; its
     * transaction rolls back and the existing application is returned instead (200).
     */
    public ApplyResult apply(UUID studentId, UUID jobId, ApplyRequest request) {
        try {
            return tx.execute(status -> applyInTransaction(studentId, jobId, request));
        } catch (DataIntegrityViolationException e) {
            return tx.execute(status -> applications.findByStudentAccountIdAndJobId(studentId, jobId)
                    .map(a -> new ApplyResult(ApplicationResponse.from(a), false))
                    .orElseThrow(() -> e));
        }
    }

    private ApplyResult applyInTransaction(UUID studentId, UUID jobId, ApplyRequest request) {
        // 2. the job exists (drafts count as missing)
        JobPosting job = jobAccess.getJob(jobId);
        // 3. already applied: return it, even if the job has closed since
        var existing = applications.findByStudentAccountIdAndJobId(studentId, jobId);
        if (existing.isPresent()) {
            return new ApplyResult(ApplicationResponse.from(existing.get()), false);
        }
        // 4. the job is open
        Instant now = clock.instant();
        if (!jobAccess.isOpen(job, now)) {
            throw new ConflictException("This job is no longer accepting applications");
        }
        // 5–6. the CV exists, is the caller's and is still in the library; the cover note fits
        if (request.cvVersionId() == null) {
            throw new BadRequestException("Choose a CV", Map.of("cvVersionId", "Required"));
        }
        CVVersion cv = cvService.requireUsableOwnedCv(studentId, request.cvVersionId());
        String coverNote = request.coverNote() == null || request.coverNote().isBlank() ? null : request.coverNote().trim();
        if (coverNote != null && coverNote.length() > COVER_NOTE_MAX) {
            throw new BadRequestException("The cover note is longer than 1000 characters",
                    Map.of("coverNote", "At most 1000 characters"));
        }
        // 7. the profile has a name and a valid contact email (BR05)
        StudentProfile profile = profiles.findById(studentId).orElse(null);
        if (profile == null || profile.getFullName() == null || profile.getFullName().isBlank()
                || !Emails.isValid(profile.getContactEmail())) {
            throw new BadRequestException("Complete your profile (name and contact email) before applying");
        }

        Application application = Application.submit(studentId, jobId, cv.getId(), now);
        applications.saveAndFlush(application);
        submittedInfo.save(new SubmittedInformation(application.getId(), profileSnapshot(profile),
                toJson(profileService.portfolioLinks(studentId)), coverNote, now,
                cv.getDisplayName()));
        history.save(new ApplicationStatusHistory(application.getId(), studentId, null,
                ApplicationStatus.PENDING, null, now));
        return new ApplyResult(ApplicationResponse.from(application), true);
    }

    /** UC10: the caller's applications, newest first, optionally filtered by status. */
    @Transactional(readOnly = true)
    public List<ApplicationListItem> listOwn(UUID studentId, ApplicationStatus status) {
        Instant now = clock.instant();
        List<Application> own = applications.findByStudentAccountIdOrderBySubmittedAtDescIdAsc(studentId).stream()
                .filter(a -> status == null || a.getStatus() == status)
                .toList();
        Map<UUID, JobPosting> jobs = jobAccess.getAllAnyState(own.stream().map(Application::getJobId).toList());
        Map<UUID, JobAvailability> availability = jobAccess.availabilities(jobs.values(), now);
        return own.stream()
                .map(a -> {
                    JobPosting job = jobs.get(a.getJobId());
                    return new ApplicationListItem(a.getId(), a.getJobId(), job.getTitle(), job.getCompany().getName(),
                            a.getStatus(), a.getSubmittedAt(), availability.get(a.getJobId()));
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentApplicationDetail getOwn(UUID studentId, UUID applicationId) {
        Application a = owned(studentId, applicationId);
        JobPosting job = jobAccess.getJobAnyState(a.getJobId());
        SubmittedInformation info = views.info(a);
        return new StudentApplicationDetail(a.getId(), a.getJobId(), job.getTitle(), job.getCompany().getName(),
                a.getStatus(), a.getSubmittedAt(), a.getCvVersionId(), info.getCoverNote(),
                jobAccess.availability(job, clock.instant()), views.cvDisplayName(a),
                views.profile(info), views.links(info), views.history(a));
    }

    /** GET /applications/{id}/cv: the submitted PDF, even if removed from the library since. */
    @Transactional(readOnly = true)
    public CVFile submittedCv(UUID studentId, UUID applicationId) {
        return views.cvFile(owned(studentId, applicationId));
    }

    private Application owned(UUID studentId, UUID applicationId) {
        return applications.findByIdAndStudentAccountId(applicationId, studentId)
                .orElseThrow(() -> new NotFoundException("Application not found"));
    }

    private String profileSnapshot(StudentProfile p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("fullName", p.getFullName());
        m.put("contactEmail", p.getContactEmail());
        m.put("phone", p.getPhone());
        m.put("education", p.getEducation());
        m.put("skills", p.getSkills());
        m.put("experience", p.getExperience());
        m.put("availability", p.getAvailability());
        return toJson(m);
    }

    private String toJson(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize snapshot", e);
        }
    }
}
