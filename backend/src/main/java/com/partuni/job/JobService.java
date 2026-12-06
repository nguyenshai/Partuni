package com.partuni.job;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import com.partuni.company.CompanyService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Recruiter job management (UC12). Ownership failures are 404 (A2). */
@Service
public class JobService {

    private final JobRepository jobs;
    private final CompanyService companies;
    private final AccountRepository accounts;
    private final Clock clock;

    public JobService(JobRepository jobs, CompanyService companies, AccountRepository accounts, Clock clock) {
        this.jobs = jobs;
        this.companies = companies;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<RecruiterJobSummary> listOwn(UUID recruiterId, JobStatus state) {
        List<JobPosting> own = state == null ? jobs.findOwnedBy(recruiterId) : jobs.findOwnedBy(recruiterId, state);
        Map<UUID, Long> counts = new HashMap<>();
        if (!own.isEmpty()) {
            for (Object[] row : jobs.countApplications(own.stream().map(JobPosting::getId).toList())) {
                counts.put((UUID) row[0], ((Number) row[1]).longValue());
            }
        }
        Instant now = clock.instant();
        return own.stream().map(j -> RecruiterJobSummary.from(j, now, counts.getOrDefault(j.getId(), 0L))).toList();
    }

    @Transactional(readOnly = true)
    public JobDetail getOwn(UUID recruiterId, UUID jobId) {
        return detail(owned(recruiterId, jobId));
    }

    @Transactional
    public JobDetail create(UUID recruiterId, JobInput input) {
        Company company = companies.findByRecruiter(recruiterId).orElseThrow(() -> new BadRequestException(
                "Save your company profile before creating a job",
                Map.of("company", "Company profile is missing")));
        JobPosting job = JobPosting.createDraft(company, clock.instant());
        job.apply(input);
        job.requireSalaryOrder();
        return detail(jobs.save(job));
    }

    /**
     * Replaces all fields. A job that has been published (PUBLISHED or CLOSED) must still satisfy the
     * publish rules; a closed job may keep a past deadline, since reopen sets a new one.
     */
    @Transactional
    public JobDetail update(UUID recruiterId, UUID jobId, JobInput input) {
        JobPosting job = owned(recruiterId, jobId);
        job.apply(input);
        job.requireSalaryOrder();
        if (job.getStatus() == JobStatus.PUBLISHED) {
            job.requirePublishable(clock.instant(), job.getCompany().isComplete());
        } else if (job.getStatus() == JobStatus.CLOSED) {
            Map<String, String> errors = new LinkedHashMap<>(
                    job.validateForPublish(clock.instant(), job.getCompany().isComplete()));
            errors.remove("deadline");
            if (!errors.isEmpty()) {
                throw new BadRequestException("Invalid data: " + String.join(", ", errors.keySet()), errors);
            }
        }
        return detail(job);
    }

    @Transactional
    public JobDetail publish(UUID recruiterId, UUID jobId) {
        JobPosting job = owned(recruiterId, jobId);
        job.publish(clock.instant(), job.getCompany().isComplete());
        return detail(job);
    }

    @Transactional
    public JobDetail close(UUID recruiterId, UUID jobId) {
        JobPosting job = owned(recruiterId, jobId);
        job.close();
        return detail(job);
    }

    @Transactional
    public JobDetail reopen(UUID recruiterId, UUID jobId, Instant deadline) {
        JobPosting job = owned(recruiterId, jobId);
        job.reopen(deadline, clock.instant());
        return detail(job);
    }

    @Transactional
    public void delete(UUID recruiterId, UUID jobId) {
        JobPosting job = owned(recruiterId, jobId);
        job.requireDeletable();
        jobs.delete(job);
    }

    // --- student side (UC06–UC08) ---

    /** Open jobs matching the criteria, newest postedAt first (A14). */
    @Transactional(readOnly = true)
    public List<JobSummary> search(JobSearchCriteria criteria) {
        Sort newestFirst = Sort.by(Sort.Order.desc("publishedAt"), Sort.Order.asc("id"));
        return jobs.findAll(JobSpecifications.openMatching(criteria, clock.instant()), newestFirst)
                .stream().map(JobSummary::from).toList();
    }

    /** Closed, expired and hidden jobs are returned too so the app can disable Apply. Drafts are 404. */
    @Transactional(readOnly = true)
    public JobDetail getForStudent(UUID studentId, UUID jobId) {
        JobPosting job = getJob(jobId);
        UUID myApplication = jobs.findApplicationId(studentId, jobId).orElse(null);
        return JobDetail.from(job, clock.instant(), isOwnerActive(job), myApplication);
    }

    /** A job a student may see: any state except DRAFT. 404 otherwise. */
    @Transactional(readOnly = true)
    public JobPosting getJob(UUID jobId) {
        return jobs.findById(jobId)
                .filter(j -> j.getStatus() != JobStatus.DRAFT)
                .orElseThrow(() -> new NotFoundException("Job not found"));
    }

    /** Any job by id, including drafts (for showing an existing application's job). */
    @Transactional(readOnly = true)
    public JobPosting getJobAnyState(UUID jobId) {
        return jobs.findById(jobId).orElseThrow(() -> new NotFoundException("Job not found"));
    }

    /** Open = accepts applications now (state, visibility, active owner, deadline). */
    public boolean isOpen(JobPosting job, Instant now) {
        return job.acceptsApplications(now, isOwnerActive(job));
    }

    /** api.md v1.2 jobAvailability: computed only, never changes an application's status. */
    public JobAvailability availability(JobPosting job, Instant now) {
        boolean ownerActive = isOwnerActive(job);
        if (job.acceptsApplications(now, ownerActive)) {
            return JobAvailability.OPEN;
        }
        if (job.getVisibility() == Visibility.HIDDEN || !ownerActive) {
            return JobAvailability.UNAVAILABLE;
        }
        if (job.getStatus() == JobStatus.CLOSED) {
            return JobAvailability.CLOSED;
        }
        return JobAvailability.EXPIRED;
    }

    /** 404 if the job does not exist, 403 if another recruiter owns it (UC13, point P-b). */
    @Transactional(readOnly = true)
    public JobPosting requireOwned(UUID recruiterId, UUID jobId) {
        return owned(recruiterId, jobId);
    }

    private boolean isOwnerActive(JobPosting job) {
        return accounts.findById(job.getCompany().getRecruiterAccountId()).map(Account::isActive).orElse(false);
    }

    /** PA4 contract v1.1: 404 if the job does not exist, 403 if it belongs to another recruiter. */
    private JobPosting owned(UUID recruiterId, UUID jobId) {
        JobPosting job = jobs.findById(jobId).orElseThrow(() -> new NotFoundException("Job not found"));
        if (!job.getCompany().getRecruiterAccountId().equals(recruiterId)) {
            throw new ForbiddenException("This job belongs to another recruiter");
        }
        return job;
    }

    /** The caller is the owner and is signed in, so the owner is active. */
    private JobDetail detail(JobPosting job) {
        return JobDetail.from(job, clock.instant(), true, null);
    }
}
