import type { ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/shared/theme";

/** Scrollable page with the standard padding and background. `footer` stays fixed at the bottom (Figma action bar). */
export function Screen({ children, footer, topInset }: { children: ReactNode; footer?: ReactNode; topInset?: boolean }) {
  // Screens without a navigation header must keep clear of the status bar themselves.
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-background"
      style={topInset ? { paddingTop: insets.top } : undefined}
    >
      <ScrollView className="flex-1" contentContainerClassName="p-screen pb-10" keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? <View className="px-screen pb-6 pt-3">{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

/** Large page title with an optional subtitle (Figma tab screens). */
export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View className="mb-4">
      <Text className="text-title text-ink">{title}</Text>
      {subtitle ? <Text className="mt-1 text-body text-muted">{subtitle}</Text> : null}
    </View>
  );
}

/** Full-page spinner for the first load. */
export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-background p-6">
      <ActivityIndicator size="large" color={colors.primary} />
      <Text className="mt-3 text-sm text-muted">{label}</Text>
    </View>
  );
}

/** White card used for list items and sections. */
export function Card({ children, className = "", testID }: { children: ReactNode; className?: string; testID?: string }) {
  return (
    <View testID={testID} className={`mb-3 rounded-card border border-outline bg-surface p-4 ${className}`}>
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
      <Text className="text-xs uppercase text-muted">{label}</Text>
      <Text selectable={selectable} className="text-base text-ink">{value && value.trim() ? value : "—"}</Text>
    </View>
  );
}
