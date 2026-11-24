package com.partuni.application;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ApplicationRepository extends JpaRepository<Application, UUID> {

    Optional<Application> findByStudentAccountIdAndJobId(UUID studentAccountId, UUID jobId);

    Optional<Application> findByIdAndStudentAccountId(UUID id, UUID studentAccountId);
}
