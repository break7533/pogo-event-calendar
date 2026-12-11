/** Where an item's full details live: its week page (the latest week is "/"), at its anchor. */
export function itemHref(weekId: string, itemId: string, latestId: string | null): { pathname: string; hash: string } {
  return { pathname: weekId === latestId ? "/" : `/weeks/${weekId}`, hash: `#item-${itemId}` };
}
