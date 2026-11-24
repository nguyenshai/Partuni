package com.partuni.common.storage;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;

/** D5: PDFs are uploaded as raw, *authenticated* assets; downloads use an expiring private download URL. */
public class CloudinaryCVStorage implements CVStorage {

    private static final String RESOURCE_TYPE = "raw";
    private static final String DELIVERY_TYPE = "authenticated";

    private final Cloudinary cloudinary;

    public CloudinaryCVStorage(Cloudinary cloudinary) {
        this.cloudinary = cloudinary;
    }

    @Override
    public String store(byte[] pdf, String originalFilename) {
        // Raw assets keep the extension as part of the public id.
        String publicId = "partuni/cv/" + UUID.randomUUID() + ".pdf";
        try {
            Map<?, ?> result = cloudinary.uploader().upload(pdf, ObjectUtils.asMap(
                    "public_id", publicId,
                    "resource_type", RESOURCE_TYPE,
                    "type", DELIVERY_TYPE,
                    "overwrite", false));
            return (String) result.get("public_id");
        } catch (IOException e) {
            throw new UncheckedIOException("CV upload to Cloudinary failed", e);
        }
    }

    @Override
    public URI signedDownloadUrl(String objectKey, Duration ttl) {
        long expiresAt = System.currentTimeMillis() / 1000 + ttl.toSeconds();
        try {
            String url = cloudinary.privateDownload(objectKey, "", ObjectUtils.asMap(
                    "resource_type", RESOURCE_TYPE,
                    "type", DELIVERY_TYPE,
                    "expires_at", expiresAt,
                    "attachment", true));
            return URI.create(url);
        } catch (Exception e) {
            throw new IllegalStateException("Could not sign the CV download URL", e);
        }
    }
}
