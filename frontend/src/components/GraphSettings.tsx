import { useState, useId } from 'react';
import { CollapsibleSection } from './CollapsibleSection';
import { PhysicsControls } from './PhysicsControls';
import { Settings } from 'lucide-react';
import './GraphSettings.css';

export function GraphSettings() {
  const [open, setOpen] = useState(false);
  const toggleOpen = () => {
    setOpen(o => !o);
  };
  const containerId = useId();
  return (
    <div className="graph-settings">
      <button
        className={"settings-button"}
        onClick={toggleOpen}
        aria-label="Settings"
        aria-expanded={open}
        aria-controls={containerId}
        title="Settings"
      >
        <Settings size={24}/>
      </button>
      <div id={containerId} className="settings-container" hidden={!open}>
        <CollapsibleSection title="Physics">
          <PhysicsControls />
        </CollapsibleSection>
      </div>
    </div>
  )
}