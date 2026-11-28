import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../api/errors";

export type AsyncStatus = "loading" | "ready" | "error";

interface State<T> {
  status: AsyncStatus;
  data: T | null;
  error: string | null;
}

function messageOf(e: unknown): string {
  return e instanceof ApiError ? e.message : "Something went wrong. Please try again.";
}

/**
 * Loads data when the screen opens and again whenever `load` changes.
 *
 * - `load` MUST be wrapped in useCallback, with the values it uses as
 *   dependencies. A new `load` function means "fetch again".
 * - While a reload is running, the previous `data` is kept so lists do not flicker.
 * - A slow response that arrives after a newer request (or after the screen
 *   closed) is ignored.
 * - `reload()` fetches again, for pull-to-refresh and "Try again" buttons.
 *
 * Example:
 *   const load = useCallback(() => getJob(id), [id]);
 *   const { data, status, error, reload } = useAsyncData(load);
 */
export function useAsyncData<T>(load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ status: "loading", data: null, error: null });
  const latestRequest = useRef(0);

  const run = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setState((prev) => ({ status: "loading", data: prev.data, error: null }));
    try {
      const data = await load();
      if (requestId === latestRequest.current) setState({ status: "ready", data, error: null });
    } catch (e) {
      if (requestId === latestRequest.current) setState({ status: "error", data: null, error: messageOf(e) });
    }
  }, [load]);

  useEffect(() => {
    void run();
    return () => {
      // Ignore any response that is still on its way.
      latestRequest.current += 1;
    };
  }, [run]);

  return { ...state, reload: run };
}