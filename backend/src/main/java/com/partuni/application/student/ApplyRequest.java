package com.partuni.application.student;

import java.util.UUID;

/**
 * Body of POST /jobs/{jobId}/applications. Validated in the service, not with bean validation,
 * so the fixed A16 check order (404 job → existing → 409 → CV → 400) is kept.
 */
public record ApplyRequest(UUID cvVersionId, String coverNote) {
}
