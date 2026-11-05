import { useEffect, useId, useRef, useState } from "react";
import styles from "./ArtistSearchBar.module.css";
import { ArtistSearchResults } from "../ArtistSearchResults/ArtistSearchResults";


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
    <div className={`${styles.root}`}>
      <div className={`${styles.searchBarContainer}`}>
        <input
          ref={inputRef}
          type="text"
          className={`${styles.searchBar}`}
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
          <svg className={`${styles.spinner}`} width="16px" height="16px" fill="hsl(228, 0%, 42%)" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M12,4a8,8,0,0,1,7.89,6.7A1.53,1.53,0,0,0,21.38,12h0a1.5,1.5,0,0,0,1.48-1.75,11,11,0,0,0-21.72,0A1.5,1.5,0,0,0,2.62,12h0a1.53,1.53,0,0,0,1.49-1.3A8,8,0,0,1,12,4Z">
              <animateTransform attributeName="transform" type="rotate" dur="0.75s" values="0 12 12;360 12 12" repeatCount="indefinite"/>
            </path>
          </svg>
        )}
      </div>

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
