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
    collabArtists: versioned(new Map<string, Set<string>>()),
    collabSongs: versioned(new Map<string, Set<string>>()),
  },
  gjs: new GraphJS({
    simulation: {
      springLength: 50,
      springStiffness: 0.005,
      repulsion: 3000,
    },
    renderer: {
      background: "rgb(20, 24, 49)",
      nodeConfig: {
        outlineColor: (node) =>
          node.data.artist?.exploreStatus === "error" ? "#f00" :
          node.data.artist?.exploreStatus === "loading" ? "#0bb" :
          node.data.artist?.exploreStatus === "explored" ? "rgb(233, 233, 59)" :
          "#fff",
        outlineWidth: (node) =>
          node.data.artist?.exploreStatus === "error" ? 2 :
          node.data.artist?.exploreStatus === "loading" ? 2 :
          node.data.artist?.exploreStatus === "explored" ? 2 :
          1,
      },
      edgeConfig: {
        color: "#fff",
      },
    },
  }),
  settings: {
    minZoom: 0.05,
    maxZoom: 150,
  }
};


async function fetchArtist(id: string): Promise<ArtistData> {
  const res = await fetch(`api/artists/${id}`);
  if (!res.ok) { throw new Error('fetchArtist: HTTP error'); }
  return res.json();
}

async function fetchArtistWithCollabs(id: string): Promise<ArtistWithCollabs> {
  const res = await fetch(`api/artists/${id}/with-collabs`);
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
  const { thumbnails, ...rest } = artistData;
  return {
    ...rest,
    thumbnailUrl: thumbnails ? getUrlFromThumbnails(thumbnails) : undefined,
    exploreStatus: "unexplored",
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

  getArtistsSnapshot()       { return appState.graphData.artists; },
  getSongsSnapshot()         { return appState.graphData.songs; },
  getCollabArtistsSnapshot() { return appState.graphData.collabArtists; },
  getCollabSongsSnapshot()   { return appState.graphData.collabSongs; },

  get artists()       { return appState.graphData.artists.value; },
  get songs()         { return appState.graphData.songs.value; },
  get collabArtists() { return appState.graphData.collabArtists.value; },
  get collabSongs()   { return appState.graphData.collabSongs.value; },
  get gjs()           { return appState.gjs; },
  get settings()      { return appState.settings; },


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
      songs: { value: songs },
      collabArtists: { value: collabArtists },
      collabSongs: { value: collabSongs },
    } = appState.graphData;
    
    const song = resolveSongData(songData)

    if (songs.has(song.id)) return;
    songs.set(song.id, song);

    const gjs = this.gjs;
    
    const ids: string[] = [];
    for (const artist of song.artists) {
      if (artist.id === null) continue;
      ids.push(artist.id);
      collabSongs.get(artist.id)?.add(song.id);
    }
    for (let i = 0; i < ids.length - 1; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const id1 = ids[i], id2 = ids[j];

        collabArtists.get(id1)?.add(id2);
        collabArtists.get(id2)?.add(id1);

        if (gjs.graph.hasEdge(id1, id2)) {
          gjs.graph.setEdgeData(id1, id2, {
            songCount: gjs.graph.getEdge(id1, id2)?.data.songCount + 1
          });
        } else {
          gjs.graph.addEdge(id1, id2, { songCount: 1 });
        }

      }
    }

    const gd = appState.graphData;
    gd.songs = bump(gd.songs);
    gd.collabArtists = bump(gd.collabArtists);
    gd.collabSongs = bump(gd.collabSongs);
  },


  async seedArtist(id: string) {
    if (this.artists.get(id)) return;
    this.addArtist(resolveArtistData(await fetchArtist(id)));
    emitChange();
  },


  async exploreArtist(id: string) {
    const gd = appState.graphData;
    const artistsMap = gd.artists.value

    const artist = artistsMap.get(id);

    if (!artist || artist.exploreStatus !== "unexplored") return;
    artist.exploreStatus = "loading"; touchArtist(artist);

    gd.artists = bump(gd.artists);
    emitChange();

    try {
      const artistWithCollabs = await fetchArtistWithCollabs(id);
      const { collabArtists, collabSongs } = artistWithCollabs;
      
      const songs = collabSongs.map(resolveSongData);

      for (const a of collabArtists)
        this.collabArtists.get(id)!.add(a.id);

      for (const s of songs)
        this.collabSongs.get(id)!.add(s.id);

      // Fetch artist data for new artists
      const toAdd = collabArtists.filter(ca => ca.id && !artistsMap.has(ca.id));
      const results = await Promise.allSettled(
        toAdd.map(ca => fetchArtist(ca.id)
      ));
      for (const r of results)
        if (r.status === "fulfilled")
          this.addArtist(resolveArtistData(r.value));

      for (const s of songs) {
        this.addSong(s);
      }
      artist.exploreStatus = "explored";
    } catch {
      artist.exploreStatus = "error";
    } finally {
      touchArtist(artist);
    }

    gd.artists = bump(gd.artists);
    gd.collabArtists = bump(gd.collabArtists);
    gd.collabSongs = bump(gd.collabSongs);
    emitChange();
  },
}

function emitChange() {
  for (let listener of listeners) { listener(); }
}
