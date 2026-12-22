package com.partuni.job.domain;

import com.partuni.common.error.BadRequestException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class WorkSlotTest {

    @Test
    void parsesDayAndPeriod() {
        WorkSlot slot = WorkSlot.parse("SAT_MORNING");
        assertThat(slot.value()).isEqualTo("SAT_MORNING");
    }

    @Test
    void everyDayAndPeriodIsAValidSlot() {
        for (String day : List.of("MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN")) {
            for (String period : List.of("MORNING", "AFTERNOON", "EVENING")) {
                assertThat(WorkSlot.parse(day + "_" + period).value()).isEqualTo(day + "_" + period);
            }
        }
    }

    @Test
    void unknownSlotsAreRejectedWithAFieldError() {
        for (String bad : List.of("XXX", "SAT_NIGHT", "FUN_MORNING", "sat_morning", "SAT", "SAT_MORNING_X", "")) {
            assertThatThrownBy(() -> WorkSlot.parse(bad))
                    .as(bad)
                    .isInstanceOf(BadRequestException.class)
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("slots"));
        }
    }

    @Test
    void parseAllDropsBlanksAndDuplicatesAndOrdersByDayThenPeriod() {
        List<String> values = WorkSlot.parseAll(List.of("SUN_MORNING", " MON_EVENING ", "SAT_MORNING", "SUN_MORNING", " ", "SAT_AFTERNOON"))
                .stream().map(WorkSlot::value).toList();
        assertThat(values).containsExactly("MON_EVENING", "SAT_MORNING", "SAT_AFTERNOON", "SUN_MORNING");
    }

    @Test
    void parseAllOfNullIsEmpty() {
        assertThat(WorkSlot.parseAll(null)).isEmpty();
    }
}
