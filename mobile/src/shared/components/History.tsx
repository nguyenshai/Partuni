import { Text, View } from "react-native";
import { Card } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { formatDateTime, STATUS_LABELS } from "@/shared/lib/format";
import type { StatusHistoryEntry } from "@/shared/types/api";

/** Status history of an application, oldest first (the server already sends it in that order). */
export function History({ entries, testID = "application.history" }: { entries: StatusHistoryEntry[]; testID?: string }) {
  return (
    <Card testID={testID}>
      <Text className="mb-2 text-base font-semibold text-slate-900">History</Text>
      {entries.map((e, i) => (
        <View key={`${e.changedAt}-${i}`} className="mb-2">
          <View className="flex-row items-center">
            <StateBadge label={STATUS_LABELS[e.status] ?? e.status} tone={stateTone(e.status)} />
            <Text className="mb-1 text-xs text-slate-500">{formatDateTime(e.changedAt)}</Text>
          </View>
          {e.message !== null ? <Text className="text-sm text-slate-700">{e.message}</Text> : null}
        </View>
      ))}
    </Card>
  );
}
