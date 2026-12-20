import { useRef, useState } from "react";
import { errorMessage } from "@/shared/api/client";
import { appendPage, PAGE_SIZE } from "@/shared/lib/pages";
import { useLoad } from "@/shared/lib/useLoad";

type Rows<T> = { rows: T[]; hasMore: boolean };

/**
 * useLoad for a list served in pages. `reload` (focus, retry) fetches the pages already shown again;
 * `reset` goes back to the first page (new search or filter). A failed `loadMore` keeps the rows.
 */
export function usePagedLoad<T>(load: (page: number) => Promise<T[]>, id: (t: T) => string) {
  const pages = useRef(1);
  // Bumped by reset(), so a late "load more" of the previous search is dropped.
  const search = useRef(0);
  const busy = useRef(false);
  const [more, setMore] = useState<(Rows<T> & { base: Rows<T> }) | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const first = useLoad<Rows<T>>(async () => {
    setMoreError(null);
    let rows: T[] = [];
    let last: T[] = [];
    for (let p = 0; p < pages.current; p++) {
      last = await load(p);
      rows = appendPage(rows, last, id);
      if (last.length < PAGE_SIZE) break;
    }
    return { rows, hasMore: last.length === PAGE_SIZE };
  });
  const current = more && more.base === first.data ? more : first.data;

  async function loadMore() {
    const base = first.data;
    if (busy.current || !base || !current) return;
    busy.current = true;
    const started = search.current;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const next = await load(pages.current);
      if (started !== search.current) return;
      pages.current += 1;
      setMore({ base, rows: appendPage(current.rows, next, id), hasMore: next.length === PAGE_SIZE });
    } catch (e) {
      if (started === search.current) setMoreError(errorMessage(e));
    } finally {
      busy.current = false;
      setLoadingMore(false);
    }
  }

  function reset() {
    search.current += 1;
    pages.current = 1;
    first.reload();
  }

  return {
    data: current?.rows ?? null,
    error: first.error,
    loading: first.loading,
    reload: first.reload,
    reset,
    loadMore,
    loadingMore,
    moreError,
    hasMore: current?.hasMore ?? false,
  };
}
