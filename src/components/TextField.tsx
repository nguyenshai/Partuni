import { useState } from "react";
import { Pressable, Text, TextInput, TextInputProps, View } from "react-native";

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
  /** Password field with a Show/Hide toggle. */
  secure?: boolean;
}

export function TextField({ label, error, secure = false, ...inputProps }: Props) {
  const [hidden, setHidden] = useState(secure);

  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm font-medium text-ink">{label}</Text>
      <View
        className={`flex-row items-center rounded-xl border bg-white px-3 ${
          error ? "border-danger" : "border-gray-200"
        }`}
      >
        <TextInput
          className="h-12 flex-1 text-base text-ink"
          placeholderTextColor="#9CA3AF"
          autoCapitalize="none"
          secureTextEntry={hidden}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
          >
            <Text className="text-sm font-medium text-primary">{hidden ? "Show" : "Hide"}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text className="mt-1 text-sm text-danger">{error}</Text> : null}
    </View>
  );
}
