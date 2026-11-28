import { Text, View } from "react-native";
import type { Option } from "../types/common";
import { Chip } from "./Chip";

interface Props<T extends string> {
  label: string;
  options: Option<T>[];
  /** null means "any" (the first chip). */
  value: T | null;
  onChange: (value: T | null) => void;
  allLabel?: string;
}

/** Single choice from a short list, shown as chips. Reusable for any form. */
export function OptionPicker<T extends string>({ label, options, value, onChange, allLabel = "Any" }: Props<T>) {
  return (
    <View className="mb-5">
      <Text className="mb-2 text-sm font-medium text-ink">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        <Chip label={allLabel} selected={value === null} onPress={() => onChange(null)} />
        {options.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={value === option.value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    </View>
  );
}