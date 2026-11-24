package com.partuni.cv;

import java.time.Instant;
import java.util.UUID;

public record CVResponse(UUID id, String displayName, String originalFilename, long sizeBytes, Instant uploadedAt) {

    static CVResponse from(CVVersion cv) {
        return new CVResponse(cv.getId(), cv.getDisplayName(), cv.getOriginalFilename(), cv.getSizeBytes(),
                cv.getUploadedAt());
    }
}
