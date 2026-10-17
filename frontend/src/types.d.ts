interface Versioned<T> {
  value: T
  version: number = 1
}

type ExploredStatus = "unexplored" | "loading" | "explored" | "error"

interface Artist {
  id: string
  name: string
  status: ExploredStatus
  description?: string
  views?: number
  viewsStr?: string
  subscribers?: number
  monthlyListeners?: number
  thumbnails?: Thumbnail[]
}

interface Thumbnail {
  url: string
  width: number
  height: number
}

interface SongArtist {
  id?: string
  name: string
}

interface Song {
  id: string
  title: string
  artists: SongArtist[]
  duration: string
  durationSeconds: number
  thumbnails?: Thumbnail[]
}

interface GraphData {
  artists: Versioned<Map<string, Artist>>
  songs: Versioned<Map<string, Song>>
  artistSongs: Versioned<Map<string, Set<string>>>
  collabArtists: Versioned<Map<string, Set<string>>>
  collabSongs: Versioned<Map<string, Set<string>>>
}
