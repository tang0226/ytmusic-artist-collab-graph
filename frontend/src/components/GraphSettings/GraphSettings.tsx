import { useState, useId } from 'react';
import { CollapsibleSection } from '../CollapsibleSection/CollapsibleSection';
import { PhysicsControls } from '../PhysicsControls/PhysicsControls';
import { Settings } from 'lucide-react';
import styles from './GraphSettings.module.css';

export function GraphSettings() {
  const [open, setOpen] = useState(false);
  const toggleOpen = () => {
    setOpen(o => !o);
  };
  const containerId = useId();
  return (
    <div className={styles.root}>
      <button
        className={styles.toggle}
        onClick={toggleOpen}
        aria-label="Settings"
        aria-expanded={open}
        aria-controls={containerId}
        title="Settings"
      >
        <Settings size={24}/>
      </button>
      <div id={containerId} className={`${styles.settingsPanel} panel`} hidden={!open}>
        <CollapsibleSection title="Physics">
          <PhysicsControls />
        </CollapsibleSection>
      </div>
    </div>
  )
}