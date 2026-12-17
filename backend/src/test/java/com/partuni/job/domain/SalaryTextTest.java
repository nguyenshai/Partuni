package com.partuni.job.domain;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SalaryTextTest {

    @Test
    void formatsEveryCombination() {
        assertThat(SalaryText.format(null, null)).isNull();
        assertThat(SalaryText.format(3_000_000L, 5_000_000L)).isEqualTo("3.000.000 - 5.000.000 VND/tháng");
        assertThat(SalaryText.format(3_000_000L, null)).isEqualTo("Từ 3.000.000 VND/tháng");
        assertThat(SalaryText.format(null, 5_000_000L)).isEqualTo("Đến 5.000.000 VND/tháng");
        assertThat(SalaryText.format(4_000_000L, 4_000_000L)).isEqualTo("4.000.000 VND/tháng");
        assertThat(SalaryText.format(0L, 0L)).isEqualTo("0 VND/tháng");
    }
}
