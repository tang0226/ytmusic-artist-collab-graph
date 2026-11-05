from fastapi import FastAPI, APIRouter, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from ytm.models import Artist, ArtistRef, ArtistSearchResult, ArtistWithCollabs, Song
from ytm import service

app = FastAPI()

origins = [
  "http://localhost",
  "http://localhost:5173",
]

app.add_middleware(
  CORSMiddleware,
  allow_origins=origins,
)

artists = APIRouter(prefix="/api/artists", tags=["artists"])

def require_artist(artist_id: str, fallback_name: str | None = None) -> Artist:
  artist = service.fetch_artist(artist_id, fallback_name)
  if artist is None:
    raise HTTPException(404, "Artist not found")
  return artist


@artists.get("/search")
def search_artist(name: str = Query(min_length=1)) -> Artist:
  artist_id = service.fetch_browse_id(name)
  if artist_id is None:
    raise HTTPException(404, "Artist not found")
  return require_artist(artist_id)


@artists.get("/search-all")
def search_all_artists(name: str = Query(min_length=1)) -> list[ArtistSearchResult]:
  return service.fetch_artist_search_results(name) or []


@artists.get("/{artist_id}")
def read_artist(artist_id: str, fallback_name: str | None = None) -> Artist:
  return require_artist(artist_id, fallback_name)


@artists.get("/{artist_id}/songs")
def read_artist_songs(artist_id: str, collab: bool = False) -> list[Song]:
  if collab:
    return service.fetch_collab_songs(require_artist(artist_id))
  return service.fetch_songs(require_artist(artist_id))


@artists.get("/{artist_id}/collaborators")
def read_collaborators(artist_id: str) -> list[ArtistRef]:
  return service.fetch_collaborators(require_artist(artist_id))


@artists.get("/{artist_id}/with-collabs")
def read_artist_with_collabs(artist_id: str) -> ArtistWithCollabs:
  artist = service.fetch_artist_with_collabs(artist_id)
  if artist is None:
    raise HTTPException(404, "Artist not found")
  return artist

app.include_router(artists)
