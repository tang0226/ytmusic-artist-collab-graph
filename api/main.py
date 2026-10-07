from fastapi import FastAPI, APIRouter, HTTPException, Query

from ytm import service

app = FastAPI()
artists = APIRouter(prefix="/artists", tags=["artists"])


def require_artist(artist_id: str) -> dict:
  artist = service.fetch_artist(artist_id)
  if artist is None:
    raise HTTPException(404, "Artist not found")
  return artist


@artists.get("/search")
def search_artist(name: str = Query(min_length=1)):
  artist_id = service.fetch_browse_id(name)
  if artist_id is None:
    raise HTTPException(404, "Artist not found")
  return require_artist(artist_id)


@artists.get("/{artist_id}")
def read_artist(artist_id: str):
  return require_artist(artist_id)


@artists.get("/{artist_id}/songs")
def read_artist_songs(artist_id: str, collab: bool = False):
  if collab:
    return service.fetch_collab_songs(require_artist(artist_id))
  return service.fetch_songs(require_artist(artist_id))


@artists.get("/{artist_id}/collaborators")
def read_collaborators(artist_id: str):
  return service.fetch_collaborators(require_artist(artist_id))


@artists.get("/{artist_id}/with-collabs")
def read_artist_with_collabs(artist_id: str):
  artist = service.fetch_artist_with_collabs(artist_id)
  if artist is None:
    raise HTTPException(404, "Artist not found")
  return artist
