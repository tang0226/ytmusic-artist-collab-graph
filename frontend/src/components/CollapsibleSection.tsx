import { useState } from "react";
import type { ReactNode } from "react";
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
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        className="flex w-full cursor-pointer items-center justify-between gap-2.5"
        aria-expanded={open}
        onClick={toggleOpen}
      >
        {title ? <span className="text-lg">{title}</span> : null}
        <Chevron className="shrink-0" />
      </button>
      {open ? children : null}
    </div>
  )
}
