package com.partuni.cv;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

/**
 * One uploaded PDF. The content never changes. Removing it from the library only sets archivedAt,
 * so applications that reference it keep a readable file (D3).
 */
@Entity
@Table(name = "cv_version")
public class CVVersion {

    @Id
    @Column(name = "cv_version_id")
    private UUID id;

    @Column(name = "student_account_id", nullable = false)
    private UUID studentAccountId;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column(name = "original_filename", nullable = false)
    private String originalFilename;

    @Column(name = "private_object_key", nullable = false, unique = true, length = 512)
    private String privateObjectKey;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "mime_type", nullable = false, length = 50)
    private String mimeType;

    @Column(name = "uploaded_at", nullable = false)
    private Instant uploadedAt;

    @Column(name = "archived_at")
    private Instant archivedAt;

    protected CVVersion() {
    }

    public CVVersion(UUID studentAccountId, String displayName, String originalFilename,
                     long sizeBytes, Instant uploadedAt) {
        this.id = UUID.randomUUID();
        this.studentAccountId = studentAccountId;
        this.displayName = displayName;
        this.originalFilename = originalFilename;
        // The bytes are in cv_file_content under the same id (D5); the key just points there.
        this.privateObjectKey = "cv_file_content/" + id;
        this.sizeBytes = sizeBytes;
        this.mimeType = "application/pdf";
        this.uploadedAt = uploadedAt;
    }

    public void rename(String newName) {
        displayName = newName;
    }

    public void archive(Instant now) {
        archivedAt = now;
    }

    public boolean isArchived() {
        return archivedAt != null;
    }

    public UUID getId() {
        return id;
    }

    public UUID getStudentAccountId() {
        return studentAccountId;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getOriginalFilename() {
        return originalFilename;
    }

    public String getPrivateObjectKey() {
        return privateObjectKey;
    }

    public long getSizeBytes() {
        return sizeBytes;
    }

    public Instant getUploadedAt() {
        return uploadedAt;
    }

    public Instant getArchivedAt() {
        return archivedAt;
    }
}
