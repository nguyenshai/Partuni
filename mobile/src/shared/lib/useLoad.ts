import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { errorMessage } from "@/shared/api/client";

type LoadState<T> = {
  data: T | null;
  /** Set when the last load failed. Screens show it with Retry instead of the (stale or empty) data. */
  error: string | null;
  loading: boolean;
  reload: () => void;
};

/**
 * Runs `fn` each time the screen gains focus (first open and when coming back) and on every `reload()`. Never rejects: failures become `error`.
 * Only the latest call updates the state, so a slow old response cannot overwrite a new one.
 */
export function useLoad<T>(fn: () => Promise<T>): LoadState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const callId = useRef(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const reload = useCallback(() => {
    const id = ++callId.current;
    setLoading(true);
    setError(null);
    Promise.resolve()
      .then(() => fnRef.current())
      .then((result) => {
        if (id !== callId.current) return;
        setData(result);
      })
      .catch((e: unknown) => {
        if (id !== callId.current) return;
        setError(errorMessage(e));
      })
      .finally(() => {
        if (id === callId.current) setLoading(false);
      });
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
      return () => {
        // Ignore responses that arrive after the screen loses focus.
        callId.current++;
      };
    }, [reload]),
  );

  return { data, error, loading, reload };
}
