import { createContext, useContext } from "react";
import type { Source } from "../../content/schema/index.ts";

export type ItemContextValue = {
  /** The week's sources by id, for "Sources (n)". */
  sources: ReadonlyMap<string, Source>;
  /** False when every item shares one level: the page notice says it once instead (spec §7). */
  showVerification: boolean;
};

export const ItemContext = createContext<ItemContextValue>({ sources: new Map(), showVerification: true });

export const useItemContext = () => useContext(ItemContext);
