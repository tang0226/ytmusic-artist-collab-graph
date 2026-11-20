import { useState, useId } from 'react';
import { CollapsibleSection } from './CollapsibleSection';
import { PhysicsControls } from './PhysicsControls';
import { NodeControls } from './NodeControls';
import { EdgeControls } from './EdgeControls';
import { Settings } from 'lucide-react';

export function GraphSettings() {
  const [open, setOpen] = useState(false);
  const toggleOpen = () => {
    setOpen(o => !o);
  };
  const containerId = useId();
  return (
    // Capped to the viewport (minus top/bottom offsets); the panel shrinks and scrolls
    <div className="absolute top-2.5 right-2.5 flex max-h-[calc(100%-1.25rem)] flex-col items-end gap-2.5">
      <button
        className="group panel cursor-pointer p-1.5 shadow-raised transition hover:bg-zinc-200/87 aria-expanded:bg-zinc-300/87 aria-expanded:shadow-pressed"
        onClick={toggleOpen}
        aria-label="Settings"
        aria-expanded={open}
        aria-controls={containerId}
        title="Settings"
      >
        <Settings className="group-aria-expanded:translate-y-px" />
      </button>
      <div id={containerId} className="panel min-h-0 overflow-y-auto p-2.5 flex flex-col gap-3" hidden={!open}>
        <CollapsibleSection title="Physics">
          <PhysicsControls />
        </CollapsibleSection>
        <CollapsibleSection title="Nodes">
          <NodeControls />
        </CollapsibleSection>
        <CollapsibleSection title="Edges">
          <EdgeControls />
        </CollapsibleSection>
      </div>
    </div>
  )
}
