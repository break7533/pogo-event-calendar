import {
  Calendar,
  CircleDot,
  Egg,
  Flashlight,
  History,
  Leaf,
  MapIcon,
  ScrollText,
  Swords,
  Ticket,
  Timer,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { getCategory, type CategoryId } from "../../content/categories.ts";
import styles from "./CategoryLabel.module.css";

/** Lucide components for the icon names in src/content/categories.ts. */
const ICONS: Record<string, LucideIcon> = {
  users: Users,
  history: History,
  swords: Swords,
  timer: Timer,
  flashlight: Flashlight,
  egg: Egg,
  zap: Zap,
  trophy: Trophy,
  ticket: Ticket,
  calendar: Calendar,
  leaf: Leaf,
  map: MapIcon,
  "scroll-text": ScrollText,
  "circle-dot": CircleDot,
};

/** Category as text plus a decorative glyph, in one ink color (spec §7). */
export function CategoryLabel({ category }: { category: CategoryId }) {
  const { label, icon } = getCategory(category);
  const Icon = ICONS[icon] ?? CircleDot;
  return (
    <span className={styles.label}>
      <Icon className={styles.icon} aria-hidden="true" size={14} strokeWidth={2} />
      {label}
    </span>
  );
}
