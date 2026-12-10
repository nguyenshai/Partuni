import type { ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";

/** Scrollable page with the standard padding and background. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-slate-50">
      <ScrollView className="flex-1" contentContainerClassName="p-4 pb-10" keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Full-page spinner for the first load. */
export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-slate-50 p-6">
      <ActivityIndicator size="large" color="#1d4ed8" />
      <Text className="mt-3 text-sm text-slate-500">{label}</Text>
    </View>
  );
}

/** White card used for list items and sections. */
export function Card({ children, className = "", testID }: { children: ReactNode; className?: string; testID?: string }) {
  return (
    <View testID={testID} className={`mb-3 rounded-xl border border-slate-200 bg-white p-4 ${className}`}>
      {children}
    </View>
  );
}

/** Label + value row for detail screens. */
export function InfoRow({
  label,
  value,
  selectable,
}: {
  label: string;
  value: string | null | undefined;
  /** Lets the user long-press to copy the value (UC16 A4). */
  selectable?: boolean;
}) {
  return (
    <View className="mb-2">
      <Text className="text-xs uppercase text-slate-500">{label}</Text>
      <Text selectable={selectable} className="text-base text-slate-900">{value && value.trim() ? value : "—"}</Text>
    </View>
  );
}
