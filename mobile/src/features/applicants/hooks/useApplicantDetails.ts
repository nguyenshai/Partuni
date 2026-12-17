import { useEffect, useRef, useState } from "react";
import { Alert, Linking } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { applicantCvPath, decide, getApplicant } from "@/features/applicants/api";
import type { Decision, RecruiterApplicationDetail } from "@/features/applicants/types";
import { openPdf } from "@/shared/lib/pdf";
import { useLoad } from "@/shared/lib/useLoad";

const NO_APP = "No app on this phone can open this link.";
type Busy = null | "cv" | "ACCEPTED" | "REJECTED";

/** UC14 review an application, UC15 accept or reject it, UC16 contact the candidate. */
export function useApplicantDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useLoad(() => getApplicant(String(id)));
  // The decision response replaces what was loaded, so the screen shows the new status at once.
  const [decided, setDecided] = useState<RecruiterApplicationDetail | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  // Set synchronously, so a fast double tap cannot send two requests before the state updates.
  const sending = useRef(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  // Fresh data (after a reload, or a change made elsewhere) replaces the local post-action copy.
  useEffect(() => {
    setDecided(null);
  }, [app.data]);
  const a = decided ?? app.data;
  async function openCv(appId: string, name: string) {
    if (sending.current) return;
    sending.current = true;
    setBusy("cv");
    setError(null);
    try {
      await openPdf(applicantCvPath(appId), name);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      sending.current = false;
      setBusy(null);
    }
  }
  function confirm(decision: Decision) {
    const accept = decision === "ACCEPTED";
    Alert.alert(
      accept ? "Accept application" : "Reject application",
      accept ? "Accept this application? This decision is final." : "Reject this application? This decision is final.",
      [
        { text: "Cancel", style: "cancel" },
        { text: accept ? "Accept" : "Reject", style: accept ? "default" : "destructive", onPress: () => send(decision) },
      ],
    );
  }
  async function send(decision: Decision) {
    if (sending.current) return;
    sending.current = true;
    setBusy(decision);
    setError(null);
    setSuccess(null);
    setMessageError(null);
    try {
      const trimmed = message.trim();
      const updated = await decide(String(id), trimmed ? { decision, message: trimmed } : { decision });
      setDecided(updated);
      setMessage("");
      setSuccess(decision === "ACCEPTED" ? "Application accepted." : "Application rejected.");
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiError && e.status === 409) {
        // Already decided elsewhere (UC15 A2/A5): show the real status.
        setDecided(null);
        app.reload();
      } else if (e instanceof ApiError && e.status === 400) {
        setMessageError(fieldErrors(e).message ?? null);
      }
    } finally {
      sending.current = false;
      setBusy(null);
    }
  }
  async function openLink(url: string, webOnly = false) {
    setLinkError(null);
    if (webOnly && !/^https?:\/\//i.test(url)) {
      setLinkError(NO_APP);
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      setLinkError(NO_APP);
    }
  }

  return { app, busy, message, setMessage, messageError, error, success, linkError, a, openCv, confirm, openLink };
}
