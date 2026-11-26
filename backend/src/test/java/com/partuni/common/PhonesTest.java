package com.partuni.common;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PhonesTest {

    @ParameterizedTest
    @ValueSource(strings = {"0901234567", "090 123 4567", "+84901234567", "090-123-4567", "(090) 123.4567"})
    void validNumbers(String phone) {
        assertThat(Phones.isValid(phone)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"abc123", "090123456", "09012345678", "+8490123456", "84901234567"})
    void invalidNumbers(String phone) {
        assertThat(Phones.isValid(phone)).isFalse();
    }

    @Test
    void normalizeRemovesSeparatorsAndBlankIsNull() {
        assertThat(Phones.normalize(" 090-123 45.67 ")).isEqualTo("0901234567");
        assertThat(Phones.normalize("(+84) 901 234 567")).isEqualTo("+84901234567");
        assertThat(Phones.normalize("   ")).isNull();
        assertThat(Phones.normalize(null)).isNull();
    }
}
