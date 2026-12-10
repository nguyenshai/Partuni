import { confirmAction } from "@/lib/confirm";
import { useState } from "react";
import { Alert, Linking, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { candidate, decide } from "@/api/sprint5";
import { ApiError, errorMessage } from "@/api/client";
import { formatDateTime } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";
import { Loaded } from "@/components/Loaded";
import { Button } from "@/components/Button";
import { SubmittedCv } from "@/components/SubmittedCv";
import { Card, InfoRow } from "@/components/Screen";
import { ErrorBanner } from "@/components/ErrorBanner";
import { TextField } from "@/components/TextField";
export default function CandidateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useLoad(() => candidate(id));
  const [message, set] = useState(""),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  async function submit(value: "ACCEPTED" | "REJECTED") {
    lock(true);
    fail("");
    try {
      await decide(id, value, message.trim());
      state.reload();
    } catch (e) {
      fail(errorMessage(e));
      if (e instanceof ApiError && e.status === 409) state.reload();
    } finally {
      lock(false);
    }
  }
  function contact(url: string) {
    Linking.openURL(url).catch(() =>
      Alert.alert(
        "Cannot open link",
        "Check that a compatible app is installed.",
      ),
    );
  }
  return (
    <Loaded state={state}>
      {(a) => (
        <>
          <Card>
            <Text className="text-xl font-semibold">
              {a.submittedProfile.fullName}
            </Text>
            {Object.entries(a.submittedProfile)
              .filter(
                ([k, v]) =>
                  k !== "fullName" && (typeof v === "string" || v === null),
              )
              .map(([k, v]) => (
                <InfoRow key={k} label={k} value={v} />
              ))}
            <InfoRow label="Job" value={a.jobTitle} />
            <InfoRow label="Cover note" value={a.coverNote} />
            {a.portfolioLinks.map((p, i) => (
              <Button key={i} title={p.label} onPress={() => contact(p.url)} />
            ))}
            <InfoRow label="Submitted CV" value={a.cv.displayName} />
            <SubmittedCv path={"/recruiter/applications/" + id + "/cv"} />
          </Card>
          <Card>
            {a.history.map((h, i) => (
              <InfoRow
                key={i}
                label={h.status}
                value={[formatDateTime(h.changedAt), h.message].filter(Boolean).join(" · ")}
              />
            ))}
            {a.submittedProfile.contactEmail && (
              <Button
                title="Email candidate"
                onPress={() =>
                  contact(
                    "mailto:" +
                      a.submittedProfile.contactEmail +
                      "?subject=" +
                      encodeURIComponent(a.jobTitle),
                  )
                }
              />
            )}
            {!!a.submittedProfile.phone && (
              <Button
                title="Call candidate"
                onPress={() => contact("tel:" + a.submittedProfile.phone)}
              />
            )}
            {!a.submittedProfile.phone && !a.submittedProfile.contactEmail && (
              <Text>No contact details provided.</Text>
            )}
          </Card>
          <ErrorBanner message={error} onRetry={state.reload} />
          {a.status === "PENDING" && (
            <Card>
              <TextField
                label="Decision message (optional)"
                value={message}
                onChangeText={set}
                maxLength={500}
              />
              {(["ACCEPTED", "REJECTED"] as const).map((v) => (
                <Button
                  key={v}
                  disabled={busy}
                  title={v === "ACCEPTED" ? "Accept" : "Reject"}
                  onPress={() =>
                    confirmAction("Confirm decision", v, () => submit(v))
                  }
                />
              ))}
            </Card>
          )}
        </>
      )}
    </Loaded>
  );
}
