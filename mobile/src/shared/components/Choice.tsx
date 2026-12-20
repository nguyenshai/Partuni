import { Pressable, Text, View } from "react-native";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string | null;
  disabled?: boolean;
  /** Options share the row equally (the role cards on Register). */
  fill?: boolean;
  /** Each option gets `${testID}.${value}`. */
  testID?: string;
};

/** A row of pill buttons for picking one enum value (role, employment type, ...). */
export function Choice<T extends string>({ label, options, value, onChange, error, disabled, fill, testID }: Props<T>) {
  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm font-medium text-ink">{label}</Text>
      <View className="flex-row flex-wrap">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              testID={testID ? `${testID}.${o.value}` : undefined}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(o.value)}
              className={`mr-2 mb-2 min-h-touch justify-center border px-4 py-2 ${fill ? "flex-1 items-center rounded-xl" : "rounded-pill"} ${
                selected ? "border-primary bg-primary-container" : "border-outline bg-surface"
              }`}
            >
              <Text className={selected ? "font-semibold text-primary" : "text-ink"}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text className="mt-1 text-sm text-error">{error}</Text> : null}
    </View>
  );
}
