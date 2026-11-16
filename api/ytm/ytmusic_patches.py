"""Runtime patches for ytmusicapi artist-page parsing.

YouTube Music added a headerless "Quick picks" carousel at the top of some
artist pages. Stock ytmusicapi (1.12.3) breaks on it in two ways:
  1. Parser.parse_channel_contents reads every carousel's header title
     strictly -> KeyError('header').
  2. get_artist only looks for the Top songs shelf in results[0] -> songs
     silently empty when Quick picks comes first.
"""
from ytmusicapi.navigation import (
  CAROUSEL, CAROUSEL_TITLE, MRLIR, MUSIC_SHELF, NAVIGATION_BROWSE, NAVIGATION_BROWSE_ID,
  PAGE_TYPE, TITLE, nav,
)
from ytmusicapi.parsers.i18n import Parser
from ytmusicapi.parsers.playlists import parse_playlist_items

_original_parse_channel_contents = Parser.parse_channel_contents


def _is_songs_shelf(section: dict) -> bool:
  # Structural match for the Top songs shelf. Title text is localized and the
  # link's params/browseId prefix are identical to the Videos carousel, so only
  # the renderer + item shape distinguish it. Requires what downstream relies on:
  # list items parse_playlist_items can read, and (if linked) a playlist page
  # that get_playlist can fetch. A missing link is allowed, as in stock get_artist.
  shelf = section.get("musicShelfRenderer")
  if not shelf or not shelf.get("contents"):
    return False
  first = shelf["contents"][0].get(MRLIR, {})
  page_type = nav(shelf, TITLE + NAVIGATION_BROWSE + PAGE_TYPE, True)
  return "playlistItemData" in first and page_type in (None, "MUSIC_PAGE_TYPE_PLAYLIST")


def _parse_songs_shelf(shelf: dict) -> dict:
  # Same logic get_artist runs on results[0]
  songs = {"browseId": None, "results": []}
  if "navigationEndpoint" in nav(shelf, TITLE):
    songs["browseId"] = nav(shelf, TITLE + NAVIGATION_BROWSE_ID)
  songs["results"] = parse_playlist_items(shelf["contents"])
  return songs


def _patched_parse_channel_contents(self, results):
  # Fix 1: drop carousels without a header title before category matching.
  titled = [
    r for r in results
    if "musicCarouselShelfRenderer" not in r
    or nav(r, CAROUSEL + CAROUSEL_TITLE, True) is not None
  ]
  parsed = _original_parse_channel_contents(self, titled)

  # Fix 2: get_artist calls artist.update(parse_channel_contents(results))
  # after its songs check, so returning "songs" here overrides the empty one.
  # Only kick in when the stock results[0] check would have missed the shelf.
  if results and "musicShelfRenderer" not in results[0]:
    shelf = next((r for r in results if _is_songs_shelf(r)), None)
    if shelf is not None:
      parsed["songs"] = _parse_songs_shelf(nav(shelf, MUSIC_SHELF))

  return parsed


def apply() -> None:
  Parser.parse_channel_contents = _patched_parse_channel_contents
