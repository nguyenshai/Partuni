package com.partuni.cv;

import com.partuni.common.error.BadRequestException;
import com.partuni.support.Pdfs;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PdfValidatorTest {

    private static final int TEN_MB = 10 * 1024 * 1024;

    private final PdfValidator validator = new PdfValidator();

    @Test
    void validPdfPasses() {
        assertThatCode(() -> validator.validate(Pdfs.valid())).doesNotThrowAnyException();
    }

    @Test
    void exactlyTenMegabytesPasses() {
        assertThatCode(() -> validator.validate(Pdfs.ofSize(TEN_MB))).doesNotThrowAnyException();
    }

    @Test
    void overTenMegabytesIsRejected() {
        assertThatThrownBy(() -> validator.validate(Pdfs.ofSize(TEN_MB + 1)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("10 MB");
    }

    @Test
    void nonPdfIsRejected() {
        assertThatThrownBy(() -> validator.validate("hello, I am a text file".getBytes()))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("PDF");
    }

    @Test
    void emptyFileIsRejected() {
        assertThatThrownBy(() -> validator.validate(new byte[0])).isInstanceOf(BadRequestException.class);
    }

    @Test
    void corruptPdfIsRejected() {
        assertThatThrownBy(() -> validator.validate(Pdfs.corrupt()))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("readable");
    }

    @Test
    void passwordProtectedPdfIsRejected() {
        assertThatThrownBy(() -> validator.validate(Pdfs.passwordProtected()))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("password");
    }
}
