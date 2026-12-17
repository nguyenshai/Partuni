package com.partuni.application.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface SubmittedInformationRepository extends JpaRepository<SubmittedInformation, UUID> {
}
