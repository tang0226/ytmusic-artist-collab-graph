import { useSyncExternalStore } from "react"
import { appStore } from "../appStore"

// Below this, a duration is noise (e.g. ticking a frozen layout), and its
// rate would be a meaningless huge number
const NEGLIGIBLE_MS = 0.1;

/** Formats a per-frame duration as a per-second rate */
function formatRate(ms: number): string {
  if (ms < NEGLIGIBLE_MS) return "∞";
  return Math.floor(1000 / ms).toLocaleString();
}



const sub = appStore.subscribe, snap = appStore.snapshots;
export function GraphStatsOverlay() {
  const artistCount = useSyncExternalStore(sub, snap.artistCount);
  const songCount = useSyncExternalStore(sub, snap.songCount);
  const edgeCount = useSyncExternalStore(sub, snap.edgeCount);
  const tickTime = useSyncExternalStore(sub, snap.tickTime);
  const renderTime = useSyncExternalStore(sub, snap.renderTime);
  const frameTime = useSyncExternalStore(sub, snap.frameTime);

  const row = "flex gap-4";
  return (
    <div className="absolute right-1.5 bottom-1.5 flex flex-col items-end gap-1">
      <div className={row}>
        <span>{artistCount.toLocaleString()} artists</span>
        <span>{songCount.toLocaleString()} songs</span>
        <span>{edgeCount.toLocaleString()} edges</span>
      </div>
      <div className={row}>
        <span>{Math.round(1000 / frameTime)} ({formatRate(tickTime + renderTime)}) FPS</span>
        <span>{formatRate(tickTime)} tick</span>
        <span>{formatRate(renderTime)} render</span>
      </div>
    </div>
  )
}