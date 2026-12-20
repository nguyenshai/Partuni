package com.partuni.application.recruiter;

import org.springframework.data.domain.Pageable;
import java.util.Optional;
import com.partuni.application.domain.ApplicationViews;
import com.partuni.application.domain.SubmittedInformation;
import com.partuni.application.domain.ApplicationStatusHistoryRepository;
import com.partuni.application.domain.ApplicationStatusHistory;
import com.partuni.application.domain.ApplicationStatus;
import com.partuni.application.domain.ApplicationRepository;
import com.partuni.application.domain.Application;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.cv.CVFile;
import com.partuni.cv.CVVersion;
import com.partuni.job.domain.JobPosting;
import com.partuni.job.domain.JobAccess;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** UC13 view applicants, UC14 view an application, UC15 accept or reject (api.md v1.2). */
@Service
public class RecruiterApplicationService {

    static final int MESSAGE_MAX = 500;

    private final ApplicationRepository applications;
    private final ApplicationStatusHistoryRepository history;
    private final ApplicationViews views;
    private final JobAccess jobAccess;
    private final TransactionTemplate tx;
    private final Clock clock;

    public RecruiterApplicationService(ApplicationRepository applications, ApplicationStatusHistoryRepository history,
                                       ApplicationViews views, JobAccess jobAccess,
                                       PlatformTransactionManager txManager, Clock clock) {
        this.applications = applications;
        this.history = history;
        this.views = views;
        this.jobAccess = jobAccess;
        this.tx = new TransactionTemplate(txManager);
        this.clock = clock;
    }

    /** UC13: every job state, closed and expired included. 404 unknown job, 403 another recruiter's. */
    @Transactional(readOnly = true)
    public List<ApplicantSummary> listForJob(UUID recruiterId, UUID jobId, ApplicationStatus status,
                                             Optional<Pageable> page) {
        jobAccess.requireOwned(recruiterId, jobId);
        List<Application> found = applications.findByJobIdOrderBySubmittedAtDescIdAsc(jobId).stream()
                .filter(a -> status == null || a.getStatus() == status)
                // One job has few applications, so the page is cut after loading them.
                .skip(page.map(Pageable::getOffset).orElse(0L))
                .limit(page.map(Pageable::getPageSize).orElse(Integer.MAX_VALUE))
                .toList();
        Map<UUID, String> names = views.applicantNames(found);
        return found.stream()
                .map(a -> new ApplicantSummary(a.getId(), names.get(a.getId()), a.getSubmittedAt(), a.getStatus()))
                .toList();
    }

    /** UC14: viewing never changes the status. */
    @Transactional(readOnly = true)
    public RecruiterApplicationDetail get(UUID recruiterId, UUID applicationId) {
        return detail(owned(recruiterId, applicationId));
    }

    @Transactional(readOnly = true)
    public CVFile submittedCv(UUID recruiterId, UUID applicationId) {
        return views.cvFile(owned(recruiterId, applicationId));
    }

    /**
     * UC15, check order: 404, then 400, then 409. The status and its history row are saved in one
     * transaction; the @Version column makes a concurrent second decision fail with 409 (point P-h).
     */
    public RecruiterApplicationDetail decide(UUID recruiterId, UUID applicationId, DecisionRequest request) {
        try {
            return tx.execute(s -> decideInTransaction(recruiterId, applicationId, request));
        } catch (ObjectOptimisticLockingFailureException e) {
            throw alreadyDecided();
        }
    }

    private RecruiterApplicationDetail decideInTransaction(UUID recruiterId, UUID applicationId, DecisionRequest request) {
        Application a = owned(recruiterId, applicationId);

        Map<String, String> errors = new LinkedHashMap<>();
        ApplicationStatus decision = parseDecision(request == null ? null : request.decision());
        if (decision == null) {
            errors.put("decision", "Must be ACCEPTED or REJECTED");
        }
        String message = request == null || request.message() == null || request.message().isBlank()
                ? null : request.message().trim();
        if (message != null && message.length() > MESSAGE_MAX) {
            errors.put("message", "At most 500 characters");
        }
        if (!errors.isEmpty()) {
            throw new BadRequestException("Invalid data: " + String.join(", ", errors.keySet()), errors);
        }

        if (a.getStatus() != ApplicationStatus.PENDING) {
            throw alreadyDecided();
        }
        Instant now = clock.instant();
        a.decide(decision);
        applications.saveAndFlush(a);
        history.saveAndFlush(new ApplicationStatusHistory(a.getId(), recruiterId, ApplicationStatus.PENDING,
                decision, message, now));
        return detail(a);
    }

    private static ApplicationStatus parseDecision(String value) {
        if (value == null) {
            return null;
        }
        return switch (value.trim()) {
            case "ACCEPTED" -> ApplicationStatus.ACCEPTED;
            case "REJECTED" -> ApplicationStatus.REJECTED;
            default -> null;
        };
    }

    private static ConflictException alreadyDecided() {
        return new ConflictException("This application has already been decided. Reload it to see its status.");
    }

    /** 404 if missing or on another recruiter's job: its existence is not revealed (UC14 A2). */
    private Application owned(UUID recruiterId, UUID applicationId) {
        Application a = applications.findById(applicationId)
                .orElseThrow(() -> new NotFoundException("Application not found"));
        JobPosting job = jobAccess.getJobAnyState(a.getJobId());
        if (!job.getCompany().getRecruiterAccountId().equals(recruiterId)) {
            throw new NotFoundException("Application not found");
        }
        return a;
    }

    private RecruiterApplicationDetail detail(Application a) {
        JobPosting job = jobAccess.getJobAnyState(a.getJobId());
        SubmittedInformation info = views.info(a);
        CVVersion cv = views.cv(a);
        return new RecruiterApplicationDetail(a.getId(), a.getJobId(), job.getTitle(), a.getStatus(),
                a.getSubmittedAt(), info.getCoverNote(), views.profile(info), views.links(info),
                new RecruiterApplicationDetail.CvInfo(views.cvDisplayName(a), cv.getOriginalFilename(), cv.getSizeBytes()),
                views.history(a));
    }
}
