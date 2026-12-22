package com.partuni.admin;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface JobModerationRepository extends JpaRepository<JobModeration, UUID> {
}
