import {useTestId} from "@/lib/testId";
import { Text, TextInput, View, type TextInputProps } from "react-native";

type Props = Omit<TextInputProps, "className"> & {
  label: string;
  /** Error shown under the input (client check or server `fields[name]`). */
  error?: string | null;
  hint?: string;
};

export function TextField({ label, error, hint, multiline, ...input }: Props) {
  const id=useTestId(label);
  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm font-medium text-slate-700">{label}</Text>
      <TextInput testID={id}
        placeholderTextColor="#94a3b8"
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        className={`rounded-lg border bg-white px-3 py-2 text-base text-slate-900 ${
          multiline ? "min-h-24" : ""
        } ${error ? "border-red-500" : "border-slate-300"}`}
        {...input}
      />
      {error ? (
        <Text className="mt-1 text-sm text-red-600">{error}</Text>
      ) : hint ? (
        <Text className="mt-1 text-xs text-slate-500">{hint}</Text>
      ) : null}
    </View>
  );
}
