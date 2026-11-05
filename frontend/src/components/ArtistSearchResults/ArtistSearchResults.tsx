import { useEffect, useRef } from "react";
import styles from "./ArtistSearchResults.module.css";

interface Props {
  id: string
  artists: ArtistSearchResult[]
  activeIndex: number
  onHover: (index: number) => void
  onSelect: (artist: ArtistSearchResult) => void
  className?: string
}

export function ArtistSearchResults({ id, artists, activeIndex, onHover, onSelect, className = "" }: Props) {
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
    <ul ref={listRef} id={id} role="listbox" className={`${styles.root} ${className}`}>
      {artists.length === 0 && (
        <li className={`${styles.empty}`}>No artists found</li>
      )}
      {artists.map((a, i) => (
        <li
          key={a.id}
          id={`${id}-${i}`}
          role="option"
          aria-selected={i === activeIndex}
          data-active={i === activeIndex}
          className={`${styles.artistEntry}`}
          onMouseMove={() => handleMouseMove(i)}
          onMouseDown={e => e.preventDefault()}  // keep focus in the input so blur doesn't close the list first
          onClick={() => onSelect(a)}
        >
          <img
            className={`${styles.artistThumbnail}`}
            src={a.thumbnails[0]?.url}
            alt=""
            width={40}
            height={40}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          <span className={`${styles.name}`}>{a.name}</span>
        </li>
      ))}
    </ul>
  )
}
