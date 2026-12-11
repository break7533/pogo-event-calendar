import { createContext, useContext } from "react";
import type { Source } from "../../content/schema/index.ts";
import { useNow } from "../common/useNow.ts";
import { useViewerTimeZone } from "../common/useViewerTimeZone.ts";

export type ItemContextValue = {
  /** The week's sources by id, for "Sources (n)". */
  sources: ReadonlyMap<string, Source>;
  /** False when every item shares one level: the page notice says it once instead (spec §7). */
  showVerification: boolean;
  /** Only the latest week shows live labels (Today, Passed, Happening now, Ended). */
  live: boolean;
  /** Items not in the previous week's file ("New this week"). */
  newIds: ReadonlySet<string>;
};

export const ItemContext = createContext<ItemContextValue>({ sources: new Map(), showVerification: true, live: false, newIds: new Set() });

export const useItemContext = () => useContext(ItemContext);

/** The viewer's zone and "now" for live labels, or null (older week, or not mounted yet). */
export function useLiveClock(): { zone: string; now: number } | null {
  const { live } = useItemContext();
  const zone = useViewerTimeZone();
  const now = useNow();
  return live && zone !== undefined && now !== undefined ? { zone, now } : null;
}
