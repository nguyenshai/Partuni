package com.partuni.job.recruiter;

import com.partuni.job.domain.JobInput;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobApplications;
import com.partuni.job.domain.JobModerations;
import com.partuni.job.domain.Visibility;
import com.partuni.job.domain.JobStatus;
import com.partuni.job.domain.JobDetail;
import com.partuni.job.domain.JobRepository;
import com.partuni.job.domain.JobPosting;
import com.partuni.common.error.BadRequestException;
import com.partuni.company.Company;
import com.partuni.company.CompanyService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Recruiter job management (UC12). */
@Service
public class RecruiterJobService {

    private final JobRepository jobs;
    private final JobAccess access;
    private final JobApplications applications;
    private final JobModerations moderations;
    private final CompanyService companies;
    private final Clock clock;

    public RecruiterJobService(JobRepository jobs, JobAccess access, JobApplications applications,
                               JobModerations moderations, CompanyService companies, Clock clock) {
        this.jobs = jobs;
        this.access = access;
        this.applications = applications;
        this.moderations = moderations;
        this.companies = companies;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<RecruiterJobSummary> listOwn(UUID recruiterId, JobStatus state) {
        List<JobPosting> own = state == null ? jobs.findOwnedBy(recruiterId) : jobs.findOwnedBy(recruiterId, state);
        Map<UUID, Long> counts = applications.countByJob(own.stream().map(JobPosting::getId).toList());
        Map<UUID, String> reasons = moderations.hideReasons(own.stream()
                .filter(j -> j.getVisibility() == Visibility.HIDDEN).map(JobPosting::getId).toList());
        Instant now = clock.instant();
        return own.stream().map(j -> RecruiterJobSummary.from(j, now, counts.getOrDefault(j.getId(), 0L),
                reasons.get(j.getId()))).toList();
    }

    @Transactional(readOnly = true)
    public JobDetail getOwn(UUID recruiterId, UUID jobId) {
        return detail(access.requireOwned(recruiterId, jobId));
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
        JobPosting job = access.requireOwned(recruiterId, jobId);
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
        JobPosting job = access.requireOwned(recruiterId, jobId);
        job.publish(clock.instant(), job.getCompany().isComplete());
        return detail(job);
    }

    @Transactional
    public JobDetail close(UUID recruiterId, UUID jobId) {
        JobPosting job = access.requireOwned(recruiterId, jobId);
        job.close();
        return detail(job);
    }

    @Transactional
    public JobDetail reopen(UUID recruiterId, UUID jobId, Instant deadline) {
        JobPosting job = access.requireOwned(recruiterId, jobId);
        job.reopen(deadline, clock.instant());
        return detail(job);
    }

    @Transactional
    public void delete(UUID recruiterId, UUID jobId) {
        JobPosting job = access.requireOwned(recruiterId, jobId);
        job.requireDeletable();
        jobs.delete(job);
    }

    /** The caller is the owner and is signed in, so the owner is active. */
    private JobDetail detail(JobPosting job) {
        return JobDetail.from(job, clock.instant(), true, null);
    }
}
