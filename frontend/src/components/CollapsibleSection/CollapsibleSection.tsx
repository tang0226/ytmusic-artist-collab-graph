import { useState } from "react";
import type { ReactNode } from "react";
import styles from "./CollapsibleSection.module.css";
import { ChevronDown, ChevronRight } from "lucide-react";

interface CollapsibleSectionProps {
  title?: string,
  children: ReactNode,
}

export function CollapsibleSection({ title, children }: CollapsibleSectionProps) {
  const [open, setOpen] = useState(true);
  const toggleOpen = () => {
    setOpen(o => !o);
  }

  return (
    <div className={styles.root}>
      <button type="button" className={styles.header} aria-expanded={open} onClick={toggleOpen}>
        {title ?
          (
            <span className={styles.title}>{title}</span>
          )
          : null
        }
        {open ? (<ChevronDown />) : (<ChevronRight />)}
      </button>
      {open ? children : null}
    </div>
  )
}