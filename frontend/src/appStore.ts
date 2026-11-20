import { GraphJS } from "@tang0226/graph-js"
import type { GraphEdge, NodeAccessor, SimOptsInput } from "@tang0226/graph-js";

function versioned<T>(value: T, version: number = 0): Versioned<T> {
  return { value, version };
}

function bump<T>(versioned: Versioned<T>, newVal?: T): Versioned<T> {
  return { value: newVal ?? versioned.value, version: versioned.version + 1 };
}

/**
 * Returns a non-negative log value for a number
 * @param n - number
 * @returns {number} a non-negative log-scaled value
 */
function posLog(n: number) {
  return Math.log(Math.max(n, 1));
}

function ytStringToNumber(str: string) {
  if (str.length < 1) return 0;
  const base = Number(str.slice(0, -1));
  switch (str.slice(-1)) {
    case "K":
      return base * 1000;
    case "M":
      return base * 10 ** 6;
    case "B":
      return base * 10 ** 9;
    default:
      return Number(str);
  }
}

function numberToYtString(n: number): string {
  if (n < 1000) return n.toString();

  const [size, suffix] =
    n >= 10 ** 9 ? [10 ** 9, "B"] :
    n >= 10 ** 6 ? [10 ** 6, "M"] :
    [10 ** 3, "K"];

  const decimals = n < size * 10 ? 2 : n < size * 100 ? 1 : 0;
  const scale = 10 ** decimals;
  const truncated = Math.floor((n * scale) / size);
  return `${truncated / scale}${suffix}`;
}


async function fetchArtist(id: string, fallbackName: string | null = null): Promise<ArtistData | null> {
  const uri = `/api/artists/${encodeURIComponent(id)}` + (fallbackName !== null ?
    `?fallback_name=${encodeURIComponent(fallbackName)}` : "");
  const res = await fetch(uri);
  // Return null if artist not found
  // For ids previously fetched with `fetchArtistWithCollabs`, this primarily
  // happens for zero-discography artists that cause errors in `ytmusicapi`.
  if (res.status === 404) return null;
  if (!res.ok) { throw new Error('fetchArtist: HTTP error'); }
  return res.json();
}

async function fetchArtistWithCollabs(id: string): Promise<ArtistWithCollabs> {
  const res = await fetch(`/api/artists/${encodeURIComponent(id)}/with-collabs`);
  if (!res.ok) { throw new Error('fetchArtistWithCollabs: HTTP error'); }
  return res.json();
}


function getUrlFromThumbnails(thumbnails: Thumbnail[]): string {
  let imgUrl = thumbnails[0].url;
  // Modify googleusercontent API parameters
  if (imgUrl.includes("=")) imgUrl = imgUrl.slice(0, imgUrl.indexOf("="));
  return imgUrl + "=s300";  // 300px
}

function resolveArtistData(artistData: ArtistData): Artist {
  const {
    views, subscribers, monthlyListeners, thumbnails, hasPage, ...rest
  } = artistData;
  return {
    ...rest,
    viewsStr: views ?? "0",
    views: Number(views?.replaceAll(/(,|views)/g, "").trim()),
    subscribersStr: subscribers ?? "0",
    subscribers: ytStringToNumber(subscribers ?? "0"),
    monthlyListenersStr: monthlyListeners ?? "0",
    monthlyListeners: ytStringToNumber(monthlyListeners ?? "0"),
    thumbnailUrl: thumbnails ? getUrlFromThumbnails(thumbnails) : undefined,
    exploreStatus: hasPage ? "unexplored" : "unavailable",
  };
}

function songKey(s: SongData): string {
  if (s.videoId) return s.videoId;
  const names = s.artists.map(a => a.name.toLowerCase()).sort().join(",");
  return `${s.title.toLowerCase()}|${names}`;
}

function resolveSongData(songData: SongData) : Song {
  const { duration_seconds, ...rest } = songData;
  return { id: songKey(songData), durationSeconds: duration_seconds, ...rest };
}


// Node sizing. Each mode maps a node to a radius; charge, mass and label size
// follow radius, so bigger nodes also claim more room and get bigger labels.
export type NodeSizeMode = "constant" | "subscribers" | "degree";
export interface NodeSizeParams {
  base: number   // radius at zero (constant mode: the radius)
  scale: number  // radius added per unit of the mode's measure (unused when constant)
}
export interface NodeSizeSettings {
  mode: NodeSizeMode
  params: Record<NodeSizeMode, NodeSizeParams>  // kept per mode, so switching back restores them
}

const NODE_SIZE_FNS: Record<NodeSizeMode, (p: NodeSizeParams) => NodeAccessor<number>> = {
  constant:    ({ base }) => () => base,
  subscribers: ({ base, scale }) => (n) => base + scale * posLog(n.data.artist.subscribers),
  degree:      ({ base, scale }) => (n, g) => base + scale * g.degree(n.id),
};

const CHARGE_PER_RADIUS = 0.14;
const MASS_PER_RADIUS = 0.02;
const LABEL_SCALE_PER_RADIUS = 0.4;

function applyNodeSize() {
  const { mode, params } = appState.settings.nodeSize;
  const radius = NODE_SIZE_FNS[mode](params[mode]);
  appState.gjs.simulation.setOpts({
    nodeConfig: {
      radius,
      charge: (n, g) => radius(n, g) * CHARGE_PER_RADIUS,
      mass: (n, g) => radius(n, g) * MASS_PER_RADIUS,
    },
  });
  appState.gjs.renderer.setDefaultNodeConfig({
    labelScale: (n, g) => radius(n, g) * LABEL_SCALE_PER_RADIUS,
  });
}


// Edge style. The renderer takes a single color string, so color and opacity
// are kept apart here (a color input can't edit alpha) and joined as #rrggbbaa.
export interface EdgeStyleSettings {
  width: number
  color: string    // #rrggbb
  opacity: number  // 0-1
}

function applyEdgeStyle() {
  const { width, color, opacity } = appState.settings.edgeStyle;
  const alpha = Math.round(opacity * 255).toString(16).padStart(2, "0");
  appState.gjs.renderer.setDefaultEdgeConfig({ width, color: color + alpha });
}


const appState: {
  graphData: GraphData
  gjs: GraphJS
  focusedArtist: string | null
  settings: {
    nodeSize: NodeSizeSettings
    edgeStyle: EdgeStyleSettings
  }
  tickTime: number      // mean ms per tick over the last timing window
  renderTime: number    // mean ms per render over the last timing window
  frameTime: number     // mean ms per frame over the last timing window
} = {
  graphData: {
    artists: versioned(new Map<string, Artist>()),
    songs: versioned(new Map<string, Song>()),
    collabArtists: versioned(new Map<string, Set<string>>()),
    collabSongs: versioned(new Map<string, Set<string>>()),
    edgeSongs: versioned(new Map<GraphEdge, Set<string>>()),
  },
  focusedArtist: null,
  gjs: new GraphJS({
    simulation: {
      edgeConfig: {
        length: 50,
        stiffness: 0.002,
      },
      repulsion: 3000,
      maxSpeed: 25,
      gravity: 0.0001,
      cooling: 0.985,
    },
    renderer: {
      background: "#fff",
      labelMargin: 3,
      nodeConfig: {
        outlineColor: (node) => {
          const status = node.data.artist?.exploreStatus;
          return status === "error" ? "#f00" :
          status === "loading" ? "rgb(0, 226, 226)" :
          status === "explored" ? "rgb(226, 226, 0)" :
          "#000";
        },
        outlineWidth: (node) => {
          const status = node.data.artist?.exploreStatus;
          return status === "unexplored" ? 2 : 4;
        },
        label: (node) => {
          return node.data.artist?.name;
        },
      },
    },
  }),
  // Non-GJS or indirect GJS settings
  settings: {
    nodeSize: {
      mode: "subscribers",
      params: {
        constant:    { base: 25, scale: 0 },
        subscribers: { base: 5, scale: 5 },
        degree:      { base: 5, scale: 0.5 },
      },
    },
    edgeStyle: { width: 2, color: "#888888", opacity: 0.27 },
  },
  tickTime: Infinity,
  renderTime: Infinity,
  frameTime: Infinity,
};
applyNodeSize();
applyEdgeStyle();


// Frame timing. Samples are summed every frame but only published (and
// emitted) once per window, so subscribers re-render a few times a second
// instead of every frame, and the averages smooth out timer jitter.
const TIMING_WINDOW_MS = 500;
const timing = {
  tickStart: 0,
  renderStart: 0,
  tickSum: 0,
  renderSum: 0,
  frames: 0,
  windowStart: performance.now(),
};

appState.gjs.addHook("preTick", () => {
  timing.tickStart = performance.now();
});
appState.gjs.addHook("postTick", () => {
  const now = performance.now();
  timing.tickSum += now - timing.tickStart;
  timing.renderStart = now;
});
appState.gjs.addHook("postRender", () => {
  const now = performance.now();
  timing.renderSum += now - timing.renderStart;
  timing.frames++;

  if (now - timing.windowStart < TIMING_WINDOW_MS) return;
  appState.tickTime = timing.tickSum / timing.frames;
  appState.renderTime = timing.renderSum / timing.frames;
  appState.frameTime = (now - timing.windowStart) / timing.frames;
  timing.tickSum = timing.renderSum = timing.frames = 0;
  timing.windowStart = now;
  emitChange();
});



function touchArtist(artist: Artist) {
  appState.gjs.graph.setNodeData(artist.id, { artist });
}



let listeners: (() => void)[] = [];

export const appStore = {
  subscribe(listener: () => void): () => void {
    listeners = [...listeners, listener];
    return () => {
      listeners = listeners.filter(l => l !== listener);
    };
  },

  get artists()       { return appState.graphData.artists.value; },
  get songs()         { return appState.graphData.songs.value; },
  get collabArtists() { return appState.graphData.collabArtists.value; },
  get collabSongs()   { return appState.graphData.collabSongs.value; },
  get edgeSongs()     { return appState.graphData.edgeSongs.value; },
  get gjs()           { return appState.gjs; },
  get simulation()    { return appState.gjs.simulation; },
  get settings()      { return appState.settings; },

  snapshots: {
    // Graph data
    artists()       { return appState.graphData.artists; },
    songs()         { return appState.graphData.songs; },
    collabArtists() { return appState.graphData.collabArtists; },
    collabSongs()   { return appState.graphData.collabSongs; },
    edgeSongs()     { return appState.graphData.edgeSongs; },
    artistCount()   { return appState.graphData.artists.value.size; },
    songCount()     { return appState.graphData.songs.value.size; },
    edgeCount()     { return appState.graphData.edgeSongs.value.size; },

    focusedArtist() { return appState.focusedArtist; },

    // Simulation
    friction()        { return appState.gjs.simulation.opts.friction; },
    gravity()         { return appState.gjs.simulation.opts.gravity; },
    repulsion()       { return appState.gjs.simulation.opts.repulsion; },
    // Edge defaults may be per-edge functions in general; this app only sets numbers
    springStiffness() { return appState.gjs.simulation.defaultEdgeConfig.stiffness as number; },
    springLength()    { return appState.gjs.simulation.defaultEdgeConfig.length as number; },
    minDistSq()       { return appState.gjs.simulation.opts.minDistSq; },
    maxSpeed()        { return appState.gjs.simulation.opts.maxSpeed; },
    dt()              { return appState.gjs.simulation.opts.dt; },
    cooling()         { return appState.gjs.simulation.opts.cooling; },
    nodeSize()        { return appState.settings.nodeSize; },
    edgeStyle()       { return appState.settings.edgeStyle; },

    // Timing
    tickTime()   { return appState.tickTime; },
    renderTime() { return appState.renderTime; },
    frameTime()  { return appState.frameTime; },
  },

  setSimOpts(opts: SimOptsInput) {
    const sim = appState.gjs.simulation;
    sim.setOpts(opts);
    emitChange();
  },

  // `nodeSize` is replaced, not mutated, so its snapshot changes identity
  setNodeSizeMode(mode: NodeSizeMode) {
    const s = appState.settings;
    s.nodeSize = { ...s.nodeSize, mode };
    applyNodeSize();
    emitChange();
  },

  /** Updates the current mode's params */
  setNodeSizeParams(params: Partial<NodeSizeParams>) {
    const s = appState.settings, { mode } = s.nodeSize;
    s.nodeSize = {
      ...s.nodeSize,
      params: { ...s.nodeSize.params, [mode]: { ...s.nodeSize.params[mode], ...params } },
    };
    applyNodeSize();
    emitChange();
  },

  // `edgeStyle` is replaced, not mutated, so its snapshot changes identity
  setEdgeStyle(style: Partial<EdgeStyleSettings>) {
    const s = appState.settings;
    s.edgeStyle = { ...s.edgeStyle, ...style };
    applyEdgeStyle();
    emitChange();
  },

  attachCanvas(canvas: HTMLCanvasElement) {
    if (canvas === this.gjs.canvas) return;
    this.gjs.attach(canvas);
  },


  /**
   * Adds an artist to the graph. Bumps versioned `appState` props that were
   * modified (`artists`, `collabArtists`, and `collabSongs).
   * @param artist - artist object to add
   * @returns {void}
   */
  addArtist(artist: Artist) {
    const {
      artists: { value: artists },
      collabArtists: { value: collabArtists },
      collabSongs: { value: collabSongs },
    } = appState.graphData;

    const id = artist.id;
    if (!id || artists.has(id)) return;

    artists.set(id, artist);
    collabArtists.set(id, new Set<string>());
    collabSongs.set(id, new Set<string>());

    this.gjs.addNode({ id, artist });
    if (artist.thumbnailUrl)
      this.gjs.renderer.setNodeConfig(id, { image: artist.thumbnailUrl });

    const gd = appState.graphData;
    gd.artists = bump(gd.artists);
    gd.collabArtists = bump(gd.collabArtists);
    gd.collabSongs = bump(gd.collabSongs);
  },


  /**
   * Adds a collab song to the graph, if the song hasn't already been added.
   * Creates new edges and/or updates them. Excludes any `collabArtists` that
   * aren't present in the graph. (this should in theory never happen, as the
   * app should only call addSong() on collab songs after all collab artists
   * have been added to the graph).
   * `appState` props bumped on addition:
   * `songs`, `collabArtists`, `collabSongs`
   * @param song - song to add
   * @returns {void}
   */
  addSong(songData: SongData) {
    const {
      artists: { value: artists },
      songs: { value: songs },
      collabArtists: { value: collabArtists },
      collabSongs: { value: collabSongs },
      edgeSongs: { value: edgeSongs },
    } = appState.graphData;
    
    const song = resolveSongData(songData)

    songs.set(song.id, song);

    const gjs = this.gjs;
    
    const ids: string[] = [];
    for (const artist of song.artists) {
      if (artist.id === null || !artists.has(artist.id)) continue;
      ids.push(artist.id);
      collabSongs.get(artist.id)!.add(song.id);
    }
    
    for (let i = 0; i < ids.length - 1; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const id1 = ids[i], id2 = ids[j];

        collabArtists.get(id1)?.add(id2);
        collabArtists.get(id2)?.add(id1);

        const edge = gjs.graph.getEdge(id1, id2);
        if (edge) {
          const songSet = edgeSongs.get(edge)!;
          songSet.add(song.id);
          gjs.graph.setEdgeData(id1, id2, {
            songs: songSet,
          });
        } else {
          const songSet = new Set<string>([song.id])
          gjs.graph.addEdge(id1, id2, { songs: songSet});
          edgeSongs.set(gjs.graph.getEdge(id1, id2), songSet);
        }
      }
    }

    const gd = appState.graphData;
    gd.songs = bump(gd.songs);
    gd.collabArtists = bump(gd.collabArtists);
    gd.collabSongs = bump(gd.collabSongs);
    gd.edgeSongs = bump(gd.edgeSongs);
  },


  /** Adds an artist from search if it's new, then focuses and views it */
  async seedArtist(id: string) {
    if (!this.artists.has(id)) {
      const artist = await fetchArtist(id);
      if (!artist) return;
      this.addArtist(resolveArtistData(artist));
      emitChange();
    }
    this.focusArtist(id);
    this.viewArtist(id);
  },


  async exploreArtist(id: string) {
    const gd = appState.graphData;
    const artistsMap = gd.artists.value

    const artist = artistsMap.get(id);

    // "error" is allowed so failed explores can be retried
    if (!artist || (artist.exploreStatus !== "unexplored" && artist.exploreStatus !== "error")) return;
    artist.exploreStatus = "loading"; touchArtist(artist);

    gd.artists = bump(gd.artists);
    emitChange();

    try {
      const artistWithCollabs = await fetchArtistWithCollabs(id);
      const { collabArtists, collabSongs } = artistWithCollabs;
      
      const songs = collabSongs.map(resolveSongData);

      // Fetch artist data for new artists
      const toAdd = collabArtists.filter(ca => !artistsMap.has(ca.id));
      const results = await Promise.allSettled(
        toAdd.map(ca => fetchArtist(ca.id, ca.name)
      ));

      // Add successfully fetched artists to the graph
      for (const r of results) {
        if (r.status === "fulfilled") {
          if (r.value === null) continue;
          this.addArtist(resolveArtistData(r.value));
        }
      }

      for (const s of songs) {
        this.addSong(s);
      }
      artist.exploreStatus = "explored";
    } catch (e) {
      artist.exploreStatus = "error";
      console.error(e);
    } finally {
      touchArtist(artist);
    }

    // New edges may touch the focused artist, whichever artist was explored
    refreshHighlight();

    gd.artists = bump(gd.artists);
    gd.collabArtists = bump(gd.collabArtists);
    gd.collabSongs = bump(gd.collabSongs);
    emitChange();
  },

  // No-op when already focused, so a double-click's two clicks focus once
  focusArtist(id: string) {
    if (appState.focusedArtist === id || !this.gjs.graph.hasNode(id)) return;
    appState.focusedArtist = id;
    refreshHighlight();
    emitChange();
  },

  unfocusArtist() {
    if (appState.focusedArtist === null) return;
    appState.focusedArtist = null;
    refreshHighlight();
    emitChange();
  },

  /** Moves the view to an artist's node, following it while it moves */
  viewArtist(id: string) {
    this.gjs.focusNode(id, {
      zoom: 0.5,
      zoomOut: 1.5,
      duration: 1500,
      ease: "inOutQuad",
    });
  },
}

/** Highlights the focused artist with its neighbors and edges, or clears the highlight */
function refreshHighlight() {
  const { gjs, focusedArtist: id } = appState;
  if (id === null) {
    gjs.renderer.clearHighlight();
    return;
  }
  gjs.renderer.setHighlight({
    nodes: [id, ...gjs.graph.neighbors(id)],
    edges: gjs.graph.edgesOf(id).map(e => [e.src.id, e.dest.id]),
  });
}

function emitChange() {
  for (let listener of listeners) { listener(); }
}
