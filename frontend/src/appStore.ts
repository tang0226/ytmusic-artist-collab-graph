import { GraphJS } from "@tang0226/graph-js"

function versioned<T>(value: T, version: number = 0): Versioned<T> {
  return { value, version };
}

function bump<T>(versioned: Versioned<T>, newVal?: T): Versioned<T> {
  return { value: newVal ?? versioned.value, version: versioned.version + 1 };
}

const appState: {
  graphData: GraphData
  gjs: GraphJS
  settings: {
    minZoom: number
    maxZoom: number
  }
} = {
  graphData: {
    artists: versioned(new Map<string, Artist>()),
    songs: versioned(new Map<string, Song>()),
    artistSongs: versioned(new Map<string, Set<string>>()),
    collabArtists: versioned(new Map<string, Set<string>>()),
    collabSongs: versioned(new Map<string, Set<string>>()),
  },
  gjs: new GraphJS({
    simulation: {
      springLength: 50,
      springStiffness: 0.005,
      repulsion: 3000,
    },
  }),
  settings: {
    minZoom: 0.05,
    maxZoom: 150,
  }
}

async function fetchArtist(id: string): Promise<Artist> {
  const res = await fetch(`api/artists/${id}`);
  if (!res.ok) { throw new Error('fetchArtist: HTTP error'); }
  return res.json();
}


let listeners: (() => void)[] = [];

export const appStore = {
  subscribe(listener: () => void): () => void {
    listeners = [...listeners, listener];
    return () => {
      listeners = listeners.filter(l => l !== listener);
    };
  },

  getSnapshot()      { return appState.graphData; },
  getSongs()         { return appState.graphData.songs; },
  getArtists()       { return appState.graphData.artists; },
  getArtistSongs()   { return appState.graphData.artistSongs; },
  getCollabArtists() { return appState.graphData.collabArtists; },
  getCollabSongs()   { return appState.graphData.collabSongs; },

  async fetchArtist(id: string) {
    if (appState.graphData.artists.value.has(id)) return;
    const data = await fetchArtist(id);
    appState.graphData.artists.value.set(id, data);
    appState.graphData.artists = bump(appState.graphData.artists);
    emitChange();
  },

  get gjs() { return appState.gjs; },
  get settings() { return appState.settings; },

  attachCanvas(canvas: HTMLCanvasElement) {
    if (canvas === appState.gjs.canvas) return;
    appState.gjs.attach(canvas);
  },
}

function emitChange() {
  for (let listener of listeners) { listener(); }
}
