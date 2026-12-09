import type { ReactNode } from "react";
import { Loading, Screen } from "./Screen";
import { ErrorBanner } from "./ErrorBanner";

export function Loaded<T>({
  state,
  children,
}: {
  state: {
    loading: boolean;
    error: string | null;
    data: T | null;
    reload: () => void;
  };
  children: (data: T) => ReactNode;
}) {
  if (state.error)
    return (
      <Screen>
        <ErrorBanner message={state.error} onRetry={state.reload} />
      </Screen>
    );
  if (state.loading || state.data === null) return <Loading />;
  return <Screen>{children(state.data)}</Screen>;
}
