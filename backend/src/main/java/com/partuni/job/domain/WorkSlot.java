package com.partuni.job.domain;

import com.partuni.common.error.BadRequestException;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

/**
 * One block of a working week: a day and a period of that day, written {@code <DAY>_<PERIOD>}, for example
 * {@code SAT_MORNING}. Recruiters tick the slots a job needs; students filter by the slots they can attend (UC07, UC12).
 */
public record WorkSlot(Day day, Period period) implements Comparable<WorkSlot> {

    public enum Day { MON, TUE, WED, THU, FRI, SAT, SUN }

    public enum Period { MORNING, AFTERNOON, EVENING }

    /** The slot named by {@code raw} (upper case, surrounding spaces allowed); 400 with {@code fields.slots} otherwise. */
    public static WorkSlot parse(String raw) {
        String[] parts = raw == null ? new String[0] : raw.trim().split("_", -1);
        if (parts.length == 2) {
            try {
                return new WorkSlot(Day.valueOf(parts[0]), Period.valueOf(parts[1]));
            } catch (IllegalArgumentException e) {
                // falls through to the error below
            }
        }
        throw new BadRequestException("Unknown working slot: " + raw,
                Map.of("slots", "Use DAY_PERIOD, e.g. SAT_MORNING (days MON-SUN, periods MORNING, AFTERNOON, EVENING)"));
    }

    /** Blank entries and duplicates dropped, ordered by day (Monday first) and then period. Null means none. */
    public static List<WorkSlot> parseAll(Collection<String> raw) {
        TreeSet<WorkSlot> slots = new TreeSet<>();
        if (raw != null) {
            for (String value : raw) {
                if (value != null && !value.isBlank()) {
                    slots.add(parse(value));
                }
            }
        }
        return List.copyOf(slots);
    }

    public String value() {
        return day + "_" + period;
    }

    @Override
    public int compareTo(WorkSlot other) {
        int byDay = day.compareTo(other.day);
        return byDay != 0 ? byDay : period.compareTo(other.period);
    }
}
