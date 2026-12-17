package com.partuni.application.recruiter;

import com.partuni.application.domain.HistoryEntry;
import com.partuni.application.domain.ApplicationStatus;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** GET /recruiter/applications/{id} and the decision response (UC14, UC15). */
public record RecruiterApplicationDetail(UUID applicationId, UUID jobId, String jobTitle, ApplicationStatus status,
                                         Instant submittedAt, String coverNote, Map<String, Object> submittedProfile,
                                         List<Map<String, Object>> portfolioLinks, CvInfo cv,
                                         List<HistoryEntry> history) {

    public record CvInfo(String displayName, String originalFilename, long sizeBytes) {
    }
}
