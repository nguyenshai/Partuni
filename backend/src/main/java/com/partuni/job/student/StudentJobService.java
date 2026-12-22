package com.partuni.job.student;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import java.util.Optional;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobApplications;
import com.partuni.job.domain.JobDetail;
import com.partuni.job.domain.JobSearchCriteria;
import com.partuni.job.domain.JobSpecifications;
import com.partuni.job.domain.JobRepository;
import com.partuni.job.domain.JobPosting;
import com.partuni.job.domain.Visibility;
import com.partuni.common.error.NotFoundException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

/** UC06 to UC08: what a student can search and read. */
@Service
public class StudentJobService {

    private final JobRepository jobs;
    private final JobAccess access;
    private final JobApplications applications;
    private final Clock clock;

    public StudentJobService(JobRepository jobs, JobAccess access, JobApplications applications, Clock clock) {
        this.jobs = jobs;
        this.access = access;
        this.applications = applications;
        this.clock = clock;
    }

    /** Open jobs matching the criteria, newest postedAt first (A14). */
    @Transactional(readOnly = true)
    public List<JobSummary> search(JobSearchCriteria criteria, Optional<Pageable> page) {
        Sort newestFirst = Sort.by(Sort.Order.desc("publishedAt"), Sort.Order.asc("id"));
        Specification<JobPosting> open = JobSpecifications.openMatching(criteria, clock.instant());
        List<JobPosting> found = page
                .map(p -> jobs.findAll(open, PageRequest.of(p.getPageNumber(), p.getPageSize(), newestFirst)).getContent())
                .orElseGet(() -> jobs.findAll(open, newestFirst));
        return found.stream().map(JobSummary::from).toList();
    }

    /**
     * Closed and expired jobs are returned too so the app can disable Apply. Drafts are 404, and so is a
     * hidden job unless the student already applied to it (A9).
     */
    @Transactional(readOnly = true)
    public JobDetail getForStudent(UUID studentId, UUID jobId) {
        JobPosting job = access.getJob(jobId);
        UUID myApplication = applications.findApplicationId(studentId, jobId).orElse(null);
        if (job.getVisibility() == Visibility.HIDDEN && myApplication == null) {
            throw new NotFoundException("Job not found");
        }
        return JobDetail.from(job, clock.instant(), access.isOwnerActive(job), myApplication);
    }
}
