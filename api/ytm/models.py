from typing import NotRequired, TypedDict

class SongArtist(TypedDict):
  id: str | None
  name: str

class ArtistRef(TypedDict):
  id: str
  name: str

class ArtistSearchResult(TypedDict):
  name: str
  id: str
  thumbnails: list[Thumbnail]

class Artist(TypedDict):
  id: str
  name: str
  hasPage: bool
  description: str | None
  views: str | None
  subscribers: str | None
  monthlyListeners: str | None
  thumbnails: list[Thumbnail] | None

class ArtistWithCollabs(Artist):
  collabSongs: list[Song]
  collabArtists: list[ArtistRef]

class Song(TypedDict):
  title: str
  artists: list[SongArtist]
  videoId: str | None
  duration: NotRequired[str]
  duration_seconds: NotRequired[int]
  thumbnails: list[Thumbnail] | None

class Thumbnail(TypedDict):
  url: str
  width: int
  height: int
