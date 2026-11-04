import { useState } from "react";
import type { ReactNode } from "react";
import "./CollapsibleSection.css";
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
    <div className="collapsible-section">
      <button type="button" className="collapsible-section-header" aria-expanded={open} onClick={toggleOpen}>
        {title ?
          (
            <span className="collapsible-section-title">{title}</span>
          )
          : null
        }
        {open ? (<ChevronDown />) : (<ChevronRight />)}
      </button>
      {open ? children : null}
    </div>
  )
}