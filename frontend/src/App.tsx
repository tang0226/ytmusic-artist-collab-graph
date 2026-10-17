import './App.css'
import './index.css'

import { GraphCanvas } from './components/GraphCanvas'
import { ExploreToolbar } from './components/ExploreToolbar'

function App() {
  return (
    <div id="root-container">
      <ExploreToolbar></ExploreToolbar>
      <GraphCanvas></GraphCanvas>
    </div>
  )
}

export default App
