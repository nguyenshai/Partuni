package com.partuni.job;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface JobRepository extends JpaRepository<JobPosting, UUID>, JpaSpecificationExecutor<JobPosting> {

    @Query("select j from JobPosting j where j.company.recruiterAccountId = :recruiterId order by j.createdAt desc")
    List<JobPosting> findOwnedBy(@Param("recruiterId") UUID recruiterId);

    @Query("select j from JobPosting j where j.company.recruiterAccountId = :recruiterId and j.status = :status "
            + "order by j.createdAt desc")
    List<JobPosting> findOwnedBy(@Param("recruiterId") UUID recruiterId, @Param("status") JobStatus status);

    /** Rows of [job_id, count] for the given jobs; jobs without applications are absent. */
    @Query(value = "select a.job_id, count(*) from application a where a.job_id in (:jobIds) group by a.job_id",
            nativeQuery = true)
    List<Object[]> countApplications(@Param("jobIds") Collection<UUID> jobIds);
}
