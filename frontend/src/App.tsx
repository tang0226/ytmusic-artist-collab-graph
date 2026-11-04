import './App.css'
import './index.css'

import { GraphCanvas } from './components/GraphCanvas'
import { ExploreToolbar } from './components/ExploreToolbar'
import { GraphSettings } from './components/GraphSettings'

function App() {
  return (
    <div id="root-container">
      <ExploreToolbar></ExploreToolbar>
      <GraphSettings></GraphSettings>
      <GraphCanvas></GraphCanvas>
    </div>
  )
}

export default App
