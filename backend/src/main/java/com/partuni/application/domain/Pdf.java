package com.partuni.application.domain;

import com.partuni.cv.CVFile;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import java.nio.charset.StandardCharsets;

/** A submitted CV as a PDF download, the same way as GET /cvs/{id}/download. */
public final class Pdf {

    private Pdf() {
    }

    public static ResponseEntity<byte[]> attachment(CVFile file) {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(file.filename(), StandardCharsets.UTF_8).build().toString())
                .body(file.content());
    }
}
