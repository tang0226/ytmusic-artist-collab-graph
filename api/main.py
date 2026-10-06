from ytmusicapi import YTMusic
import re

yt = YTMusic()

def normalize(name: str):
  return re.sub(r'[^a-zA-Z0-9!./$]', '', name).lower()

def get_artist_browse_id_by_name(name: str):
  search = yt.search(name)
  top_res = list(filter(lambda x: x['category'] == 'Top result' and x['resultType'] == 'artist', search))
  if top_res:
    a = top_res[0]['artists'][0]
    return a['id']
  
  for res in search:
    if res['resultType'] in {'song', 'album'}:
      norm_artist_str = normalize(name)
      for a in res['artists']:
        if normalize(a['name']) == norm_artist_str:
          if a['id']: return a['id']

  search = yt.search(name, filter='artists')
  if not norm_artist_str:
    norm_artist_str = normalize(name)
  for a in search:
    if normalize(a['artist']) == norm_artist_str:
      if a['browseId']: return a['browseId']

  return None

def get_artist_by_name(name: str):
  browse_id = get_artist_browse_id_by_name(name)
  if browse_id is None: return None
  try:
    artist = yt.get_artist(browse_id)
  except (KeyError, IndexError):
    return None
  artist['id'] = browse_id
  return artist

def get_artist_by_id(a_id: str):
  if a_id is None: return None
  try:
    artist = yt.get_artist(a_id)
    artist['id'] = a_id
    return artist
  except (KeyError, IndexError):
    return None

def get_artist_songs(artist: dict):
  return yt.get_playlist(artist['songs']['browseId'], limit=None)['tracks']


def is_collab(song: dict):
  if len(song['artists']) > 1: return True
  if 'feat.' in song['title']:
    return True
  return False

def populate_feat_artists(song: dict):
  feat_artists = []
  if 'feat.' in song['title']:
    feat_str = re.search(r'\(?(feat\.?|ft\.?)\s+([^\)]+)\)?', song['title']).group(2)
    feat_artists = [{'name': s.strip(), 'id': None} for s in re.split(r'[,&]', feat_str)]

  names = set()
  for a in song['artists']:
    names.add(a['name'])

  for f in feat_artists:
    if f['name'] not in names:
      song['artists'].append(f)
  
  return song

def filter_collab_songs(songs):
  return list(filter(lambda s: is_collab(s), songs))

def get_artist_collab_songs(artist: dict):
  return filter_collab_songs(get_artist_songs(artist))

def get_collab_artists_from_songs(artist: dict, songs: list[dict]):
  artist_name = artist['name']
  artist_id = artist.get('id')

  if artist_id is None:
    raise ValueError('artist dict needs a valid id; use get_artist_by_name()')

  id_to_name = {}
  no_id_names = set()
  id_names = set()
  for s in songs:
    populate_feat_artists(s)

    for a in s['artists']:
      if a['id'] == artist_id or a['name'] == artist_name: continue

      if a['id']:
        id_to_name.setdefault(a['id'], a['name'])
        id_names.add(a['name'])
      else:
        no_id_names.add(a['name'])

  for name in no_id_names:
    if name not in id_names and name != artist_name:
      a = get_artist_by_name(name)
      if a and a['id'] != artist_id and normalize(a['name']) == normalize(name):
        id_to_name.setdefault(a['id'], a['name'])

  return [{'id': a_id, 'name': name} for a_id, name in id_to_name.items()]

def get_collab_artists(artist: dict):
  collab_songs = get_artist_collab_songs(artist)
  return get_collab_artists_from_songs(artist, collab_songs)

def fill_missing_song_artist_ids(songs: list[dict], artists: list[dict]):
  name_to_id = {}
  for a in artists:
    if a['name'] in name_to_id and a['id'] != name_to_id[a['name']]:
        raise KeyError('Two artists with same name have different ids')
    name_to_id.setdefault(normalize(a['name']), a['id'])

  for s in songs:
    new_a = []
    for a in s['artists']:
      if a['id'] == None:
        norm = normalize(a['name'])
        if norm in name_to_id:
          new_a.append({'name': a['name'], 'id': name_to_id[norm]})
        else:
          new_a.append({'name': a['name'], 'id': None})
      else:
        new_a.append(a)
    s['artists'] = new_a
    

def get_all_artist_data(**kwargs):
  if 'id' in kwargs:
    artist = get_artist_by_id(kwargs['id'])
  elif 'name' in kwargs:
    artist = get_artist_by_name(kwargs['name'])
  else:
    raise ValueError('kwargs expected an artist name or id')

  if artist == None: return None

  artist['collabSongs'] = get_artist_collab_songs(artist)
  artist['collabArtists'] = get_collab_artists_from_songs(artist, artist['collabSongs'])
  fill_missing_song_artist_ids(artist['collabSongs'], artist['collabArtists'])

  return artist
