import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";
import type { WatchSource } from "vue";
import type { PaginatedResponse } from "../utils/types";

export type FeedStatus = "loading" | "ready" | "empty" | "error";

/**
 * How far a list was read, per page visit: the pages "Load more" added and the scroll position. Going Back to the list used to show
 * only its first page, so the visitor landed somewhere else (QA, 28 Nov). Kept for this tab only.
 */
const readSoFar = new Map<string, { pages: number; scrollY: number }>();

/** This visit to the page: the address and the history entry, so another visit to the same address starts from the top. */
function visitKey(): string | null {
  if (typeof window === "undefined") return null;
  const position = (window.history.state as { position?: number } | null)?.position;
  return `${window.location.pathname}${window.location.search}@${position ?? ""}`;
}

/**
 * Loads one paginated public list for a Noun section and tracks its state,
 * so the section can show loading cards, the results, an empty state or an
 * error with a retry.
 *
 * `load` receives an AbortSignal and the page to fetch. A newer request (a
 * filter change or a retry) aborts the one still in flight, so a slow earlier
 * response can never overwrite a newer one. Pass `deps` to start over from
 * page 1 when they change; `loadMore` appends the next page.
 */
export function useNounFeed<T>(
  load: (signal: AbortSignal, page: number) => Promise<PaginatedResponse<T>>,
  deps: WatchSource[] = [],
) {
  const status = ref<FeedStatus>("loading");
  const items = shallowRef<T[]>([]);
  const meta = shallowRef<PaginatedResponse<T>["meta"] | null>(null);
  const loadingMore = ref(false);
  const loadMoreFailed = ref(false);
  let controller: AbortController | null = null;
  const key = visitKey();
  // What to bring back on arrival, read once: a later reload (a filter change) starts from page 1.
  let restore = key ? readSoFar.get(key) ?? null : null;

  function begin() {
    controller?.abort();
    controller = new AbortController();
    return controller;
  }

  async function reload() {
    const current = begin();
    status.value = "loading";
    loadingMore.value = false;
    loadMoreFailed.value = false;
    try {
      const response = await load(current.signal, 1);
      if (current.signal.aborted) return;
      items.value = response.data ?? [];
      meta.value = response.meta ?? null;
      status.value = items.value.length ? "ready" : "empty";
      const back = restore;
      restore = null;
      if (key) readSoFar.set(key, { pages: 1, scrollY: 0 });
      if (back && back.pages > 1) await bringBack(current, back);
    } catch {
      if (current.signal.aborted) return;
      items.value = [];
      meta.value = null;
      status.value = "error";
    }
  }

  // Loads the pages read before, then returns to where the visitor was.
  async function bringBack(current: AbortController, back: { pages: number; scrollY: number }) {
    try {
      while (meta.value && meta.value.current_page < Math.min(back.pages, meta.value.last_page)) {
        const response = await load(current.signal, meta.value.current_page + 1);
        if (current.signal.aborted) return;
        items.value = [...items.value, ...(response.data ?? [])];
        meta.value = response.meta ?? meta.value;
      }
    } catch {
      if (current.signal.aborted) return;
    }
    // Where the visitor was when they left: the router keeps it in this history entry. Going there only works once the pages are back.
    const saved = (window.history.state as { scroll?: { top?: number } } | null)?.scroll?.top;
    const top = typeof saved === "number" ? saved : back.scrollY;
    if (key) readSoFar.set(key, { pages: meta.value?.current_page ?? 1, scrollY: top });
    if (top > 0) setTimeout(() => window.scrollTo({ top, behavior: "instant" as ScrollBehavior }), 0);
  }

  const hasMore = computed(
    () => !!meta.value && meta.value.current_page < meta.value.last_page,
  );

  async function loadMore() {
    if (!hasMore.value || loadingMore.value || !meta.value) return;
    const current = begin();
    loadingMore.value = true;
    loadMoreFailed.value = false;
    try {
      const response = await load(current.signal, meta.value.current_page + 1);
      if (current.signal.aborted) return;
      items.value = [...items.value, ...(response.data ?? [])];
      meta.value = response.meta ?? meta.value;
      if (key) readSoFar.set(key, { pages: meta.value?.current_page ?? 1, scrollY: window.scrollY });
    } catch {
      if (current.signal.aborted) return;
      loadMoreFailed.value = true;
    } finally {
      if (!current.signal.aborted) loadingMore.value = false;
    }
  }

  if (deps.length) watch(deps, reload);
  reload();
  onBeforeUnmount(() => controller?.abort());

  return { status, items, meta, reload, hasMore, loadMore, loadingMore, loadMoreFailed };
}
