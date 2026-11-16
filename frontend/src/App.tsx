import { GraphCanvas } from './components/GraphCanvas'
import { ArtistSearchPanel } from './components/ArtistSearchPanel'
import { GraphSettings } from './components/GraphSettings'
import { GraphStatsOverlay } from './components/GraphStatsOverlay'

function App() {
  return (
    // Positioned box that the canvas fills and the overlays float over
    <div className="relative h-dvh">
      <GraphCanvas />
      <GraphStatsOverlay />
      <ArtistSearchPanel />
      <GraphSettings />
    </div>
  )
}

export default App
