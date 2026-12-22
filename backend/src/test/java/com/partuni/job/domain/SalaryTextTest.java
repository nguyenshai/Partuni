package com.partuni.job.domain;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SalaryTextTest {

    @Test
    void formatsEveryCombination() {
        assertThat(SalaryText.format(null, null, PayPeriod.MONTH)).isNull();
        assertThat(SalaryText.format(3_000_000L, 5_000_000L, PayPeriod.MONTH)).isEqualTo("3.000.000 - 5.000.000 VND/tháng");
        assertThat(SalaryText.format(3_000_000L, null, PayPeriod.MONTH)).isEqualTo("Từ 3.000.000 VND/tháng");
        assertThat(SalaryText.format(null, 5_000_000L, PayPeriod.MONTH)).isEqualTo("Đến 5.000.000 VND/tháng");
        assertThat(SalaryText.format(4_000_000L, 4_000_000L, PayPeriod.MONTH)).isEqualTo("4.000.000 VND/tháng");
        assertThat(SalaryText.format(0L, 0L, PayPeriod.MONTH)).isEqualTo("0 VND/tháng");
    }

    @Test
    void hourlyPayUsesPerHourUnit() {
        assertThat(SalaryText.format(30_000L, 50_000L, PayPeriod.HOUR)).isEqualTo("30.000 - 50.000 VND/giờ");
        assertThat(SalaryText.format(30_000L, null, PayPeriod.HOUR)).isEqualTo("Từ 30.000 VND/giờ");
        assertThat(SalaryText.format(null, null, PayPeriod.HOUR)).isNull();
    }
}
