package com.partuni.cv;

import java.time.Instant;

public record DownloadResponse(String url, Instant expiresAt) {
}
