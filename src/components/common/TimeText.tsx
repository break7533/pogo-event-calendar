import { formatTimePoint, formatWindow, type FormatOptions, type TimePoint, type TimeWindow } from "../../lib/time/index.ts";
import { useViewerTimeZone } from "./useViewerTimeZone.ts";

const options = (zone: string | undefined, style: FormatOptions): FormatOptions => (zone ? { ...style, zone } : style);

/** One point as `<time>`: zoned points switch to the viewer's zone after mount (spec §7). */
export function TimeText({ point, className, ...style }: { point: TimePoint; className?: string } & Omit<FormatOptions, "zone">) {
  const zone = useViewerTimeZone();
  const shown = formatTimePoint(point, options(zone, style));
  return (
    <time
      {...(className ? { className } : {})}
      {...(shown.dateTime ? { dateTime: shown.dateTime } : {})}
      {...(shown.original ? { title: `Source time: ${shown.original}` } : {})}
    >
      {shown.text}
    </time>
  );
}

/** A window ("Sat 12 Dec · 14:00–17:00"); `dateTime` is its start when the start is known. */
export function TimeRange({ window, className, ...style }: { window: TimeWindow; className?: string } & Omit<FormatOptions, "zone">) {
  const zone = useViewerTimeZone();
  const shown = formatWindow(window, options(zone, style));
  const start = formatTimePoint(window.start).dateTime;
  return (
    <time
      {...(className ? { className } : {})}
      {...(start ? { dateTime: start } : {})}
      {...(shown.original ? { title: `Source time: ${shown.original}` } : {})}
    >
      {shown.text}
    </time>
  );
}
