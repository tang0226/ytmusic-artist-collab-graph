import styles from './App.module.css'

import { GraphCanvas } from './components/GraphCanvas/GraphCanvas'
import { ExploreToolbar } from './components/ExploreToolbar/ExploreToolbar'
import { GraphSettings } from './components/GraphSettings/GraphSettings'

function App() {
  return (
    <div className={styles.root}>
      <ExploreToolbar />
      <GraphSettings />
      <GraphCanvas />
    </div>
  )
}

export default App
