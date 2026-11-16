import { useEffect, useRef } from "react";

interface Props {
  id: string
  artists: ArtistSearchResult[]
  activeIndex: number
  onHover: (index: number) => void
  onSelect: (artist: ArtistSearchResult) => void
}

export function ArtistSearchResults({ id, artists, activeIndex, onHover, onSelect }: Props) {
  const listRef = useRef<HTMLUListElement>(null);
  const hoverChangeRef = useRef(false);

  // Keep the keyboard-highlighted row visible in long lists. Skipped for
  // mouse-driven changes: scrolling a partly visible hovered row into view
  // would slide the next row under the cursor and cascade to the bottom.
  useEffect(() => {
    if (hoverChangeRef.current) { hoverChangeRef.current = false; return; }
    if (activeIndex < 0) return;
    listRef.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  // mousemove (not mouseenter) so rows scrolling under a resting cursor
  // during keyboard navigation don't steal the highlight
  const handleMouseMove = (i: number) => {
    if (i === activeIndex) return;
    hoverChangeRef.current = true;
    onHover(i);
  };

  return (
    <ul ref={listRef} id={id} role="listbox" className="absolute inset-x-0 top-full z-10 mt-1 max-h-80 overflow-y-auto rounded-panel border border-zinc-200 bg-white p-1 shadow-lg">
      {artists.length === 0 && (
        <li className="p-2 text-sm text-zinc-500">No artists found</li>
      )}
      {artists.map((a, i) => (
        <li
          key={a.id}
          id={`${id}-${i}`}
          role="option"
          aria-selected={i === activeIndex}
          data-active={i === activeIndex}
          className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 data-[active=true]:not-active:bg-accent/10 active:bg-accent/18"
          onMouseMove={() => handleMouseMove(i)}
          onMouseDown={e => e.preventDefault()}  // keep focus in the input so blur doesn't close the list first
          onClick={() => onSelect(a)}
        >
          <img
            className="size-10 shrink-0 rounded-full bg-zinc-200 object-cover"
            src={a.thumbnails[0]?.url}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          <span className="min-w-0 truncate text-sm">{a.name}</span>
        </li>
      ))}
    </ul>
  )
}
