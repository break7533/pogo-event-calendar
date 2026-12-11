import { CircleCheck, Radio, Sparkle } from "lucide-react";
import { LIVE_LABELS, type LiveStatus } from "../../content/live.ts";
import { useItemContext } from "./context.ts";
import styles from "./blocks.module.css";

/** "Happening now" / "Ended", as icon + text. Nothing for null. */
export function LiveLabel({ status }: { status: LiveStatus }) {
  if (!status) return null;
  const Icon = status === "now" ? Radio : CircleCheck;
  return (
    <span className={`${styles.live} ${status === "now" ? styles.liveNow : styles.liveEnded}`}>
      <Icon aria-hidden="true" size={14} strokeWidth={2} />
      {LIVE_LABELS[status]}
    </span>
  );
}

/** "New this week" for items that were not in the previous week's briefing. */
export function NewLabel({ id }: { id: string }) {
  const { newIds } = useItemContext();
  if (!newIds.has(id)) return null;
  return (
    <span className={`${styles.live} ${styles.isNew}`}>
      <Sparkle aria-hidden="true" size={14} strokeWidth={2} />
      New this week
    </span>
  );
}
