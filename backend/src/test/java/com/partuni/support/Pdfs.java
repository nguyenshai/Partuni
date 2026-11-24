package com.partuni.support;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.encryption.AccessPermission;
import org.apache.pdfbox.pdmodel.encryption.StandardProtectionPolicy;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;

/** Generates PDF bytes for tests. */
public final class Pdfs {

    private Pdfs() {
    }

    public static byte[] valid() {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            doc.addPage(new PDPage());
            doc.save(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Needs the user password "secret" to open. */
    public static byte[] passwordProtected() {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            doc.addPage(new PDPage());
            StandardProtectionPolicy policy = new StandardProtectionPolicy("owner", "secret", new AccessPermission());
            policy.setEncryptionKeyLength(128);
            doc.protect(policy);
            doc.save(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Starts like a PDF but is not one. */
    public static byte[] corrupt() {
        return "%PDF-1.7\nthis is not really a pdf".getBytes();
    }

    /** A valid PDF padded with trailing bytes to exactly {@code size} bytes. */
    public static byte[] ofSize(int size) {
        byte[] pdf = valid();
        return Arrays.copyOf(pdf, size);
    }
}
