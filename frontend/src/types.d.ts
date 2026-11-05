interface Versioned<T> {
  value: T
  version: number
}

type ExploreStatus = "unexplored" | "loading" | "explored" | "unavailable" | "error"

interface SongArtist {
  id: string | null
  name: string
}

interface ArtistRef {
  id: string
  name: string
}

interface ArtistData {     // what the API sends
  id: string
  name: string
  hasPage: boolean
  description?: string
  views?: string
  subscribers?: string
  monthlyListeners?: string
  thumbnails?: Thumbnail[]
}

interface ArtistSearchResult{
  name: string
  id: string
  thumbnails: Thumbnail[]
}

interface Artist extends Omit<ArtistData, "thumbnails" | "hasPage"> {
  exploreStatus: ExploreStatus
  views: number
  viewsStr: string
  subscribers: number
  subscribersStr: string
  monthlyListeners: number
  monthlyListenersStr: string
  thumbnailUrl?: string
}

interface Thumbnail {
  url: string
  width: number
  height: number
}

interface SongData {        // what the API sends
  videoId: string
  title: string
  artists: SongArtist[]
  duration?: string
  duration_seconds?: number
  thumbnails?: Thumbnail[]
}

interface Song extends Omit<SongData, "duration_seconds"> {
  id: string
  durationSeconds?: number
}

interface ArtistWithCollabs extends ArtistData {
  collabSongs: SongData[],
  collabArtists: ArtistRef[],
}

interface GraphData {
  artists: Versioned<Map<string, Artist>>
  songs: Versioned<Map<string, Song>>
  collabArtists: Versioned<Map<string, Set<string>>>
  collabSongs: Versioned<Map<string, Set<string>>>
  edgeSongs: Versioned<Map<GraphEdge, Set<string>>>
}
