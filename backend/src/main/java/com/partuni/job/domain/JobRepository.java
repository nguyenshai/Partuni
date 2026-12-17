package com.partuni.job.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface JobRepository extends JpaRepository<JobPosting, UUID>, JpaSpecificationExecutor<JobPosting> {

    @Query("select j from JobPosting j where j.company.recruiterAccountId = :recruiterId order by j.createdAt desc")
    List<JobPosting> findOwnedBy(@Param("recruiterId") UUID recruiterId);

    @Query("select j from JobPosting j where j.company.recruiterAccountId = :recruiterId and j.status = :status "
            + "order by j.createdAt desc")
    List<JobPosting> findOwnedBy(@Param("recruiterId") UUID recruiterId, @Param("status") JobStatus status);

    /** The caller's application to this job, if any (JobDetail.myApplicationId, A8). */
    @Query(value = "select a.application_id from application a where a.student_account_id = :studentId "
            + "and a.job_id = :jobId", nativeQuery = true)
    Optional<UUID> findApplicationId(@Param("studentId") UUID studentId, @Param("jobId") UUID jobId);

    /** Rows of [job_id, count] for the given jobs; jobs without applications are absent. */
    @Query(value = "select a.job_id, count(*) from application a where a.job_id in (:jobIds) group by a.job_id",
            nativeQuery = true)
    List<Object[]> countApplications(@Param("jobIds") Collection<UUID> jobIds);
}
