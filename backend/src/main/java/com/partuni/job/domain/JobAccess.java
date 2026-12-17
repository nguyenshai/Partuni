package com.partuni.job.domain;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.NotFoundException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/** Questions about a job that both sides and the applications ask: may it be seen, is it open, who owns it. */
@Component
public class JobAccess {

    private final JobRepository jobs;
    private final AccountRepository accounts;

    public JobAccess(JobRepository jobs, AccountRepository accounts) {
        this.jobs = jobs;
        this.accounts = accounts;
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

    /** Jobs by id in any state, with one query; for lists. */
    @Transactional(readOnly = true)
    public Map<UUID, JobPosting> getAllAnyState(Collection<UUID> jobIds) {
        return jobs.findAllById(jobIds).stream().collect(Collectors.toMap(JobPosting::getId, job -> job));
    }

    /** Open = accepts applications now (state, visibility, active owner, deadline). */
    public boolean isOpen(JobPosting job, Instant now) {
        return job.acceptsApplications(now, isOwnerActive(job));
    }

    /** api.md v1.2 jobAvailability: computed only, never changes an application's status. */
    public JobAvailability availability(JobPosting job, Instant now) {
        return availability(job, now, isOwnerActive(job));
    }

    /** The availability of many jobs by job id, reading all their owners at once. */
    public Map<UUID, JobAvailability> availabilities(Collection<JobPosting> postings, Instant now) {
        Set<UUID> ownerIds = postings.stream().map(job -> job.getCompany().getRecruiterAccountId())
                .collect(Collectors.toSet());
        Set<UUID> active = accounts.findAllById(ownerIds).stream().filter(Account::isActive).map(Account::getId)
                .collect(Collectors.toSet());
        return postings.stream().collect(Collectors.toMap(JobPosting::getId,
                job -> availability(job, now, active.contains(job.getCompany().getRecruiterAccountId()))));
    }

    private static JobAvailability availability(JobPosting job, Instant now, boolean ownerActive) {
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

    /** 404 if the job does not exist, 403 if another recruiter owns it (UC12, UC13, point P-b). */
    @Transactional(readOnly = true)
    public JobPosting requireOwned(UUID recruiterId, UUID jobId) {
        JobPosting job = jobs.findById(jobId).orElseThrow(() -> new NotFoundException("Job not found"));
        if (!job.getCompany().getRecruiterAccountId().equals(recruiterId)) {
            throw new ForbiddenException("This job belongs to another recruiter");
        }
        return job;
    }

    public boolean isOwnerActive(JobPosting job) {
        return accounts.findById(job.getCompany().getRecruiterAccountId()).map(Account::isActive).orElse(false);
    }
}
