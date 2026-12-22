package com.partuni.common.web;

import com.partuni.common.error.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Unit tests for the optional page and size query parameters. */
class PageParamsTest {
    @Test
    void withoutPageAndSizeTheCallerGetsTheFullList() {
        assertThat(PageParams.of(null, null)).isEmpty();
    }

    @Test
    void aMissingSizeDefaultsTo20AndAMissingPageDefaultsToZero() {
        Optional<Pageable> onlyPage = PageParams.of(2, null);
        assertThat(onlyPage.get().getPageNumber()).isEqualTo(2);
        assertThat(onlyPage.get().getPageSize()).isEqualTo(20);

        Optional<Pageable> onlySize = PageParams.of(null, 5);
        assertThat(onlySize.get().getPageNumber()).isZero();
        assertThat(onlySize.get().getPageSize()).isEqualTo(5);
    }

    @Test
    void sizeBoundariesAre1AndFifty() {
        assertThat(PageParams.of(0, 1).get().getPageSize()).isEqualTo(1);
        assertThat(PageParams.of(0, 50).get().getPageSize()).isEqualTo(50);
        assertThatThrownBy(() -> PageParams.of(0, 0)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> PageParams.of(0, 51)).isInstanceOf(BadRequestException.class);
    }

    @Test
    void aNegativePageIsRejected() {
        assertThatThrownBy(() -> PageParams.of(-1, 10)).isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("page"));
    }
}
