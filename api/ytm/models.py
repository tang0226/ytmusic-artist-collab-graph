from typing import TypedDict

class ArtistRef(TypedDict):
  id: str
  name: str

class SongArtist(TypedDict):
  id: str | None
  name: str

class Artist(TypedDict):
  id: str
  name: str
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
  duration: str
  duration_seconds: int
  thumbnails: list[Thumbnail] | None

class Thumbnail(TypedDict):
  url: str
  width: int
  height: int
