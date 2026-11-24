package com.partuni.cv;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.storage.CVStorage;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/** UC04 CV library (narrowed by D6: list, upload, remove; no rename). */
@Service
public class CVService {

    static final Duration DOWNLOAD_TTL = Duration.ofMinutes(5);
    private static final int MAX_NAME = 255;

    private final CVVersionRepository cvs;
    private final CVStorage storage;
    private final PdfValidator validator;
    private final Clock clock;

    public CVService(CVVersionRepository cvs, CVStorage storage, PdfValidator validator, Clock clock) {
        this.cvs = cvs;
        this.storage = storage;
        this.validator = validator;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CVResponse> list(UUID studentId) {
        return cvs.findByStudentAccountIdAndArchivedAtIsNullOrderByUploadedAtDescIdAsc(studentId)
                .stream().map(CVResponse::from).toList();
    }

    /**
     * Validates, stores the file, then records it. If the database write fails after the file was
     * stored, the object is unreferenced and only wastes space; no usable CV ever points at a
     * missing file (backend-design §7).
     * <p>Deliberately not {@code @Transactional}: the remote upload must not hold a pooled database
     * connection. The single insert runs in the repository's own short transaction.
     */
    public CVResponse upload(UUID studentId, byte[] bytes, String originalFilename, String displayName) {
        validator.validate(bytes);
        String filename = baseName(originalFilename);
        String name = displayName == null || displayName.isBlank() ? stripPdf(filename) : displayName.trim();
        if (name.length() > MAX_NAME) {
            throw new BadRequestException("Display name is too long", Map.of("displayName", "At most 255 characters"));
        }
        String key = storage.store(bytes, filename);
        CVVersion cv = new CVVersion(studentId, name, filename, key, bytes.length, clock.instant());
        return CVResponse.from(cvs.save(cv));
    }

    /** Removes the CV from the library only; the file stays for submitted applications. */
    @Transactional
    public void archive(UUID studentId, UUID cvId) {
        CVVersion cv = ownedInLibrary(studentId, cvId);
        cv.archive(clock.instant());
    }

    @Transactional(readOnly = true)
    public DownloadResponse download(UUID studentId, UUID cvId) {
        CVVersion cv = ownedInLibrary(studentId, cvId);
        Instant expiresAt = clock.instant().plus(DOWNLOAD_TTL);
        return new DownloadResponse(storage.signedDownloadUrl(cv.getPrivateObjectKey(), expiresAt).toString(), expiresAt);
    }

    /** For applying (UC09): 404 if missing or not owned, 400 if removed from the library. */
    @Transactional(readOnly = true)
    public CVVersion requireUsableOwnedCv(UUID studentId, UUID cvId) {
        CVVersion cv = cvs.findByIdAndStudentAccountId(cvId, studentId)
                .orElseThrow(() -> new NotFoundException("CV not found"));
        if (cv.isArchived()) {
            throw new BadRequestException("This CV was removed from your library",
                    Map.of("cvVersionId", "CV was removed"));
        }
        return cv;
    }

    private CVVersion ownedInLibrary(UUID studentId, UUID cvId) {
        return cvs.findByIdAndStudentAccountId(cvId, studentId)
                .filter(cv -> !cv.isArchived())
                .orElseThrow(() -> new NotFoundException("CV not found"));
    }

    static String baseName(String filename) {
        if (filename == null || filename.isBlank()) {
            return "cv.pdf";
        }
        String name = filename.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).trim();
        if (name.isEmpty()) {
            return "cv.pdf";
        }
        if (name.length() <= MAX_NAME) {
            return name;
        }
        // Keep the tail (with the extension), never starting inside a surrogate pair.
        int start = name.length() - MAX_NAME;
        if (Character.isLowSurrogate(name.charAt(start))) {
            start++;
        }
        return name.substring(start);
    }

    private static String stripPdf(String filename) {
        String stripped = filename.toLowerCase(Locale.ROOT).endsWith(".pdf")
                ? filename.substring(0, filename.length() - 4) : filename;
        return stripped.isBlank() ? "CV" : stripped;
    }
}
