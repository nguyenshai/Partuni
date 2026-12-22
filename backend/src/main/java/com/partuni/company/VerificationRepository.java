package com.partuni.company;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VerificationRepository extends JpaRepository<VerificationRequest, UUID> {

    Optional<VerificationRequest> findFirstByCompanyIdOrderBySubmittedAtDescIdDesc(UUID companyId);

    List<VerificationRequest> findByCompanyIdOrderBySubmittedAtDescIdDesc(UUID companyId);

    List<VerificationRequest> findByStatusOrderBySubmittedAtDescIdDesc(VerificationStatus status);

    List<VerificationRequest> findAllByOrderBySubmittedAtDescIdDesc();
}
