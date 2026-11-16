from typing import cast
import re

from ytmusicapi import YTMusic

from .models import SongArtist, ArtistRef, ArtistSearchResult, Artist, ArtistWithCollabs, Song
from .normalize import normalize
from .known_names import UNSPLITTABLE_RE
from . import ytmusic_patches

ytmusic_patches.apply()
yt = YTMusic()

FEAT_STRING_RE = r"\(?(feat\.?|ft\.?)\s+([^\)]+)\)?"

def fetch_artist_search_results(name: str) -> list[ArtistSearchResult] | None:
  search = yt.search(name, filter="artists")
  results = [r for r in search if r["resultType"] == "artist"]
  return list(map(lambda r: {
    "name": r["artist"],
    "id": r["browseId"],
    "thumbnails": r["thumbnails"],
  }, results))


def fetch_browse_id(name: str) -> str | None:
  search = yt.search(name)
  top_res = list(filter(lambda x: x["category"] == "Top result" and x["resultType"] == "artist", search))
  if top_res:
    a = top_res[0]["artists"][0]
    return a["id"]

  norm_artist_str = normalize(name)
  
  for res in search:
    if res["resultType"] in {"song", "album"}:
      if "artists" not in res:
        continue   # Skip radio albums, which don't have artists
      for a in res["artists"]:
        if normalize(a["name"]) == norm_artist_str:
          if a["id"]: return a["id"]

  search = yt.search(name, filter="artists")
  for a in search:
    if normalize(a["artist"]) == norm_artist_str:
      if a["browseId"]: return a["browseId"]

  return None


def fetch_artist_by_name(name: str) -> Artist | None:
  browse_id = fetch_browse_id(name)
  if browse_id is None: return None
  return fetch_artist(browse_id, name)


def fetch_artist(artist_id: str, fallback_name: str | None = None) -> Artist | None:
  import traceback
  try:
    raw_artist = yt.get_artist(artist_id)
  except (KeyError, IndexError) as e:
    print(e)
    traceback.print_exc()
    if (fallback_name is None): return None
    return {
      "id": artist_id, "name": fallback_name, "hasPage": False,
      "description": None, "views": None, "subscribers": None,
      "monthlyListeners": None, "thumbnails": None
    }
  return cast(Artist, {**raw_artist, "id": artist_id, "hasPage": True})


def fetch_songs(artist: Artist) -> list[Song]:
  songs = artist.get("songs") or {}
  browse_id = songs.get("browseId")
  if browse_id:
    return yt.get_playlist(browse_id, limit=None).get("tracks", [])
  return songs.get("results", [])


def is_collab(song: Song) -> bool:
  if len(song["artists"]) > 1: return True
  if re.search(FEAT_STRING_RE, song["title"]):
    return True
  return False


def add_feat_artists(song: Song) -> Song:
  feat_artists = []
  search = re.search(FEAT_STRING_RE, song["title"])
  if search:
    feat_str = search.group(2)
    names = [m.group(0).strip() for m in UNSPLITTABLE_RE.finditer(feat_str)]
    rest = UNSPLITTABLE_RE.sub(",", feat_str)
    names += [s.strip() for s in re.split(r"[,&]", rest) if s.strip()]
    feat_artists: list[SongArtist] = [{"name": n, "id": None} for n in names]

  names = set([a["name"] for a in song["artists"]])

  song["artists"] += [f for f in feat_artists if f["name"] not in names]
  
  return song


def filter_collab_songs(songs: list[Song]) -> list[Song]:
  return list(filter(lambda s: is_collab(s), songs))


def fetch_collab_songs(artist: Artist) -> list[Song]:
  return filter_collab_songs(fetch_songs(artist))


def extract_collaborators(artist: Artist, songs: list[Song]) -> list[ArtistRef]:
  artist_name, artist_id = artist["name"], artist["id"]

  id_to_name: dict[str, str] = {}
  no_id_names: set[str] = set()
  id_names: set[str] = set()
  for s in songs:
    add_feat_artists(s)

    for a in s["artists"]:
      if a["id"] == artist_id or a["name"] == artist_name: continue

      if a["id"]:
        id_to_name.setdefault(a["id"], a["name"])
        id_names.add(a["name"])
      else:
        no_id_names.add(a["name"])

  for name in no_id_names:
    if name not in id_names and name != artist_name:
      a = fetch_artist_by_name(name)
      if a and a["id"] != artist_id and normalize(a["name"]) == normalize(name):
        id_to_name.setdefault(a["id"], a["name"])

  return [{"id": a_id, "name": name} for a_id, name in id_to_name.items()]


def fetch_collaborators(artist: Artist) -> list[ArtistRef]:
  collab_songs = fetch_collab_songs(artist)
  return extract_collaborators(artist, collab_songs)


def fill_artist_ids(songs: list[Song], artists: list[ArtistRef]) -> None:
  name_to_ids: dict[str, set[str]] = {}
  for a in artists:
    name_to_ids.setdefault(normalize(a["name"]), set()).add(a["id"])

  for s in songs:
    for a in s["artists"]:
      if a["id"] is None:
        ids = name_to_ids.get(normalize(a["name"]), set())
        if len(ids) == 1:
          a["id"] = next(iter(ids))
    

def fetch_artist_with_collabs(artist_id: str, fallback_name: str | None = None) -> ArtistWithCollabs | None:
  artist = fetch_artist(artist_id, fallback_name)
  if artist is None: return None

  songs = fetch_collab_songs(artist)
  collaborators = extract_collaborators(artist, songs)
  fill_artist_ids(songs, collaborators)

  return {**artist, "collabSongs": songs, "collabArtists": collaborators}
