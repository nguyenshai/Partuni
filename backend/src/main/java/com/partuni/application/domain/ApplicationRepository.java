package com.partuni.application.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ApplicationRepository extends JpaRepository<Application, UUID> {

    Optional<Application> findByStudentAccountIdAndJobId(UUID studentAccountId, UUID jobId);

    Optional<Application> findByIdAndStudentAccountId(UUID id, UUID studentAccountId);

    List<Application> findByStudentAccountIdOrderBySubmittedAtDescIdAsc(UUID studentAccountId);

    List<Application> findByJobIdOrderBySubmittedAtDescIdAsc(UUID jobId);

    /** Rows of [jobId, count]; jobs without applications are absent. */
    @Query("select a.jobId, count(a) from Application a where a.jobId in :jobIds group by a.jobId")
    List<Object[]> countByJobIds(@Param("jobIds") Collection<UUID> jobIds);
}
