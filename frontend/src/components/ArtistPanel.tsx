import { useEffect, useSyncExternalStore } from "react";
import { appStore } from "../appStore"

import { ExternalLink, Eye, X } from "lucide-react";
import { Spinner } from "./Spinner";

const button = "inline-flex cursor-pointer items-center gap-1 rounded-full bg-zinc-200 font-bold hover:bg-zinc-300 active:bg-zinc-400 disabled:cursor-default disabled:bg-zinc-100 disabled:text-zinc-400";
const textButton = "py-2 px-4";
const iconButton = "p-2";

const EXPLORE_LABELS: Record<ExploreStatus, string> = {
  unexplored: "Explore",
  loading: "Exploring",
  explored: "Explored",
  error: "Retry",
  unavailable: "Unavailable",
};

export function ArtistPanel({ artistId: id }: { artistId: string }) {
  const artistsSnap = useSyncExternalStore(appStore.subscribe, appStore.snapshots.artists);
  const collabArtistsSnap = useSyncExternalStore(appStore.subscribe, appStore.snapshots.collabArtists);
  const artist = artistsSnap.value.get(id);
  const collabCount = collabArtistsSnap.value.get(id)?.size ?? 0;

  // Esc closes the panel, unless it's being used to back out of a form field
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (e.target instanceof HTMLElement && e.target.closest("input, select, textarea")) return;
      appStore.unfocusArtist();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!artist) return null;
  const status = artist.exploreStatus;

  return (
    <div className="panel flex min-h-0 flex-col gap-1.5 overflow-y-auto p-4">
      <div className="flex justify-end">
        <button
          type="button"
          className="cursor-pointer rounded-full p-1 hover:bg-zinc-200"
          onClick={() => appStore.unfocusArtist()}
          aria-label="Close"
          title="Close"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="flex flex-col items-center gap-1">
        {artist.thumbnailUrl ? (
          <img
            className="size-64 rounded-lg bg-zinc-200 object-cover"
            src={artist.thumbnailUrl}
            alt=""
            crossOrigin="anonymous"  // same CORS mode as the canvas's image loads, so the cached copy is reused
          />
        ) : (
          <div className="size-64 rounded-lg bg-zinc-200" />
        )}
        <h2 className="text-center text-xl font-bold wrap-break-word">{artist.name}</h2>
        <div>{artist.subscribersStr} subscribers</div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          className={`${button} ${textButton}`}
          onClick={() => appStore.exploreArtist(id)}
          disabled={status !== "unexplored" && status !== "error"}
        >
          {status === "loading" && <Spinner className="size-4 text-zinc-500" />}
          {EXPLORE_LABELS[status]}
        </button>
        <button
          type="button"
          className={`${button} ${iconButton}`}
          onClick={() => appStore.viewArtist(id)}
          aria-label="Center in view"
          title="Center in view"
        >
          <Eye className="size-6" />
        </button>
        <a
          className={`${button} ${textButton}`}
          href={`https://music.youtube.com/channel/${id}`}
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLink className="size-4" />
          Channel
        </a>
      </div>
      <hr />
      <div>{collabCount} collaborator{collabCount !== 1 ? "s" : ""}</div>
    </div>
  )
}
