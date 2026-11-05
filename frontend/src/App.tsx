import styles from './App.module.css'

import { GraphCanvas } from './components/GraphCanvas/GraphCanvas'
import { ArtistSearchPanel } from './components/ArtistSearchPanel/ArtistSearchPanel'
import { GraphSettings } from './components/GraphSettings/GraphSettings'

function App() {
  return (
    <div className={styles.root}>
      {/* GraphCanvas fills this box (absolutely positioned), so layout lives here */}
      <div className={styles.canvasWrapper}>
        <GraphCanvas />
      </div>
      <ArtistSearchPanel />
      <GraphSettings />
    </div>
  )
}

export default App
