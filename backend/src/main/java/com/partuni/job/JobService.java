package com.partuni.job;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import com.partuni.company.CompanyService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Recruiter job management (UC12). Ownership failures are 404 (A2). */
@Service
public class JobService {

    private final JobRepository jobs;
    private final CompanyService companies;
    private final Clock clock;

    public JobService(JobRepository jobs, CompanyService companies, Clock clock) {
        this.jobs = jobs;
        this.companies = companies;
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
        return detail(jobs.save(job));
    }

    /** Replaces all fields; a published job must still satisfy the publish rules. */
    @Transactional
    public JobDetail update(UUID recruiterId, UUID jobId, JobInput input) {
        JobPosting job = owned(recruiterId, jobId);
        job.apply(input);
        if (job.getStatus() == JobStatus.PUBLISHED) {
            job.requirePublishable(clock.instant(), job.getCompany().isComplete());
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
        job.reopen(deadline, clock.instant(), job.getCompany().isComplete());
        return detail(job);
    }

    @Transactional
    public void delete(UUID recruiterId, UUID jobId) {
        JobPosting job = owned(recruiterId, jobId);
        job.requireDeletable();
        jobs.delete(job);
    }

    private JobPosting owned(UUID recruiterId, UUID jobId) {
        return jobs.findById(jobId)
                .filter(j -> j.getCompany().getRecruiterAccountId().equals(recruiterId))
                .orElseThrow(() -> new NotFoundException("Job not found"));
    }

    /** The caller is the owner and is signed in, so the owner is active. */
    private JobDetail detail(JobPosting job) {
        return JobDetail.from(job, clock.instant(), true, null);
    }
}
