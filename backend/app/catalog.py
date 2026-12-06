import html as html_lib
import json
import logging
import re
import time
import urllib.parse
from typing import Any, Dict, List, Tuple

import httpx

logger = logging.getLogger("passedby.catalog")

# Simple TTL cache: key -> (expires_at, results)
_SEARCH_CACHE: Dict[str, Tuple[float, List[Dict[str, Any]]]] = {}
CACHE_TTL_SECONDS = 600.0

COUNTRIES: List[Dict[str, str]] = [
    {"name": "Azerbaijan", "flag": "🇦🇿", "region": "Caucasus"},
    {"name": "Turkey", "flag": "🇹🇷", "region": "Eurasia"},
    {"name": "Portugal", "flag": "🇵🇹", "region": "Europe"},
    {"name": "Italy", "flag": "🇮🇹", "region": "Europe"},
    {"name": "Japan", "flag": "🇯🇵", "region": "Asia"},
    {"name": "France", "flag": "🇫🇷", "region": "Europe"},
    {"name": "Spain", "flag": "🇪🇸", "region": "Europe"},
    {"name": "United Kingdom", "flag": "🇬🇧", "region": "Europe"},
    {"name": "United States", "flag": "🇺🇸", "region": "North America"},
    {"name": "Germany", "flag": "🇩🇪", "region": "Europe"},
    {"name": "Netherlands", "flag": "🇳🇱", "region": "Europe"},
    {"name": "Switzerland", "flag": "🇨🇭", "region": "Europe"},
    {"name": "Austria", "flag": "🇦🇹", "region": "Europe"},
    {"name": "Greece", "flag": "🇬🇷", "region": "Europe"},
    {"name": "Georgia", "flag": "🇬🇪", "region": "Caucasus"},
    {"name": "South Korea", "flag": "🇰🇷", "region": "Asia"},
    {"name": "Thailand", "flag": "🇹🇭", "region": "Asia"},
    {"name": "Indonesia", "flag": "🇮🇩", "region": "Asia"},
    {"name": "Vietnam", "flag": "🇻🇳", "region": "Asia"},
    {"name": "Singapore", "flag": "🇸🇬", "region": "Asia"},
    {"name": "United Arab Emirates", "flag": "🇦🇪", "region": "Middle East"},
    {"name": "Morocco", "flag": "🇲🇦", "region": "Africa"},
    {"name": "Egypt", "flag": "🇪🇬", "region": "Africa"},
    {"name": "South Africa", "flag": "🇿🇦", "region": "Africa"},
    {"name": "Mexico", "flag": "🇲🇽", "region": "North America"},
    {"name": "Canada", "flag": "🇨🇦", "region": "North America"},
    {"name": "Brazil", "flag": "🇧🇷", "region": "South America"},
    {"name": "Argentina", "flag": "🇦🇷", "region": "South America"},
    {"name": "Colombia", "flag": "🇨🇴", "region": "South America"},
    {"name": "Peru", "flag": "🇵🇪", "region": "South America"},
    {"name": "Iceland", "flag": "🇮🇸", "region": "Europe"},
    {"name": "Norway", "flag": "🇳🇴", "region": "Europe"},
    {"name": "Sweden", "flag": "🇸🇪", "region": "Europe"},
    {"name": "Denmark", "flag": "🇩🇰", "region": "Europe"},
    {"name": "Czechia", "flag": "🇨🇿", "region": "Europe"},
    {"name": "Hungary", "flag": "🇭🇺", "region": "Europe"},
    {"name": "Poland", "flag": "🇵🇱", "region": "Europe"},
    {"name": "Croatia", "flag": "🇭🇷", "region": "Europe"},
    {"name": "Ireland", "flag": "🇮🇪", "region": "Europe"},
    {"name": "Belgium", "flag": "🇧🇪", "region": "Europe"},
    {"name": "Australia", "flag": "🇦🇺", "region": "Oceania"},
    {"name": "New Zealand", "flag": "🇳🇿", "region": "Oceania"},
    {"name": "India", "flag": "🇮🇳", "region": "Asia"},
    {"name": "China", "flag": "🇨🇳", "region": "Asia"},
    {"name": "Taiwan", "flag": "🇹🇼", "region": "Asia"},
]

LANGUAGES: List[str] = [
    "English",
    "Azerbaijani",
    "Turkish",
    "Russian",
    "Spanish",
    "French",
    "German",
    "Italian",
    "Portuguese",
    "Japanese",
    "Korean",
    "Arabic",
    "Mandarin",
    "Dutch",
]

DEFAULT_SUGGESTIONS: Dict[str, List[Dict[str, Any]]] = {
    "music": [
        {"id": "m1", "title": "Texas Sun", "subtitle": "Khruangbin & Leon Bridges", "image_url": "", "value": "Texas Sun — Khruangbin & Leon Bridges"},
        {"id": "m2", "title": "Weird Fishes / Arpeggi", "subtitle": "Radiohead", "image_url": "", "value": "Weird Fishes / Arpeggi — Radiohead"},
        {"id": "m3", "title": "No Ordinary Love", "subtitle": "Sade", "image_url": "", "value": "No Ordinary Love — Sade"},
        {"id": "m4", "title": "Let It Happen", "subtitle": "Tame Impala", "image_url": "", "value": "Let It Happen — Tame Impala"},
        {"id": "m5", "title": "My Funny Valentine", "subtitle": "Chet Baker", "image_url": "", "value": "My Funny Valentine — Chet Baker"},
    ],
    "book": [
        {"id": "b1", "title": "Norwegian Wood", "subtitle": "Haruki Murakami", "image_url": "", "value": "Norwegian Wood — Haruki Murakami"},
        {"id": "b2", "title": "Invisible Cities", "subtitle": "Italo Calvino", "image_url": "", "value": "Invisible Cities — Italo Calvino"},
        {"id": "b3", "title": "The Secret History", "subtitle": "Donna Tartt", "image_url": "", "value": "The Secret History — Donna Tartt"},
        {"id": "b4", "title": "The Unbearable Lightness of Being", "subtitle": "Milan Kundera", "image_url": "", "value": "The Unbearable Lightness of Being — Milan Kundera"},
        {"id": "b5", "title": "Crime and Punishment", "subtitle": "Fyodor Dostoevsky", "image_url": "", "value": "Crime and Punishment — Fyodor Dostoevsky"},
    ],
    "movie": [
        {"id": "v1", "title": "Before Sunrise", "subtitle": "1995 · Ethan Hawke, Julie Delpy", "image_url": "", "value": "Before Sunrise (1995)"},
        {"id": "v2", "title": "Past Lives", "subtitle": "2023 · Greta Lee, Teo Yoo", "image_url": "", "value": "Past Lives (2023)"},
        {"id": "v3", "title": "In the Mood for Love", "subtitle": "2000 · Tony Leung, Maggie Cheung", "image_url": "", "value": "In the Mood for Love (2000)"},
        {"id": "v4", "title": "Interstellar", "subtitle": "2014 · Matthew McConaughey", "image_url": "", "value": "Interstellar (2014)"},
        {"id": "v5", "title": "Eternal Sunshine of the Spotless Mind", "subtitle": "2004 · Jim Carrey, Kate Winslet", "image_url": "", "value": "Eternal Sunshine of the Spotless Mind (2004)"},
    ],
    "city": [
        {"id": "c1", "title": "Baku", "subtitle": "Azerbaijan", "image_url": "", "value": "Baku, Azerbaijan"},
        {"id": "c2", "title": "Istanbul", "subtitle": "Turkey", "image_url": "", "value": "Istanbul, Turkey"},
        {"id": "c3", "title": "Lisbon", "subtitle": "Portugal", "image_url": "", "value": "Lisbon, Portugal"},
        {"id": "c4", "title": "Kyoto", "subtitle": "Japan", "image_url": "", "value": "Kyoto, Japan"},
        {"id": "c5", "title": "Rome", "subtitle": "Italy", "image_url": "", "value": "Rome, Italy"},
    ],
}


async def search_catalog(category: str, query: str) -> List[Dict[str, Any]]:
    cat = category.strip().lower()
    q = query.strip()

    if not q:
        if cat == "country":
            return [
                {
                    "id": c["name"],
                    "title": f"{c['flag']} {c['name']}",
                    "subtitle": c["region"],
                    "image_url": "",
                    "value": f"{c['flag']} {c['name']}",
                }
                for c in COUNTRIES[:8]
            ]
        if cat == "language":
            return [
                {"id": l, "title": l, "subtitle": "Language", "image_url": "", "value": l}
                for l in LANGUAGES[:8]
            ]
        return DEFAULT_SUGGESTIONS.get(cat, [])

    cache_key = f"{cat}:{q.lower()}"
    now = time.time()
    cached = _SEARCH_CACHE.get(cache_key)
    if cached and cached[0] > now:
        return cached[1]

    results: List[Dict[str, Any]] = []
    try:
        if cat == "country":
            ql = q.lower()
            matches = [
                c for c in COUNTRIES
                if ql in c["name"].lower() or ql in c["region"].lower()
            ]
            results = [
                {
                    "id": c["name"],
                    "title": f"{c['flag']} {c['name']}",
                    "subtitle": c["region"],
                    "image_url": "",
                    "value": f"{c['flag']} {c['name']}",
                }
                for c in matches[:10]
            ]
        elif cat == "language":
            ql = q.lower()
            results = [
                {"id": l, "title": l, "subtitle": "Language", "image_url": "", "value": l}
                for l in LANGUAGES
                if ql in l.lower()
            ]
        elif cat == "music":
            results = await _search_itunes_music(q)
        elif cat == "book":
            results = await _search_books(q)
        elif cat == "movie":
            results = await _search_imdb_movies(q)
        elif cat == "city":
            results = await _search_cities(q)
    except Exception as exc:
        logger.warning("Catalog search error (%s, %s): %s", cat, q, exc)

    if not results:
        # Always allow adding custom typed entry smoothly at top of dropdown
        results = [
            {
                "id": f"custom-{q}",
                "title": q,
                "subtitle": f"Add custom {cat}",
                "image_url": "",
                "value": q,
            }
        ]

    _SEARCH_CACHE[cache_key] = (now + CACHE_TTL_SECONDS, results)
    return results


async def _search_itunes_music(q: str) -> List[Dict[str, Any]]:
    encoded = urllib.parse.quote(q)
    url = f"https://itunes.apple.com/search?term={encoded}&entity=song&country=US&limit=8"
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(url)
        data = resp.json()

    seen = set()
    out: List[Dict[str, Any]] = []
    for item in data.get("results", []):
        track = (item.get("trackName") or "").strip()
        artist = (item.get("artistName") or "").strip()
        if not track or not artist:
            continue
        val = f"{track} — {artist}"
        if val.lower() in seen:
            continue
        seen.add(val.lower())
        out.append(
            {
                "id": str(item.get("trackId") or val),
                "title": track,
                "subtitle": artist,
                "image_url": item.get("artworkUrl100") or "",
                "value": val,
            }
        )
    return out


async def _search_books(q: str) -> List[Dict[str, Any]]:
    encoded = urllib.parse.quote(q)
    url = f"https://itunes.apple.com/search?term={encoded}&media=ebook&country=US&limit=8"
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(url)
        data = resp.json()

    seen = set()
    out: List[Dict[str, Any]] = []
    for item in data.get("results", []):
        title = (item.get("trackName") or "").strip()
        author = (item.get("artistName") or "").strip()
        if not title:
            continue
        # Strip noisy summary clones
        if title.lower().startswith(("quicklet on ", "summary of ")):
            continue
        val = f"{title} — {author}" if author else title
        dedup = f"{title.lower()}|{author.lower()}"
        if dedup in seen:
            continue
        seen.add(dedup)
        out.append(
            {
                "id": str(item.get("trackId") or val),
                "title": title,
                "subtitle": author or "Book",
                "image_url": item.get("artworkUrl100") or "",
                "value": val,
            }
        )

    if out:
        return out

    # Fallback to Open Library
    ol_url = f"https://openlibrary.org/search.json?q={encoded}&limit=7&fields=key,title,author_name,cover_i"
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(ol_url)
        ol = resp.json()
    for doc in ol.get("docs", []):
        title = (doc.get("title") or "").strip()
        authors = doc.get("author_name") or []
        author = authors[0] if authors else ""
        if not title:
            continue
        val = f"{title} — {author}" if author else title
        cover_id = doc.get("cover_i")
        img = f"https://covers.openlibrary.org/b/id/{cover_id}-S.jpg" if cover_id else ""
        out.append(
            {
                "id": str(doc.get("key") or val),
                "title": title,
                "subtitle": author or "Book",
                "image_url": img,
                "value": val,
            }
        )
    return out


async def _search_imdb_movies(q: str) -> List[Dict[str, Any]]:
    clean_q = re.sub(r"[^a-zA-Z0-9 ]+", " ", q).strip().lower()
    if not clean_q:
        return []
    first_char = clean_q[0]
    encoded = urllib.parse.quote(clean_q)
    url = f"https://v3.sg.media-imdb.com/suggestion/{first_char}/{encoded}.json"
    async with httpx.AsyncClient(timeout=5.0, headers={"User-Agent": "Mozilla/5.0"}) as client:
        resp = await client.get(url)
        data = resp.json()

    out: List[Dict[str, Any]] = []
    seen = set()
    for item in data.get("d", []):
        qid = item.get("qid") or ""
        # Keep movies, TV series, mini-series; skip raw actors if film entries exist
        if qid and qid not in ("movie", "tvSeries", "tvMiniSeries", "feature", "short"):
            continue
        title = (item.get("l") or "").strip()
        year = item.get("y")
        stars = (item.get("s") or "").strip()
        if not title:
            continue
        val = f"{title} ({year})" if year else title
        if val.lower() in seen:
            continue
        seen.add(val.lower())
        img = (item.get("i") or {}).get("imageUrl") or ""
        subtitle_parts = [str(year)] if year else []
        if stars:
            subtitle_parts.append(stars)
        out.append(
            {
                "id": str(item.get("id") or val),
                "title": title,
                "subtitle": " · ".join(subtitle_parts) or "Film / Series",
                "image_url": img,
                "value": val,
            }
        )
        if len(out) >= 8:
            break
    return out


async def _search_cities(q: str) -> List[Dict[str, Any]]:
    encoded = urllib.parse.quote(q)
    url = f"https://geocoding-api.open-meteo.com/v1/search?name={encoded}&count=8&language=en&format=json"
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(url)
        data = resp.json()

    seen = set()
    out: List[Dict[str, Any]] = []
    for item in data.get("results", []):
        city = (item.get("name") or "").strip()
        country = (item.get("country") or "").strip()
        admin1 = (item.get("admin1") or "").strip()
        if not city:
            continue
        val = f"{city}, {country}" if country else city
        if val.lower() in seen:
            continue
        seen.add(val.lower())
        sub = f"{admin1}, {country}" if admin1 and admin1 != city else country
        out.append(
            {
                "id": str(item.get("id") or val),
                "title": city,
                "subtitle": sub or "City",
                "image_url": "",
                "value": val,
            }
        )
    return out


# ---------------------------------------------------------------------------
# Spotify Public Playlist Importer (No OAuth / Client Secret Needed!)
# ---------------------------------------------------------------------------

async def parse_spotify_playlist(raw_url: str) -> Dict[str, Any]:
    url = raw_url.strip()
    if not url:
        raise ValueError("Please paste a Spotify playlist URL.")

    async with httpx.AsyncClient(
        timeout=10.0,
        follow_redirects=True,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            )
        },
    ) as client:
        # Resolve spotify.link short URLs if needed
        if "spotify.link" in url or "spoti.fi" in url:
            r_short = await client.get(url)
            url = str(r_short.url)

        m_id = re.search(r"playlist/([a-zA-Z0-9]+)", url)
        if not m_id:
            # Also support spotify:playlist:ID URI
            m_uri = re.search(r"spotify:playlist:([a-zA-Z0-9]+)", url)
            if not m_uri:
                raise ValueError("Could not find a valid Spotify playlist ID in that link.")
            playlist_id = m_uri.group(1)
        else:
            playlist_id = m_id.group(1)

        canonical_url = f"https://open.spotify.com/playlist/{playlist_id}"
        embed_url = f"https://open.spotify.com/embed/playlist/{playlist_id}"

        # Fetch oembed (for cover thumbnail & clean title) and embed HTML (for track list) in parallel
        oembed_resp, embed_resp = await _gather_two(
            client.get(f"https://open.spotify.com/oembed?url={canonical_url}"),
            client.get(embed_url),
        )

    playlist_name = "Spotify Playlist"
    cover_url = ""
    if oembed_resp is not None and oembed_resp.status_code == 200:
        oe = oembed_resp.json()
        playlist_name = oe.get("title") or playlist_name
        cover_url = oe.get("thumbnail_url") or ""

    tracks: List[str] = []
    artists_seen: List[str] = []

    if embed_resp is not None and embed_resp.status_code == 200:
        html_text = embed_resp.text
        m_next = re.search(
            r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>',
            html_text,
        )
        if m_next:
            nd = json.loads(m_next.group(1))
            entity = (
                nd.get("props", {})
                .get("pageProps", {})
                .get("state", {})
                .get("data", {})
                .get("entity", {})
            )
            if entity.get("name"):
                playlist_name = entity["name"]
            if not cover_url:
                sources = (
                    entity.get("coverArt", {}).get("sources")
                    or entity.get("visualIdentity", {}).get("image")
                    or []
                )
                if sources and isinstance(sources, list):
                    cover_url = sources[0].get("url") or ""

            for t in entity.get("trackList", [])[:35]:
                t_title = html_lib.unescape((t.get("title") or "").strip()).replace("\xa0", " ")
                t_artist = html_lib.unescape((t.get("subtitle") or "").strip()).replace("\xa0", " ")
                if t_title and t_artist:
                    tracks.append(f"{t_title} — {t_artist}")
                    primary_artist = t_artist.split(",")[0].strip()
                    if primary_artist and primary_artist not in artists_seen:
                        artists_seen.append(primary_artist)
                elif t_title:
                    tracks.append(t_title)

    return {
        "playlist_id": playlist_id,
        "url": canonical_url,
        "name": playlist_name,
        "cover_url": cover_url,
        "track_count": len(tracks),
        "tracks": tracks,
        "top_artists": artists_seen[:10],
    }


async def _gather_two(coro1, coro2):
    import asyncio
    res = await asyncio.gather(coro1, coro2, return_exceptions=True)
    r1 = None if isinstance(res[0], Exception) else res[0]
    r2 = None if isinstance(res[1], Exception) else res[1]
    return r1, r2
