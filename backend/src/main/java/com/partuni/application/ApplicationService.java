package com.partuni.application;

import com.partuni.common.Emails;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.cv.CVService;
import com.partuni.cv.CVVersion;
import com.partuni.job.JobPosting;
import com.partuni.job.JobService;
import com.partuni.profile.StudentProfile;
import com.partuni.profile.StudentProfileRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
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
    private final JobService jobService;
    private final CVService cvService;
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final TransactionTemplate tx;
    private final Clock clock;

    public ApplicationService(ApplicationRepository applications, SubmittedInformationRepository submittedInfo,
                              ApplicationStatusHistoryRepository history, StudentProfileRepository profiles,
                              JobService jobService, CVService cvService, JdbcTemplate jdbc, ObjectMapper json,
                              PlatformTransactionManager txManager, Clock clock) {
        this.applications = applications;
        this.submittedInfo = submittedInfo;
        this.history = history;
        this.profiles = profiles;
        this.jobService = jobService;
        this.cvService = cvService;
        this.jdbc = jdbc;
        this.json = json;
        this.tx = new TransactionTemplate(txManager);
        this.clock = clock;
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
        JobPosting job = jobService.getJob(jobId);
        // 3. already applied: return it, even if the job has closed since
        var existing = applications.findByStudentAccountIdAndJobId(studentId, jobId);
        if (existing.isPresent()) {
            return new ApplyResult(ApplicationResponse.from(existing.get()), false);
        }
        // 4. the job is open
        Instant now = clock.instant();
        if (!jobService.isOpen(job, now)) {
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
                portfolioSnapshot(studentId), coverNote, now));
        history.save(new ApplicationStatusHistory(application.getId(), studentId, null,
                ApplicationStatus.PENDING, null, now));
        return new ApplyResult(ApplicationResponse.from(application), true);
    }

    @Transactional(readOnly = true)
    public ApplicationSummary getOwn(UUID studentId, UUID applicationId) {
        Application a = applications.findByIdAndStudentAccountId(applicationId, studentId)
                .orElseThrow(() -> new NotFoundException("Application not found"));
        JobPosting job = jobService.getJobAnyState(a.getJobId());
        String coverNote = submittedInfo.findById(a.getId()).map(SubmittedInformation::getCoverNote).orElse(null);
        return new ApplicationSummary(a.getId(), a.getJobId(), job.getTitle(), job.getCompany().getName(),
                a.getStatus(), a.getSubmittedAt(), a.getCvVersionId(), coverNote);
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

    private String portfolioSnapshot(UUID studentId) {
        List<Map<String, Object>> links = jdbc.queryForList(
                "select label, url from portfolio_link where student_account_id = ? order by created_at, portfolio_link_id",
                studentId);
        return toJson(links);
    }

    private String toJson(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize snapshot", e);
        }
    }
}
