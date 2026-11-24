package com.partuni.cv;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CVServiceTest {

    @Test
    void longNameIsCutOnACodePointBoundary() {
        String emoji = "\uD83D\uDE00"; // one code point, two UTF-16 chars
        String name = emoji.repeat(300) + ".pdf";

        String kept = CVService.baseName(name);

        assertThat(kept.length()).isLessThanOrEqualTo(255);
        assertThat(Character.isLowSurrogate(kept.charAt(0))).isFalse();
        assertThat(kept).endsWith(".pdf");
        assertThat(kept.codePoints().allMatch(cp -> cp == 0x1F600 || ".pdf".indexOf(cp) >= 0)).isTrue();
    }

    @Test
    void pathIsStrippedFromFilename() {
        assertThat(CVService.baseName("C:\\Users\\an\\My CV.pdf")).isEqualTo("My CV.pdf");
        assertThat(CVService.baseName("  ")).isEqualTo("cv.pdf");
    }
}
