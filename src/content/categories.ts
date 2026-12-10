/**
 * Event and news categories (spec §8). The schema enum is derived from this list, so adding a
 * category here is the only change needed. `icon` is a Lucide icon name (kebab-case); the UI
 * maps it to a component (W1). Categories are shown as text + icon in one ink color (spec §7).
 */
export const CATEGORIES = [
  { id: "community-day", label: "Community Day", icon: "users" },
  { id: "community-day-classic", label: "Community Day Classic", icon: "history" },
  { id: "raid-day", label: "Raid Day", icon: "swords" },
  { id: "raid-hour", label: "Raid Hour", icon: "timer" },
  { id: "spotlight-hour", label: "Spotlight Hour", icon: "flashlight" },
  { id: "hatch-day", label: "Hatch Day", icon: "egg" },
  { id: "max-battles", label: "Max Battles", icon: "zap" },
  { id: "go-battle-league", label: "GO Battle League", icon: "trophy" },
  { id: "go-pass", label: "GO Pass", icon: "ticket" },
  { id: "event", label: "Event", icon: "calendar" },
  { id: "seasonal-event", label: "Seasonal event", icon: "leaf" },
  { id: "go-tour", label: "GO Tour", icon: "map" },
  { id: "special-research", label: "Special Research", icon: "scroll-text" },
  { id: "other", label: "Other", icon: "circle-dot" },
] as const;

export type Category = (typeof CATEGORIES)[number];
export type CategoryId = Category["id"];

export const CATEGORY_IDS = CATEGORIES.map((category) => category.id) as [CategoryId, ...CategoryId[]];

const byId = new Map<string, Category>(CATEGORIES.map((category) => [category.id, category]));

export function getCategory(id: CategoryId): Category {
  const category = byId.get(id);
  if (!category) throw new RangeError(`Unknown category: "${id}"`);
  return category;
}
