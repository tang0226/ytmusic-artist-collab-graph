from ytmusicapi import YTMusic
import re

from .normalize import normalize

yt = YTMusic()


def fetch_browse_id(name: str) -> str | None:
  search = yt.search(name)
  top_res = list(filter(lambda x: x["category"] == "Top result" and x["resultType"] == "artist", search))
  if top_res:
    a = top_res[0]["artists"][0]
    return a["id"]

  norm_artist_str = normalize(name)
  
  for res in search:
    if res["resultType"] in {"song", "album"}:
      for a in res["artists"]:
        if normalize(a["name"]) == norm_artist_str:
          if a["id"]: return a["id"]

  search = yt.search(name, filter="artists")
  for a in search:
    if normalize(a["artist"]) == norm_artist_str:
      if a["browseId"]: return a["browseId"]

  return None


def fetch_artist_by_name(name: str) -> dict | None:
  browse_id = fetch_browse_id(name)
  if browse_id is None: return None
  try:
    artist = yt.get_artist(browse_id)
  except (KeyError, IndexError):
    return None
  artist["id"] = browse_id
  return artist


def fetch_artist(artist_id: str) -> dict | None:
  try:
    artist = yt.get_artist(artist_id)
    artist["id"] = artist_id
    return artist
  except (KeyError, IndexError):
    return None


def fetch_songs(artist: dict) -> list[dict]:
  songs = artist.get("songs") or {}
  browse_id = songs.get("browseId")
  if browse_id:
    return yt.get_playlist(browse_id, limit=None).get("tracks", [])
  return songs.get("results", [])


def is_collab(song: dict) -> bool:
  if len(song["artists"]) > 1: return True
  if "feat." in song["title"]:
    return True
  return False


def add_feat_artists(song: dict) -> dict:
  feat_artists = []
  if "feat." in song["title"]:
    feat_str = re.search(r"\(?(feat\.?|ft\.?)\s+([^\)]+)\)?", song["title"]).group(2)
    feat_artists = [{"name": s.strip(), "id": None} for s in re.split(r"[,&]", feat_str)]

  names = set()
  for a in song["artists"]:
    names.add(a["name"])

  for f in feat_artists:
    if f["name"] not in names:
      song["artists"].append(f)
  
  return song


def filter_collab_songs(songs) -> list[dict]:
  return list(filter(lambda s: is_collab(s), songs))


def fetch_collab_songs(artist: dict) -> list[dict]:
  return filter_collab_songs(fetch_songs(artist))


def extract_collaborators(artist: dict, songs: list[dict]) -> list[dict]:
  artist_name = artist["name"]
  artist_id = artist.get("id")

  if artist_id is None:
    raise ValueError("artist dict needs a valid id; use fetch_artist_by_name()")

  id_to_name = {}
  no_id_names = set()
  id_names = set()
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


def fetch_collaborators(artist: dict) -> list[dict]:
  collab_songs = fetch_collab_songs(artist)
  return extract_collaborators(artist, collab_songs)


def fill_artist_ids(songs: list[dict], artists: list[dict]) -> None:
  name_to_id = {}
  for a in artists:
    norm = normalize(a["name"])
    if norm in name_to_id and a["id"] != name_to_id[a["name"]]:
      raise KeyError("Two artists with same name have different ids")
    name_to_id.setdefault(norm, a["id"])

  for s in songs:
    new_a = []
    for a in s["artists"]:
      if a["id"] is None:
        norm = normalize(a["name"])
        if norm in name_to_id:
          new_a.append({"name": a["name"], "id": name_to_id[norm]})
        else:
          new_a.append({"name": a["name"], "id": None})
      else:
        new_a.append(a)
    s["artists"] = new_a
    

def fetch_artist_with_collabs(artist_id: str) -> dict | None:
  artist = fetch_artist(artist_id)
  if artist is None: return None

  artist["collabSongs"] = fetch_collab_songs(artist)
  artist["collabArtists"] = extract_collaborators(artist, artist["collabSongs"])
  fill_artist_ids(artist["collabSongs"], artist["collabArtists"])

  return artist

