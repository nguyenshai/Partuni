import { Pressable, Text, View } from "react-native";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string | null;
  disabled?: boolean;
  /** Each option gets `${testID}.${value}`. */
  testID?: string;
};

/** A row of pill buttons for picking one enum value (role, employment type, ...). */
export function Choice<T extends string>({ label, options, value, onChange, error, disabled, testID }: Props<T>) {
  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm font-medium text-slate-700">{label}</Text>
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
              className={`mr-2 mb-2 rounded-full border px-4 py-2 ${
                selected ? "border-blue-700 bg-blue-700" : "border-slate-300 bg-white"
              }`}
            >
              <Text className={selected ? "font-semibold text-white" : "text-slate-700"}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text className="mt-1 text-sm text-red-600">{error}</Text> : null}
    </View>
  );
}
