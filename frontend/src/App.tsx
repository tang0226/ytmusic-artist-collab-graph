import { GraphCanvas } from './components/GraphCanvas'
import { ArtistSearchPanel } from './components/ArtistSearchPanel'
import { GraphSettings } from './components/GraphSettings'
import { GraphStatsOverlay } from './components/GraphStatsOverlay'

import { appStore } from './appStore'
import { useSyncExternalStore } from 'react'
import { ArtistPanel } from './components/ArtistPanel'

function App() {
  const focusedArtist = useSyncExternalStore(appStore.subscribe, appStore.snapshots.focusedArtist);

  return (
    // Positioned box that the canvas fills and the overlays float over
    <div className="relative h-dvh">
      <GraphCanvas />
      <GraphStatsOverlay />
      {/* Capped to the viewport; the artist panel shrinks and scrolls */}
      <div className="absolute top-2.5 left-2.5 flex max-h-[calc(100%-1.25rem)] w-75 flex-col gap-1.5">
        <ArtistSearchPanel />
        {
          focusedArtist ? (
            <ArtistPanel
              artistId={focusedArtist}
            />
          ) : null
        }
      </div>
      <GraphSettings />
    </div>
  )
}

export default App
