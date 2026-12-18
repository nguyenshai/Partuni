import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { subscribeToSlowRequests } from "@/shared/api/client";

/**
 * Blue strip over the top of every screen while a request is still waiting for the server.
 * The server sleeps after an hour without use, so the first request of the day can take up to a minute.
 */
export function ServerWakingBanner() {
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    subscribeToSlowRequests(setWaiting);
    return () => subscribeToSlowRequests(null);
  }, []);

  if (!waiting) return null;
  return (
    <View
      testID="server-waking-banner"
      accessibilityRole="alert"
      className="absolute left-0 right-0 top-0 z-50 flex-row items-center gap-3 bg-blue-600 px-4 pb-3 pt-12"
    >
      <ActivityIndicator color="#ffffff" />
      <Text className="flex-1 text-sm text-white">
        Connecting to the server. It was asleep and can take up to a minute to wake up.
      </Text>
    </View>
  );
}
