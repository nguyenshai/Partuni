package com.partuni.cv;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CVVersionRepository extends JpaRepository<CVVersion, UUID> {

    List<CVVersion> findByStudentAccountIdAndArchivedAtIsNullOrderByUploadedAtDescIdAsc(UUID studentAccountId);

    Optional<CVVersion> findByIdAndStudentAccountId(UUID id, UUID studentAccountId);
}
