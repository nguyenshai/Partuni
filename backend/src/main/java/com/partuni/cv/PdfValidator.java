package com.partuni.cv;

import com.partuni.common.error.BadRequestException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Map;

/** CV file rules (api.md Limits): PDF, readable, not password-protected, at most 10 MB. */
@Component
public class PdfValidator {

    public static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final byte[] PDF_MAGIC = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    public void validate(byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            throw reject("The file is empty");
        }
        if (bytes.length > MAX_BYTES) {
            throw reject("The file is larger than 10 MB");
        }
        if (bytes.length < PDF_MAGIC.length || !Arrays.equals(bytes, 0, PDF_MAGIC.length, PDF_MAGIC, 0, PDF_MAGIC.length)) {
            throw reject("The file is not a PDF");
        }
        try (PDDocument doc = Loader.loadPDF(bytes)) {
            if (doc.isEncrypted()) {
                throw reject("The PDF is password-protected");
            }
            if (doc.getNumberOfPages() == 0) {
                throw reject("The PDF is not readable");
            }
        } catch (InvalidPasswordException e) {
            throw reject("The PDF is password-protected");
        } catch (IOException e) {
            throw reject("The PDF is not readable");
        }
    }

    private static BadRequestException reject(String reason) {
        return new BadRequestException(reason, Map.of("file", reason));
    }
}
