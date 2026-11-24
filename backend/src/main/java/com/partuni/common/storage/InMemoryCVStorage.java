package com.partuni.common.storage;

import java.net.URI;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Used when CLOUDINARY_URL is not set (tests, local development). Files live only in memory and
 * the "signed URL" cannot be opened; it only proves the flow.
 */
public class InMemoryCVStorage implements CVStorage {

    private final Map<String, byte[]> objects = new ConcurrentHashMap<>();

    @Override
    public String store(byte[] pdf, String originalFilename) {
        String key = "cv/" + UUID.randomUUID() + ".pdf";
        objects.put(key, pdf.clone());
        return key;
    }

    @Override
    public URI signedDownloadUrl(String objectKey, Duration ttl) {
        return URI.create("memory://" + objectKey + "?ttl=" + ttl.toSeconds());
    }

    public boolean contains(String objectKey) {
        return objects.containsKey(objectKey);
    }
}
