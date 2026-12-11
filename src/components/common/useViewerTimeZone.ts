import { useSyncExternalStore } from "react";
import { getViewerTimeZone } from "../../lib/time/index.ts";

const subscribe = () => () => {};
const serverSnapshot = () => undefined;

/**
 * The viewer's IANA zone, or undefined while prerendering and hydrating, so the static HTML and
 * the first client render match (spec §4). React re-renders with the real zone right after.
 */
export function useViewerTimeZone(): string | undefined {
  return useSyncExternalStore(subscribe, getViewerTimeZone, serverSnapshot);
}
