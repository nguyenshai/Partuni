/**
 * Working slots: a day and a period of that day, written `<DAY>_<PERIOD>` (for example `SAT_MORNING`).
 * The server uses the same strings (UC07 filter, UC12 job form).
 */
export const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
export const PERIODS = ["MORNING", "AFTERNOON", "EVENING"] as const;

export type Day = (typeof DAYS)[number];
export type Period = (typeof PERIODS)[number];

export const DAY_LABELS: Record<Day, string> = {
  MON: "Mon",
  TUE: "Tue",
  WED: "Wed",
  THU: "Thu",
  FRI: "Fri",
  SAT: "Sat",
  SUN: "Sun",
};

export const PERIOD_LABELS: Record<Period, string> = {
  MORNING: "Morning",
  AFTERNOON: "Afternoon",
  EVENING: "Evening",
};

export function toSlot(day: Day, period: Period): string {
  return `${day}_${period}`;
}

/** The day and period of a slot string, or null if it is not one. */
export function parseSlot(slot: string): { day: Day; period: Period } | null {
  const parts = slot.split("_");
  if (parts.length !== 2) return null;
  const day = DAYS.find((d) => d === parts[0]);
  const period = PERIODS.find((p) => p === parts[1]);
  return day && period ? { day, period } : null;
}

function rank(slot: string): number {
  const parsed = parseSlot(slot);
  return parsed ? DAYS.indexOf(parsed.day) * PERIODS.length + PERIODS.indexOf(parsed.period) : -1;
}

/** Valid slots only, without duplicates, Monday first and morning before evening. */
export function sortSlots(slots: readonly string[]): string[] {
  return [...new Set(slots)].filter((s) => parseSlot(s) !== null).sort((a, b) => rank(a) - rank(b));
}

/** Adds the slot if it is missing, removes it if it is there. */
export function toggleSlot(slots: readonly string[], slot: string): string[] {
  return sortSlots(slots.includes(slot) ? slots.filter((s) => s !== slot) : [...slots, slot]);
}

/** "Sat morning, Sun afternoon" for a list of slots. */
export function formatSlots(slots: readonly string[]): string {
  return sortSlots(slots)
    .map((s) => {
      const { day, period } = parseSlot(s)!;
      return `${DAY_LABELS[day]} ${PERIOD_LABELS[period].toLowerCase()}`;
    })
    .join(", ");
}
