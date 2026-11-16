import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { ArtistSearchResults } from "./ArtistSearchResults";


async function fetchArtistSearchResults(name: string, signal: AbortSignal) {
  const uri = `/api/artists/search-all?name=${encodeURIComponent(name)}`;
  const res = await fetch(uri, { signal });
  if (!res.ok) { throw new Error('fetchArtistSearchResults: HTTP error'); }
  return res.json();
}

interface Props {
  onSelect: (artist: ArtistSearchResult) => void
}

export function ArtistSearchBar({ onSelect }: Props) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ArtistSearchResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const cancelPending = () => {
    if (debounceRef.current) { clearTimeout(debounceRef.current); debounceRef.current = null; }
    abortRef.current?.abort();
    abortRef.current = null;
  };

  useEffect(() => cancelPending, []); // cleanup on unmount

  const reset = () => {
    cancelPending();
    setQuery("");
    setResults(null);
    setLoading(false);
    setOpen(false);
    setActiveIndex(-1);
  };

  const select = (artist: ArtistSearchResult) => {
    onSelect(artist);
    reset();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    cancelPending();
    setQuery(e.currentTarget.value);
    setActiveIndex(-1);
    const text = e.currentTarget.value.trim();
    if (text === "") { setResults(null); setLoading(false); return; }

    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        setResults(await fetchArtistSearchResults(text, controller.signal));
        setActiveIndex(-1);
        // Only pop open if the user is still in the input
        setOpen(document.activeElement === inputRef.current);
      } catch (err) {
        if (controller.signal.aborted) return; // superseded by newer input
        console.error(err);
        setResults(null);
      }
      setLoading(false);
    }, 500);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const count = results?.length ?? 0;
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (count === 0) return;
        e.preventDefault(); // stop caret jumping to start/end
        if (!open) { setOpen(true); return; }
        const step = e.key === "ArrowDown" ? 1 : -1;
        // From -1, ArrowUp wraps to the last item
        setActiveIndex(i => i === -1 && step === -1 ? count - 1 : (i + step + count) % count);
        break;
      }
      case "Enter":
        if (open && results && activeIndex >= 0) {
          e.preventDefault();
          select(results[activeIndex]);
        }
        break;
      case "Escape":
        if (open) { setOpen(false); setActiveIndex(-1); }
        else reset();
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  const showList = open && results !== null;

  return (
    <div className="relative mb-2.5">
      <input
        ref={inputRef}
        type="text"
        className="block h-8.5 w-full rounded-lg border border-zinc-300 bg-zinc-100 pr-8 pl-3 text-sm transition focus:border-accent focus:bg-white focus:ring-3 focus:ring-accent/20 focus:outline-hidden"
        placeholder="Add an artist"
        value={query}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => { if (results) setOpen(true); }}
        onBlur={() => { setOpen(false); setActiveIndex(-1); }}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
      />
      {loading && (
        <LoaderCircle className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin text-zinc-500" />
      )}

      {showList && (
        <ArtistSearchResults
          id={listId}
          artists={results}
          activeIndex={activeIndex}
          onHover={setActiveIndex}
          onSelect={select}
        />
      )}
    </div>
  );
}
