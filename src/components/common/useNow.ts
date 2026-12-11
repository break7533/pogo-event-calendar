import { useSyncExternalStore } from "react";

const MINUTE = 60_000;
/** Rounded to the minute so the snapshot stays the same between renders within a minute. */
const currentMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE;
const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, MINUTE / 2);
  return () => clearInterval(timer);
};
const serverSnapshot = () => undefined;

/** "Now" (to the minute) after mount; undefined while prerendering and hydrating (spec §4). */
export function useNow(): number | undefined {
  return useSyncExternalStore(subscribe, currentMinute, serverSnapshot);
}
