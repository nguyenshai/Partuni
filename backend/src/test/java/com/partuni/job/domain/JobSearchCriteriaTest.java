package com.partuni.job.domain;

import com.partuni.common.error.BadRequestException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JobSearchCriteriaTest {

    @Test
    void negativeSalaryFiltersAreRejected() {
        assertThatThrownBy(() -> JobSearchCriteria.of(null, null, -1L, null, null, null))
                .isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("salaryMin"));
        assertThatThrownBy(() -> JobSearchCriteria.of(null, null, null, -5L, null, null))
                .isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("salaryMax"));
    }

    @Test
    void zeroIsAllowed() {
        assertThat(JobSearchCriteria.of(null, null, 0L, 0L, null, null).salaryMin()).isZero();
    }

    @Test
    void payPeriodIsParsedAndBlankMeansNoPeriod() {
        assertThat(JobSearchCriteria.of(null, null, 1L, null, "HOUR", null).payPeriod()).isEqualTo(PayPeriod.HOUR);
        assertThat(JobSearchCriteria.of(null, null, 1L, null, "", null).payPeriod()).isNull();
        assertThat(JobSearchCriteria.of(null, null, 1L, null, null, null).payPeriod()).isNull();
    }

    @Test
    void unknownPayPeriodIsRejectedWithFieldError() {
        assertThatThrownBy(() -> JobSearchCriteria.of(null, null, 1L, null, "WEEK", null))
                .isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("payPeriod"));
    }
}
