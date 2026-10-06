import unicodedata
# Normalizing artist names to standard keys

# Letters with no canonical decomposition, so NFD/NFKD leave them intact and
# the letters-only filter below would drop them outright.
_LATIN_FOLD = str.maketrans({
  "ø": "o", "œ": "oe", "æ": "ae", "ß": "ss",
  "ł": "l", "đ": "d", "ð": "d", "þ": "th",
  "ħ": "h", "ŧ": "t", "ŋ": "n", "ı": "i",
  "ơ": "o", "ư": "u", "ɔ": "o", "ɛ": "e",
  "ə": "e", "ɨ": "i", "ʉ": "u", "ƒ": "f",
  "ĸ": "k", "ƀ": "b", "ɖ": "d", "ƴ": "y",
})

# Symbols that artists use as letters. Folded before punctuation is dropped,
# otherwise "Ke$ha" collapses to "keha" and matches nothing.
_SYMBOL_FOLD = {"$": "s", "¥": "y", "€": "e", "&": "and", "+": "and"}

# Folded only between two alphanumerics: "P!nk" -> "pink", while
# "Panic! At The Disco" must not become "panici..." and lose the plain spelling.
_INNER_FOLD = {"!": "i", "@": "a"}

# The Latin and IPA blocks end where Greek begins.
_LATIN_BASE_MAX = 0x370

def _fold_latin_marks(s: str):
  # Dropping every combining mark would merge Japanese カ/ガ and Cyrillic и/й,
  # since dakuten and breve are marks too, so only Latin bases get stripped.
  out = []
  base = ""
  for ch in unicodedata.normalize("NFD", s):
    if unicodedata.combining(ch):
      if base and ord(base) < _LATIN_BASE_MAX:
        continue
      out.append(ch)
    else:
      base = ch
      out.append(ch)
  # Recompose so the marks that were kept are single codepoints again.
  return unicodedata.normalize("NFKC", "".join(out))

def normalize(s: str):
  """Fold an artist name into a match key.

  The key only has to be deterministic, to collapse the spellings of one artist
  onto one value, and never to be shared by two different artists. An empty key
  means "no usable name" and must not be treated as a match.
  """
  if not s: return ""

  # Compatibility forms first: full-width "ＡＢＣ", ligatures, superscripts.
  s = unicodedata.normalize("NFKC", s)
  # casefold, not lower: folds ß -> ss, final sigma, Turkish dotted I.
  s = s.casefold()
  s = _fold_latin_marks(s)
  s = s.translate(_LATIN_FOLD)

  out = []
  for i, ch in enumerate(s):
    if ch in _SYMBOL_FOLD:
      out.append(_SYMBOL_FOLD[ch])
    elif ch in _INNER_FOLD:
      prev = s[i - 1] if i else ""
      nxt = s[i + 1] if i + 1 < len(s) else ""
      if prev.isalnum() and nxt.isalnum():
        out.append(_INNER_FOLD[ch])
    elif unicodedata.category(ch)[0] in "LNM":
      # Letters and digits of every script, so non-Latin names stay distinct
      # instead of collapsing to "". Marks are kept because the Latin ones are
      # already gone and Devanagari/Thai vowel signs are load-bearing.
      out.append(ch)
    # Everything else is dropped: punctuation, symbols, separators, format
    # characters, and the U+FFFD left behind by mojibake.

  key = "".join(out)
  if key: return key
  # Names that are pure punctuation ("!!!" vs "???") would otherwise collide
  # on the empty key.
  return "".join(s.split())