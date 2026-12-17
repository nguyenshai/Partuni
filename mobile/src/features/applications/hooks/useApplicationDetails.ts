import { useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { getApplication, submittedCvPath } from "@/features/applications/api";
import { errorMessage } from "@/shared/api/client";
import { openPdf } from "@/shared/lib/pdf";
import { useLoad } from "@/shared/lib/useLoad";

/** UC09 step 7 confirmation and UC10 detail: snapshot of what was sent, the CV and the status history. */
export function useApplicationDetails() {
  const { id, justSubmitted } = useLocalSearchParams<{ id: string; justSubmitted?: string }>();
  const app = useLoad(() => getApplication(String(id)));
  const [opening, setOpening] = useState(false);
  // Set synchronously, so a fast double tap cannot open the CV twice before the state updates.
  const sending = useRef(false);
  const [cvError, setCvError] = useState<string | null>(null);
  async function openCv(appId: string, name: string) {
    if (sending.current) return;
    sending.current = true;
    setOpening(true);
    setCvError(null);
    try {
      await openPdf(submittedCvPath(appId), name);
    } catch (e) {
      setCvError(errorMessage(e));
    } finally {
      sending.current = false;
      setOpening(false);
    }
  }

  return { justSubmitted, app, opening, cvError, openCv };
}
