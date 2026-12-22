import { Pressable, Text, View } from "react-native";
import { DAYS, DAY_LABELS, PERIODS, PERIOD_LABELS, toSlot, toggleSlot } from "@/shared/lib/slots";

type Props = {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  hint?: string;
  /** Each cell gets `${testID}.${slot}`, e.g. `jobEditor.slots.SAT_MORNING`. */
  testID?: string;
};

/** A week grid, 7 days by 3 periods, where each cell is on or off (UC07 filter, UC12 job form). */
export function SlotPicker({ label, value, onChange, disabled, hint, testID }: Props) {
  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm font-medium text-ink">{label}</Text>
      <View className="flex-row">
        <View className="w-12" />
        {PERIODS.map((p) => (
          <Text key={p} className="flex-1 text-center text-xs text-muted">
            {PERIOD_LABELS[p]}
          </Text>
        ))}
      </View>
      {DAYS.map((day) => (
        <View key={day} className="flex-row items-center">
          <Text className="w-12 text-sm text-ink">{DAY_LABELS[day]}</Text>
          {PERIODS.map((period) => {
            const slot = toSlot(day, period);
            const selected = value.includes(slot);
            return (
              <Pressable
                key={slot}
                testID={testID ? `${testID}.${slot}` : undefined}
                accessibilityRole="checkbox"
                accessibilityLabel={`${DAY_LABELS[day]} ${PERIOD_LABELS[period].toLowerCase()}`}
                accessibilityState={{ checked: selected, disabled }}
                disabled={disabled}
                onPress={() => onChange(toggleSlot(value, slot))}
                className={`m-0.5 min-h-touch flex-1 items-center justify-center rounded-lg border ${
                  selected ? "border-primary bg-primary-container" : "border-outline bg-surface"
                }`}
              >
                <Text className={selected ? "font-semibold text-primary" : "text-muted"}>{selected ? "✓" : ""}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      {hint ? <Text className="mt-1 text-xs text-muted">{hint}</Text> : null}
    </View>
  );
}
