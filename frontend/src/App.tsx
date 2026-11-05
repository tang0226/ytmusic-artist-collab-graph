import styles from './App.module.css'

import { GraphCanvas } from './components/GraphCanvas/GraphCanvas'
import { ArtistSearchPanel } from './components/ArtistSearchPanel/ArtistSearchPanel'
import { GraphSettings } from './components/GraphSettings/GraphSettings'
import { GraphStatsOverlay } from './components/GraphStatsOverlay/GraphStatsOverlay'

function App() {
  return (
    <div className={styles.root}>
      {/* GraphCanvas fills this box (absolutely positioned), so layout lives here */}
      <div className={styles.canvasWrapper}>
        <GraphCanvas />
        <GraphStatsOverlay />
      </div>
      <ArtistSearchPanel />
      <GraphSettings />
    </div>
  )
}

export default App
