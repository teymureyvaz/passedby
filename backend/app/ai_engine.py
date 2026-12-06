import asyncio
import json
import logging
import random
import re
from typing import Any, Dict, List, Optional, Tuple

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import AppSetting, User

logger = logging.getLogger("passedby.ai")

# Shared async HTTP client so TLS connections to generativelanguage.googleapis.com stay warm
_HTTP_CLIENT: Optional[httpx.AsyncClient] = None

FALLBACK_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.5-flash",
    "gemini-flash-latest",
]


def _get_http_client() -> httpx.AsyncClient:
    global _HTTP_CLIENT
    if _HTTP_CLIENT is None or _HTTP_CLIENT.is_closed:
        _HTTP_CLIENT = httpx.AsyncClient(timeout=35.0)
    return _HTTP_CLIENT


async def get_runtime_gemini_config(db: AsyncSession) -> Tuple[str, str]:
    """Return (api_key, model_name), checking DB runtime override first, then env."""
    res = await db.execute(
        select(AppSetting).where(
            AppSetting.key.in_(["gemini_api_key", "gemini_model"])
        )
    )
    rows = {r.key: r.value for r in res.scalars().all()}
    api_key = (rows.get("gemini_api_key") or settings.GEMINI_API_KEY or "").strip()
    raw_model = (rows.get("gemini_model") or settings.GEMINI_MODEL or "gemini-3.5-flash-lite").strip()
    # Auto-upgrade retired 2.5 model name if still stored in DB
    if raw_model in ("gemini-2.5-flash", "models/gemini-2.5-flash"):
        raw_model = "gemini-3.5-flash-lite"
    return api_key, raw_model


async def call_gemini_json(
    api_key: str,
    preferred_model: str,
    system_instruction: str,
    prompt: str,
    temperature: float = 0.9,
) -> Dict[str, Any]:
    """Call Google Gemini REST API with thinkingLevel=MINIMAL and automatic model fallback."""
    client = _get_http_client()
    candidates = [preferred_model] + [m for m in FALLBACK_MODELS if m != preferred_model]

    last_err: Exception | None = None
    for model in candidates:
        clean_model = model.replace("models/", "")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{clean_model}:generateContent?key={api_key}"
        body: Dict[str, Any] = {
            "systemInstruction": {"parts": [{"text": system_instruction}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": 6144,
                "responseMimeType": "application/json",
                "thinkingConfig": {"thinkingLevel": "MINIMAL"},
            },
        }

        for attempt in range(2):
            try:
                resp = await client.post(url, json=body)
                if resp.status_code == 404:
                    # Model retired or unavailable on this key -> try next candidate immediately
                    last_err = RuntimeError(f"Model {clean_model} returned 404")
                    break
                if resp.status_code == 400 and "thinkingConfig" in resp.text:
                    # Retry without thinkingConfig for non-Gemini-3 models
                    body["generationConfig"].pop("thinkingConfig", None)
                    resp = await client.post(url, json=body)

                resp.raise_for_status()
                payload = resp.json()
                parts = (
                    payload.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [])
                )
                text_chunks = [p.get("text", "") for p in parts if not p.get("thought")]
                raw_text = "".join(text_chunks).strip()
                if not raw_text and parts:
                    raw_text = parts[-1].get("text", "").strip()
                parsed = json.loads(raw_text)
                if isinstance(parsed, list):
                    if parsed and isinstance(parsed[0], dict) and "turns" in parsed[0]:
                        return parsed[0]
                    return {"turns": parsed}
                return parsed
            except Exception as exc:
                last_err = exc
                if attempt == 0:
                    await asyncio.sleep(0.6)

    raise last_err or RuntimeError("Gemini call failed")


def _humanize_item(raw: str) -> str:
    """Turn catalog labels like 'Before Sunrise (1995)' or 'Lisbon, Portugal' into casual speech."""
    s = re.sub(r"\(\d{4}\)", "", raw)
    s = re.sub(r"[\U0001F1E6-\U0001F1FF]{2}", "", s)
    if "—" in s:
        parts = [p.strip() for p in s.split("—", 1)]
        s = f"{parts[0]} ({parts[1]})" if len(parts) == 2 else parts[0]
    if "," in s and len(s.split(",")) == 2:
        s = s.split(",")[0].strip()
    return s.strip()


def _spotify_summary(user: User) -> str:
    if not user.spotify_playlists:
        return "none"
    parts = []
    for pl in user.spotify_playlists[:3]:
        name = pl.get("name") or "Playlist"
        artists = (pl.get("top_artists") or [])[:6]
        tracks = [_humanize_item(t) for t in (pl.get("tracks") or [])[:6]]
        detail = ", ".join(artists or tracks)
        parts.append(f"'{name}' [{detail}]" if detail else f"'{name}'")
    return "; ".join(parts)


def _user_profile_dict(user: User, shuffle_tastes: bool = False) -> Dict[str, Any]:
    books = [_humanize_item(x) for x in (user.books or [])]
    movies = [_humanize_item(x) for x in (user.movies or [])]
    music = [_humanize_item(x) for x in (user.music or [])]
    cities = [_humanize_item(x) for x in (user.places or [])]
    countries = [_humanize_item(x) for x in (user.countries or [])]
    hobbies = list(user.hobbies or [])
    loves = list(user.loves or [])

    if shuffle_tastes:
        random.shuffle(books)
        random.shuffle(movies)
        random.shuffle(music)
        random.shuffle(cities)
        random.shuffle(countries)
        random.shuffle(hobbies)
        random.shuffle(loves)

    return {
        "name": user.name,
        "age": user.age,
        "gender": user.gender,
        "occupation": user.occupation or "not mentioned yet",
        "city_living": _humanize_item(user.city_living) if user.city_living else "",
        "relationship_goal": user.relationship_goal or "something real",
        "languages": user.languages or ["English"],
        "bio_vibe": user.bio_vibe,
        "personality_traits": user.personality_traits,
        "hobbies": hobbies,
        "books": books,
        "movies": movies,
        "music": music,
        "spotify_playlists": _spotify_summary(user),
        "favorite_cities": cities,
        "favorite_countries": countries,
        "loves": loves,
        "hates_and_dealbreakers": user.hates,
        "texting_style": user.texting_style or "casual urban texting, short messages, natural emojis sometimes",
        "real_voice_samples_written_by_user": user.voice_samples or {},
        "lifestyle_and_meetup": user.lifestyle or {},
        "current_obsession_this_month": user.current_obsession or "",
        "hot_take": user.hot_take,
        "ideal_sunday": user.ideal_sunday,
        "extra_notes": user.extra_notes,
    }


def _clean_bubble(text: str, name_a: str, name_b: str) -> str:
    cleaned = text.strip().strip('"').strip("'")
    for prefix in [f"{name_a}:", f"{name_b}:", "A:", "B:", "Me:"]:
        if cleaned.lower().startswith(prefix.lower()):
            cleaned = cleaned[len(prefix):].strip()
    # Strip essay em-dashes so messages always look like real phone texts
    cleaned = cleaned.replace(" — ", ", ").replace("—", ", ")
    cleaned = " ".join(line.strip() for line in cleaned.splitlines() if line.strip())
    return cleaned


async def compile_persona_data(db: AsyncSession, user: User) -> Dict[str, Any]:
    """Compile a user's deep profile into an AI version of them."""
    api_key, model_name = await get_runtime_gemini_config(db)
    profile_blob = _user_profile_dict(user)

    if api_key:
        sys_inst = (
            "You create authentic first-person AI versions of real people for PassedBy. "
            "Never use LinkedIn buzzwords, never use the word 'Twin' or 'AI'."
        )
        prompt = f"""Analyze everything about {user.name}:
{json.dumps(profile_blob, ensure_ascii=False, indent=2)}

Return JSON with EXACTLY these keys:
- "character_name": Warm minimal 2-4 word title starting with {user.name} (e.g. "{user.name} · Late Night Vinyl"). Never use 'Twin' or 'AI'.
- "tagline": Short casual first-person sentence capturing {user.name}'s real vibe (max 18 words, no em-dashes).
- "voice_style": How {user.name} actually texts (urban shorthand, casing, emoji habits, rhythm).
- "humor_style": How {user.name} jokes, teases, and flirts once warmed up.
- "conversation_hooks": Array of 5 casual personal hooks from their real music, playlists, books, films, cities, or work.
- "dealbreakers": Array of 3 specific turn-offs from their hates.
"""
        try:
            data = await call_gemini_json(api_key, model_name, sys_inst, prompt, temperature=0.8)
            return _build_persona_dict(user, data, ai_generated=True)
        except Exception as exc:
            logger.warning("Gemini persona compilation fallback (%s)", exc)

    return _fallback_persona_dict(user)


def _build_persona_dict(user: User, data: Dict[str, Any], ai_generated: bool) -> Dict[str, Any]:
    character_name = str(data.get("character_name") or user.name)[:155]
    tagline = str(
        data.get("tagline")
        or user.bio_vibe
        or "Usually in my own world with headphones on until someone cool says hi."
    ).replace("—", ",")
    voice_style = str(
        data.get("voice_style")
        or user.texting_style
        or "casual lowercase urban texting, short messages, occasional emojis"
    )
    humor_style = str(
        data.get("humor_style")
        or "playful teasing, dry wit, honest reactions"
    )
    hooks = [str(x) for x in (data.get("conversation_hooks") or [])][:6]
    dealbreakers = [str(x) for x in (data.get("dealbreakers") or user.hates or [])][:4]

    return {
        "character_name": character_name,
        "tagline": tagline,
        "voice_style": voice_style,
        "humor_style": humor_style,
        "conversation_hooks": hooks,
        "dealbreakers": dealbreakers,
        "system_prompt": f"First-person AI version of {user.name}: {voice_style} | {humor_style}",
        "ai_generated": ai_generated,
    }


def _fallback_persona_dict(user: User) -> Dict[str, Any]:
    fav_anchor = _humanize_item(
        (user.music[:1] or user.books[:1] or user.movies[:1] or user.places[:1] or ["good music"])[0]
    )
    love_anchor = (user.loves[:1] or user.hobbies[:1] or ["late walks"])[0]
    hooks = [_humanize_item(x) for x in (user.music[:1] + user.books[:1] + user.movies[:1] + user.places[:1])]
    data = {
        "character_name": f"{user.name} · {user.occupation or 'After Hours'}"[:60],
        "tagline": f"Into {fav_anchor}, {love_anchor}, and seeing who's nearby.",
        "voice_style": user.texting_style or "casual lowercase urban texting, short messages, occasional emojis",
        "humor_style": "playful teasing, honest reactions, subtle flirting once comfortable",
        "conversation_hooks": hooks or [love_anchor],
        "dealbreakers": user.hates[:3],
    }
    return _build_persona_dict(user, data, ai_generated=False)


# ---------------------------------------------------------------------------
# 2-Act 20-Message Realistic Origin Story Generator (Gemini 3.5)
# ---------------------------------------------------------------------------

OPENING_STYLES = [
    "Start with a bare-minimum, slightly sleepy or dry 2-5 word hello (no mention of meters or distance at all).",
    "Open mid-procrastination—admitting you're supposed to be working/studying right now and needed an excuse to check your phone.",
    "Start with a random low-stakes icebreaker question out of nowhere (e.g. coffee vs matcha, night owl vs morning person, or rating today out of 10).",
    "Open with playful skepticism—teasing that you didn't expect anyone normal to actually pop up around here.",
    "Start by casually mentioning the mood of the day / needing caffeine / killing 10 minutes between errands.",
    "Open with a slightly cheeky, curious 4-7 word question guessing what kind of vibe the other person has.",
    "Start mid-walk or mid-commute with headphones on, keeping the first two messages super brief and guarded.",
    "Open lightly complaining about something funny or mundane today (like overcrowded cafés, slow walkers, or brain fog).",
]

TOPIC_SPOTLIGHTS = [
    "Focus Act 1-2 curiosity mostly around movies, late-night habits, and what makes a weekend actually good.",
    "Focus Act 1-2 curiosity mostly around music/playlists, daily work/study life, and funny pet peeves.",
    "Focus Act 1-2 curiosity mostly around travel/dream cities, food cravings, and spontaneous vs planner energy.",
    "Focus Act 1-2 curiosity mostly around books/stories, quiet vs social battery, and unpopular opinions.",
    "Focus Act 1-2 curiosity mostly around hobbies, humor/banter tests, and what kind of people they get along with.",
]

ENDING_STYLES = [
    "End on a playful cliffhanger question so they HAVE to continue the conversation in real life to hear the answer.",
    "End with a light, cheeky bet (like who has better music/coffee taste if they actually meet up).",
    "End by admitting they're way easier to talk to than expected and casually suggesting they say hi for real.",
    "End with one person saying they actually have to get back to what they were doing, teasing the other not to be a stranger.",
    "End by laughing at how guarded they both sounded in the first two messages compared to now.",
    "End with playful curiosity wondering if they just walked past each other without realizing it.",
]

WOMAN_AVATARS = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80",
]

MAN_AVATARS = [
    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80",
]

COMPATIBILITY_TIERS: List[Dict[str, Any]] = [
    {
        "key": "soulmate",
        "label": "Soulmate Match (90–96%)",
        "badge": "90–96% · Match",
        "will_match": True,
        "score_range": (90, 96),
        "description": "Shares your deepest music/film/book soul, relationship goal, humor, and exact pet peeves.",
    },
    {
        "key": "strong",
        "label": "Strong Spark (80–89%)",
        "badge": "80–89% · Match",
        "will_match": True,
        "score_range": (80, 89),
        "description": "Warm natural chemistry—2-3 shared tastes plus fun new favorites to introduce each other to.",
    },
    {
        "key": "borderline",
        "label": "Slow-Burn / Opposites Attract (72–79%)",
        "badge": "72–79% · Match",
        "will_match": True,
        "score_range": (72, 79),
        "description": "Different hobbies & genres at first with playful pushback, but wins each other over on humor & values.",
    },
    {
        "key": "lukewarm_unmatch",
        "label": "Polite Wrong Wavelength (40–55% · Unmatched)",
        "badge": "40–55% · No Match",
        "will_match": False,
        "score_range": (40, 55),
        "description": "Normal person, zero spark—mismatched relationship goals, dry replies, and completely different lifestyles.",
    },
    {
        "key": "dealbreaker_unmatch",
        "label": "Hard Dealbreaker Clash (15–38% · Unmatched)",
        "badge": "15–38% · Clash",
        "will_match": False,
        "score_range": (15, 38),
        "description": "Directly loves everything you hate and dislikes what you adore—hilarious fast shutdown.",
    },
]


def list_compatibility_tiers() -> List[Dict[str, Any]]:
    return COMPATIBILITY_TIERS


def _pick_target_gender(target: User) -> str:
    prefs = [p.lower() for p in (target.interested_in or ["everyone"])]
    if "woman" in prefs and "man" not in prefs:
        return "woman"
    if "man" in prefs and "woman" not in prefs:
        return "man"
    # Default opposite if binary, else random
    if target.gender.lower() == "man":
        return "woman"
    if target.gender.lower() == "woman":
        return "man"
    return random.choice(["woman", "man"])


async def generate_tailored_persona_profile(
    db: AsyncSession,
    target: User,
    tier_key: str,
    used_names: List[str],
) -> Dict[str, Any]:
    """Dynamically generate a realistic test user calibrated to a specific compatibility tier vs `target`."""
    api_key, model_name = await get_runtime_gemini_config(db)
    chosen_gender = _pick_target_gender(target)
    avatars = WOMAN_AVATARS if chosen_gender == "woman" else MAN_AVATARS
    avatar_url = random.choice(avatars)

    tier_instructions = {
        "soulmate": (
            "Create a 90-96% SOULMATE match for the target user: shares their relationship goal, "
            "overlaps naturally on 2-3 specific artists/genres, film directors/vibes, books, or dream cities "
            "(without copying every item identically—make them feel like a real independent person!), "
            "and shares 1-2 of their exact pet peeves/hates."
        ),
        "strong": (
            "Create an 80-89% STRONG SPARK match: compatible relationship goal and great complementary humor, "
            "shares 1-2 subtle tastes or sensibilities, and brings cool new books/music/hobbies of their own."
        ),
        "borderline": (
            "Create a 72-79% SLOW-BURN / BORDERLINE match: noticeably different hobbies, career, and music/movie genres on paper "
            "(maybe even a playful opposite opinion!), NO dealbreaker violations, and aligned deeper relationship values + witty banter so they unexpectedly click."
        ),
        "lukewarm_unmatch": (
            "Create a 40-55% POLITE NON-COMPATIBLE person (NOT a cartoon villain, just genuinely wrong wavelength!): "
            "different relationship goal (e.g. if target wants marriage/long-term, they only want casual/flirty or moving away soon), "
            "completely different music/movie/weekend lifestyle (e.g. loud clubbing or reality TV or zero interest in target's hobbies), "
            "and dry/uninspired texting style so chemistry stays flat and unmatches."
        ),
        "dealbreaker_unmatch": (
            "Create a 15-38% HARD DEALBREAKER CLASH person: make them genuinely LOVE and brag about the exact things "
            "listed in the target user's `hates_and_dealbreakers`, and find the target user's favorite hobbies/tastes boring!"
        ),
    }
    rule = tier_instructions.get(tier_key, tier_instructions["strong"])

    if api_key:
        sys_inst = (
            "You invent realistic, vivid 20-something dating app user profiles for testing PassedBy. "
            "Make names realistic, culturally varied, and never reuse forbidden names."
        )
        prompt = f"""Target user profile we are testing against:
{json.dumps(_user_profile_dict(target), ensure_ascii=False, indent=2)}

Already-used names to AVOID: {', '.join(used_names) or 'none'}
Required gender for new persona: "{chosen_gender}"

COMPATIBILITY TIER GOAL ({tier_key}):
{rule}

Return JSON with EXACTLY these keys:
{{
  "name": "First name only (not in avoid list)",
  "age": 25,
  "occupation": "realistic specific job/study",
  "city_living": "{target.city_living or 'Baku, Azerbaijan'}",
  "relationship_goal": "Long-term / marriage | Something real | Flirty connection | Open to see",
  "languages": ["English"],
  "bio_vibe": "1 casual sentence",
  "books": ["2-3 realistic books"],
  "movies": ["2-3 realistic movies"],
  "music": ["3 realistic songs or artists"],
  "places": ["2-3 cities"],
  "countries": ["2 countries"],
  "personality_traits": ["3 traits"],
  "hobbies": ["3 hobbies"],
  "loves": ["3 specific things they love"],
  "hates": ["3 specific pet peeves"],
  "texting_style": "specific phone texting style matching their personality",
  "hot_take": "1 specific opinion",
  "ideal_sunday": "1 short sentence"
}}"""
        try:
            gen = await call_gemini_json(api_key, model_name, sys_inst, prompt, temperature=0.95)
            return {
                "name": str(gen.get("name") or "Leyla").strip(),
                "age": int(gen.get("age") or target.age),
                "gender": chosen_gender,
                "interested_in": ["everyone"],
                "avatar_url": avatar_url,
                "occupation": str(gen.get("occupation") or ""),
                "city_living": str(gen.get("city_living") or target.city_living or ""),
                "relationship_goal": str(gen.get("relationship_goal") or "Something real"),
                "languages": list(gen.get("languages") or ["English"]),
                "bio_vibe": str(gen.get("bio_vibe") or ""),
                "books": list(gen.get("books") or []),
                "movies": list(gen.get("movies") or []),
                "music": list(gen.get("music") or []),
                "places": list(gen.get("places") or []),
                "countries": list(gen.get("countries") or []),
                "personality_traits": list(gen.get("personality_traits") or []),
                "hobbies": list(gen.get("hobbies") or []),
                "loves": list(gen.get("loves") or []),
                "hates": list(gen.get("hates") or []),
                "texting_style": str(gen.get("texting_style") or ""),
                "hot_take": str(gen.get("hot_take") or ""),
                "ideal_sunday": str(gen.get("ideal_sunday") or ""),
            }
        except Exception as exc:
            logger.warning("Tailored persona generation fallback (%s)", exc)

    # Offline fallback tailored to target
    fallback_names_w = ["Leyla", "Mila", "Deniz", "Aylin", "Eva", "Sofia"]
    fallback_names_m = ["Murad", "Daniel", "Emil", "Lucas", "Omar", "David"]
    pool = [n for n in (fallback_names_w if chosen_gender == "woman" else fallback_names_m) if n not in used_names]
    chosen_name = random.choice(pool or ["mina"])
    is_clash = tier_key in ("lukewarm_unmatch", "dealbreaker_unmatch")
    return {
        "name": chosen_name,
        "age": target.age,
        "gender": chosen_gender,
        "interested_in": ["everyone"],
        "avatar_url": avatar_url,
        "occupation": "Day trader" if is_clash else "Product designer",
        "city_living": target.city_living or "Baku, Azerbaijan",
        "relationship_goal": "Flirty connection" if is_clash else (target.relationship_goal or "Something real"),
        "languages": ["English"],
        "bio_vibe": "Always loud in cafés" if is_clash else "Quiet cafés & good playlists.",
        "books": [] if is_clash else (target.books[:2] or ["Norwegian Wood"]),
        "movies": ["Fast X"] if is_clash else (target.movies[:2] or ["Before Sunrise"]),
        "music": ["Gym Hardstyle"] if is_clash else (target.music[:2] or ["Radiohead"]),
        "places": ["Dubai"] if is_clash else (target.places[:2] or ["Lisbon"]),
        "countries": target.countries[:2],
        "personality_traits": ["Loud"] if is_clash else ["Warm", "Curious"],
        "hobbies": ["Cold plunges"] if is_clash else ["Music", "Walking"],
        "loves": (target.hates[:2] or ["speakerphone calls"]) if is_clash else (target.loves[:2] or ["coffee"]),
        "hates": (target.loves[:2] or ["books"]) if is_clash else (target.hates[:2] or ["rude people"]),
        "texting_style": "dry one-word replies" if tier_key == "lukewarm_unmatch" else "casual lowercase",
        "hot_take": "",
        "ideal_sunday": "",
    }

SCENE_SYSTEM_INSTRUCTION = """You write hyper-realistic, modern first-time phone text conversations between two real people (Speaker A and Speaker B) who crossed paths within 100 meters on PassedBy.
Each character IS the real person themselves, texting in 1st person ("i", "me", "my").

GOLDEN RULES FOR REALISTIC HUMAN TEXTING (READ CAREFULLY):
1. ZERO PRIOR KNOWLEDGE: At Turn 1, the two speakers are COMPLETE STRANGERS. Neither knows ANYTHING about the other's books, music, job, or hobbies until the other person actually says it in the chat!
2. EMOTIONAL PROGRESSION (DO NOT SKIP STEPS):
   - Early turns (1-4) (COLD / GUARDED / LOW-EFFORT): Short (2-10 words), slightly skeptical/cool, normal stranger energy. Zero deep sharing yet!
   - Middle turns (5-9) (CURIOUS / LITTLE BY LITTLE): Ask simple human questions to figure out if the other person is cool. Share ONE small thing at a time. If their vibes clash hard (dealbreakers!), keep it awkward/dry and let the conversation fizzle!
   - Later turns (10+) (WARMING UP -> SMILING & FLIRTING -> COZY ORIGIN STORY): ONLY if their vibes click! Guard comes down gradually. Playful teasing, urban humor, natural follow-up questions, subtle flirting that puts a genuine little smile on both real users' faces when they read it!
3. URBAN, REAL LANGUAGE — NEVER LINKEDIN OR CHATGPT SLOP:
   - IF `real_voice_samples_written_by_user` is non-empty for a speaker, CLONE their exact capitalization, punctuation, abbreviations, slang, and emoji rhythm from those real replies!
   - Write like real 20-somethings texting: mostly lowercase (or natural casual caps), slang/shorthand when natural ("rn", "tbh", "ngl", "wbu", "lol", "haha", "lmaoo", "lowkey", "fr", "wait").
   - Use emojis SOMETIMES like real people do (👀, 😭, 💀, 😌, 😅, ✨, ❤️) — roughly every 2-4 messages, max 1 emoji in a message.
   - NEVER use em-dashes (—) or semicolons (;). Skip trailing periods on short texts.
   - NEVER use cringe AI clichés ("villain origin story", "litmus test", "dangerously good taste", "zero hesitation", "fascinating", "resonates", "kindred spirit", "elite taste").
   - Refer to songs/books/movies/places casually like humans do ("murakami", "crime and punishment", "before sunrise", "baku", "paris") — NEVER paste release years, full author names, or kids/novelty songs if normal tastes exist on their profile!
   - NEVER start every chat by mentioning exact meters ("39m away??") and NEVER end every chat with "unblur your photo"! Follow the unique OPENING ANGLE and ENDING ANGLE given in the prompt so every pair's story is one-of-a-kind!
"""


async def generate_act_one(
    db: AsyncSession,
    user_a: User,
    user_b: User,
    distance_meters: float,
    first_speaker: str = "A",
    opening_style: str = "",
    spotlight: str = "",
    compatibility_tier: Optional[str] = None,
) -> Dict[str, Any]:
    """Generate Act 1 (Turns 1..9: Cold -> Curious) + Midpoint Chemistry Verdict in 1 fast Gemini call."""
    api_key, model_name = await get_runtime_gemini_config(db)
    dist = int(max(12, distance_meters))
    second_speaker = "B" if first_speaker == "A" else "A"
    open_dir = opening_style or random.choice(OPENING_STYLES)
    spot_dir = spotlight or random.choice(TOPIC_SPOTLIGHTS)

    tier_scene_note = ""
    if compatibility_tier == "lukewarm_unmatch":
        tier_scene_note = (
            "IMPORTANT CHEMISTRY CALIBRATION (POLITE WRONG WAVELENGTH - UNMATCH): "
            "Show two normal people whose energies, relationship goals, and tastes genuinely DO NOT CLICK. "
            "Replies stay somewhat dry, polite, or mismatched on lifestyle/vibe; by Turn 8-9 the conversation naturally loses momentum and fizzles out. "
            "Set midpoint_score between 40 and 55 and passed = false!"
        )
    elif compatibility_tier == "dealbreaker_unmatch":
        tier_scene_note = (
            "IMPORTANT CHEMISTRY CALIBRATION (DEALBREAKER CLASH - UNMATCH): "
            "Around Turn 5-7, one person casually mentions doing/loving something that is the OTHER person's biggest pet peeve/dealbreaker! "
            "Let them react with realistic urban honesty/dry humor ('ngl you lost me there 💀', 'yeah we are on two totally different planets lol') and wrap up by Turn 9. "
            "Set midpoint_score between 15 and 38 and passed = false!"
        )
    elif compatibility_tier == "borderline":
        tier_scene_note = (
            "IMPORTANT CHEMISTRY CALIBRATION (SLOW-BURN / BORDERLINE 72-79%): "
            "Start with different surface tastes or a playful disagreement in Turns 5-7, then let a surprising spark of humor/values appear around Turn 8-9 so they narrowly pass midpoint (midpoint_score 62-72, passed = true)!"
        )
    elif compatibility_tier == "soulmate":
        tier_scene_note = (
            "IMPORTANT CHEMISTRY CALIBRATION (SOULMATE 90-96%): "
            "Start naturally cool/guarded in Turns 1-4 like real strangers, then let an unmistakable, effortless spark form in Turns 6-9 over something surprisingly specific they both connect on (midpoint_score 82-90, passed = true)!"
        )

    if api_key:
        act1_len = 16
        order_desc = ", ".join(
            f"Turn {i}={first_speaker if i % 2 == 1 else second_speaker}"
            for i in range(1, act1_len + 1)
        )
        prompt = f"""Approximate proximity between {user_a.name} (Speaker A) and {user_b.name} (Speaker B): ~{dist}m.

SPEAKER A ({user_a.name}):
{json.dumps(_user_profile_dict(user_a, shuffle_tastes=True), ensure_ascii=False)}

SPEAKER B ({user_b.name}):
{json.dumps(_user_profile_dict(user_b, shuffle_tastes=True), ensure_ascii=False)}

UNIQUE SCENE SEED FOR THIS SPECIFIC PAIR:
- First person to text: Speaker {first_speaker} ({user_a.name if first_speaker == 'A' else user_b.name})
- Opening style for Turns 1-3: {open_dir}
- Topic spotlight for Turns 7-16: {spot_dir}
{tier_scene_note}

Write ACT 1 of their very first text conversation: EXACTLY {act1_len} alternating messages ({order_desc}).
- Turns 1-6 MUST start slightly cool, short (2-10 words), guarded, casual stranger energy—nobody overshares right away!
- Turns 7-16: Slowly get curious following the topic spotlight, ask simple getting-to-know-you questions little by little, and trade their first couple of real details (work/study, mood, music, or daily habits).
- If {user_a.name} and {user_b.name} have major dealbreaker clashes or non-compatible vibes, let Turns 8-16 play out the awkwardness/clash thoroughly and set midpoint_score < 55 and passed = false!
- If compatible, let a first genuine spark appear around Turns 12-16 and set midpoint_score between 66 and 86 and passed = true.

Return JSON with EXACTLY this schema:
{{
  "turns": [
    {{"turn": 1, "speaker": "{first_speaker}", "text": "..."}},
    ... up to turn {act1_len} (EXACTLY {act1_len} items!)
  ],
  "midpoint_score": 76,
  "passed": true,
  "chemistry_summary": "short 1-sentence vibe summary so far",
  "judge_notes": "1-2 sentences explaining why they are warming up or why they clashed"
}}"""
        try:
            data = await call_gemini_json(
                api_key, model_name, SCENE_SYSTEM_INSTRUCTION, prompt, temperature=0.96
            )
            raw_turns = data.get("turns") or []
            if len(raw_turns) >= 10:
                cleaned_turns = []
                for idx, item in enumerate(raw_turns[:act1_len], start=1):
                    spk = first_speaker if idx % 2 == 1 else second_speaker
                    txt = _clean_bubble(str(item.get("text") or ""), user_a.name, user_b.name)
                    if txt:
                        cleaned_turns.append({"turn": idx, "speaker": spk, "text": txt})
                score = max(0, min(94, int(data.get("midpoint_score", 76))))
                if compatibility_tier == "lukewarm_unmatch":
                    score = max(40, min(55, score if score < 58 else random.randint(42, 54)))
                    passed = False
                elif compatibility_tier == "dealbreaker_unmatch":
                    score = max(15, min(38, score if score < 50 else random.randint(20, 36)))
                    passed = False
                else:
                    passed = bool(data.get("passed", score >= 58)) and score >= 58
                return {
                    "turns": cleaned_turns,
                    "score": score,
                    "passed": passed,
                    "chemistry_summary": str(data.get("chemistry_summary") or "").replace("—", ","),
                    "judge_notes": str(data.get("judge_notes") or ""),
                }
        except Exception as exc:
            logger.warning("Gemini Act 1 fallback (%s)", exc)

    return _fallback_act_one(user_a, user_b, dist)


async def generate_act_two(
    db: AsyncSession,
    user_a: User,
    user_b: User,
    distance_meters: float,
    prior_history: List[Dict[str, str]],
    first_speaker: str = "A",
    act_two_count: int = 18,
    spotlight: str = "",
) -> List[Dict[str, Any]]:
    """Generate Act 2 (Turns 17..34: Digging Deeper, Banter, Books/Movies/Places & Teasing)."""
    api_key, model_name = await get_runtime_gemini_config(db)
    dist = int(max(12, distance_meters))
    second_speaker = "B" if first_speaker == "A" else "A"
    spot_dir = spotlight or random.choice(TOPIC_SPOTLIGHTS)
    start_turn = len(prior_history) + 1
    end_turn = start_turn + act_two_count - 1

    transcript_so_far = "\n".join(
        f"[Turn {i+1}] {m['speaker_name']}: {m['content']}"
        for i, m in enumerate(prior_history)
    )

    if api_key:
        order_desc = ", ".join(
            f"Turn {t}={first_speaker if t % 2 == 1 else second_speaker}"
            for t in range(start_turn, end_turn + 1)
        )
        prompt = f"""Approximate proximity between {user_a.name} (Speaker A) and {user_b.name} (Speaker B): ~{dist}m.

SPEAKER A ({user_a.name}):
{json.dumps(_user_profile_dict(user_a, shuffle_tastes=True), ensure_ascii=False)}

SPEAKER B ({user_b.name}):
{json.dumps(_user_profile_dict(user_b, shuffle_tastes=True), ensure_ascii=False)}

MESSAGES ALREADY SENT (Turns 1-{start_turn - 1}):
{transcript_so_far}

ACT 2 TOPIC DIRECTION:
- Explore naturally: {spot_dir}

Write ACT 2 continuing seamlessly from Turn {start_turn - 1}: EXACTLY {act_two_count} alternating messages ({order_desc}).
- DO NOT end the conversation yet! This is the middle chapter where the initial guard melts and they genuinely get to know each other.
- Trade fun questions, playful teasing, urban humor ("haha", "wait stop", "lowkey", "ngl", "tbh"), occasional natural emojis, and discover 2-3 specific things about each other (movies, books, music, travel cities, hobbies, or funny pet peeves).
- Keep messages natural phone-text length (5 to 22 words), varied rhythm, never repetitive!

Return JSON with EXACTLY this schema:
{{
  "turns": [
    {{"turn": {start_turn}, "speaker": "{first_speaker if start_turn % 2 == 1 else second_speaker}", "text": "..."}},
    ... up to turn {end_turn} (EXACTLY {act_two_count} items!)
  ]
}}"""
        try:
            data = await call_gemini_json(
                api_key, model_name, SCENE_SYSTEM_INSTRUCTION, prompt, temperature=0.96
            )
            raw_turns = data.get("turns") or []
            if len(raw_turns) >= 10:
                cleaned_turns = []
                for offset, item in enumerate(raw_turns[:act_two_count]):
                    t_num = start_turn + offset
                    spk = first_speaker if t_num % 2 == 1 else second_speaker
                    txt = _clean_bubble(str(item.get("text") or ""), user_a.name, user_b.name)
                    if txt:
                        cleaned_turns.append({"turn": t_num, "speaker": spk, "text": txt})
                return cleaned_turns
        except Exception as exc:
            logger.warning("Gemini Act 2 middle fallback (%s)", exc)

    return _fallback_middle_turns(user_a, user_b, start_turn, first_speaker)


async def generate_act_three(
    db: AsyncSession,
    user_a: User,
    user_b: User,
    distance_meters: float,
    prior_history: List[Dict[str, str]],
    first_speaker: str = "A",
    act_three_count: int = 18,
    spotlight: str = "",
    ending_style: str = "",
    compatibility_tier: Optional[str] = None,
) -> Dict[str, Any]:
    """Generate Act 3 (Turns 35..52+: Cozy Chemistry, Deeper Flirting & Unique Ending) + Final Score."""
    api_key, model_name = await get_runtime_gemini_config(db)
    dist = int(max(12, distance_meters))
    second_speaker = "B" if first_speaker == "A" else "A"
    end_dir = ending_style or random.choice(ENDING_STYLES)
    spot_dir = spotlight or random.choice(TOPIC_SPOTLIGHTS)
    start_turn = len(prior_history) + 1
    end_turn = start_turn + act_three_count - 1

    # Pass recent 24 messages of history so context is crystal clear & snappy
    recent_slice = prior_history[-24:]
    slice_offset = len(prior_history) - len(recent_slice)
    transcript_so_far = "\n".join(
        f"[Turn {slice_offset + i + 1}] {m['speaker_name']}: {m['content']}"
        for i, m in enumerate(recent_slice)
    )

    if api_key:
        order_desc = ", ".join(
            f"Turn {t}={first_speaker if t % 2 == 1 else second_speaker}"
            for t in range(start_turn, end_turn + 1)
        )
        prompt = f"""Approximate proximity between {user_a.name} (Speaker A) and {user_b.name} (Speaker B): ~{dist}m.

SPEAKER A ({user_a.name}):
{json.dumps(_user_profile_dict(user_a, shuffle_tastes=True), ensure_ascii=False)}

SPEAKER B ({user_b.name}):
{json.dumps(_user_profile_dict(user_b, shuffle_tastes=True), ensure_ascii=False)}

RECENT CONVERSATION SO FAR (up to Turn {start_turn - 1}):
{transcript_so_far}

ACT 3 DIRECTION:
- Fresh angle to weave in: {spot_dir}
- Ending style for the final 2-3 messages (Turns {end_turn - 2}-{end_turn}): {end_dir}

Write ACT 3 continuing seamlessly from Turn {start_turn - 1}: EXACTLY {act_three_count} alternating messages ({order_desc}).
- Turns {start_turn}-{end_turn - 3} (COZY & FLIRTY): Now they feel genuinely comfortable and charmed by each other! Talk about weekend/Sunday vibes, funny personal quirks, relationship/dating hot takes, or playful hypotheticals (like coffee walks vs fancy dates), flirting warmly so reading this puts a real smile on both users' faces! Avoid repeating topics already covered above.
- Turns {end_turn - 2}-{end_turn} (MEMORABLE ENDING): Follow the Ending Style above so this story ends uniquely!
- Score their realistic AI match percentage between 75 and 96 (NEVER 100, because only the real humans meeting makes it 100%!).

Return JSON with EXACTLY this schema:
{{
  "turns": [
    {{"turn": {start_turn}, "speaker": "{first_speaker if start_turn % 2 == 1 else second_speaker}", "text": "..."}},
    ... up to turn {end_turn} (EXACTLY {act_three_count} items!)
  ],
  "final_score": 89,
  "passed": true,
  "chemistry_summary": "1 warm specific sentence (max 20 words) capturing their unique spark",
  "judge_notes": "2 concise sentences explaining why they matched"
}}"""
        try:
            data = await call_gemini_json(
                api_key, model_name, SCENE_SYSTEM_INSTRUCTION, prompt, temperature=0.96
            )
            raw_turns = data.get("turns") or []
            if len(raw_turns) >= 10:
                cleaned_turns = []
                for offset, item in enumerate(raw_turns[:act_three_count]):
                    t_num = start_turn + offset
                    spk = first_speaker if t_num % 2 == 1 else second_speaker
                    txt = _clean_bubble(str(item.get("text") or ""), user_a.name, user_b.name)
                    if txt:
                        cleaned_turns.append({"turn": t_num, "speaker": spk, "text": txt})
                raw_score = int(data.get("final_score", random.randint(81, 93)))
                if compatibility_tier == "soulmate":
                    score = max(90, min(96, raw_score if 90 <= raw_score <= 96 else random.randint(91, 96)))
                elif compatibility_tier == "strong":
                    score = max(80, min(89, raw_score if 80 <= raw_score <= 89 else random.randint(81, 88)))
                elif compatibility_tier == "borderline":
                    score = max(72, min(79, raw_score if 72 <= raw_score <= 79 else random.randint(73, 78)))
                else:
                    score = max(74, min(96, raw_score)) if raw_score >= 70 else max(15, raw_score)
                passed = bool(data.get("passed", score >= 70)) and score >= 70
                return {
                    "turns": cleaned_turns,
                    "score": score,
                    "passed": passed,
                    "chemistry_summary": str(data.get("chemistry_summary") or "").replace("—", ","),
                    "judge_notes": str(data.get("judge_notes") or ""),
                }
        except Exception as exc:
            logger.warning("Gemini Act 3 fallback (%s)", exc)

    return _fallback_act_two(user_a, user_b, dist, start_turn=start_turn, first_speaker=first_speaker)


# ---------------------------------------------------------------------------
# Offline Fallback (only used if internet / Gemini key is completely unavailable)
# ---------------------------------------------------------------------------

def _overlap_and_clashes(a: User, b: User) -> Tuple[List[str], List[str]]:
    a_items = a.books + a.movies + a.music + a.places + a.countries + a.hobbies + a.loves
    b_items = b.books + b.movies + b.music + b.places + b.countries + b.hobbies + b.loves
    a_pos = {_humanize_item(x).lower(): _humanize_item(x) for x in a_items if x}
    b_pos = {_humanize_item(x).lower(): _humanize_item(x) for x in b_items if x}
    shared = [a_pos[k] for k in a_pos.keys() & b_pos.keys()]

    clashes = []
    for h in a.hates:
        hl = h.lower()
        for bp in b_items:
            if hl in bp.lower() or bp.lower() in hl:
                clashes.append(_humanize_item(bp))
    for h in b.hates:
        hl = h.lower()
        for ap in a_items:
            if hl in ap.lower() or ap.lower() in hl:
                clashes.append(_humanize_item(ap))
    return shared, clashes


def _fallback_act_one(user_a: User, user_b: User, dist: int) -> Dict[str, Any]:
    _, clashes = _overlap_and_clashes(user_a, user_b)
    b_song = _humanize_item((user_b.music or ["khruangbin"])[0]).lower()
    a_book = _humanize_item((user_a.books or ["murakami"])[0]).lower()
    a_hate = (user_a.hates or ["small talk"])[0].lower()

    if clashes:
        turns = [
            {"turn": 1, "speaker": "A", "text": f"wait hey, {dist}m?? are you somewhere right near here rn 👀"},
            {"turn": 2, "speaker": "B", "text": "yo yeah, grinding on calls at 2x speed rn, wbu"},
            {"turn": 3, "speaker": "A", "text": "uh just trying to enjoy a quiet coffee tbh"},
            {"turn": 4, "speaker": "B", "text": "quiet coffee has zero ROI bro, gotta stay locked in"},
            {"turn": 5, "speaker": "A", "text": f"ngl {a_hate} is literally my biggest ick 💀"},
            {"turn": 6, "speaker": "B", "text": "haha different mindsets i guess"},
            {"turn": 7, "speaker": "A", "text": "yeah definitely two very different planets lol"},
            {"turn": 8, "speaker": "B", "text": "all good, back to the charts"},
            {"turn": 9, "speaker": "A", "text": "good luck with that 😅"},
        ]
        return {
            "turns": turns,
            "score": 32,
            "passed": False,
            "chemistry_summary": f"Clashed early over {', '.join(clashes[:2])}.",
            "judge_notes": f"{user_a.name} and {user_b.name} hit immediate dealbreakers.",
        }

    turns = [
        {"turn": 1, "speaker": "A", "text": f"wait hey, {dist}m is crazy close lol, are you around here rn 👀"},
        {"turn": 2, "speaker": "B", "text": "haha apparently yeah. ngl first time this popped up for me, hey"},
        {"turn": 3, "speaker": "A", "text": "same tbh, wasn't sure if anyone actually used it. what are you up to"},
        {"turn": 4, "speaker": "B", "text": "just zoning out with headphones on trying to look busy lol, wbu?"},
        {"turn": 5, "speaker": "A", "text": "literally same 😭 wait what's playing in the headphones, don't lie"},
        {"turn": 6, "speaker": "B", "text": f"{b_song} lol, needed something chill today. what music do you fw?"},
        {"turn": 7, "speaker": "A", "text": "wait no way, okay you actually have good taste 👀"},
        {"turn": 8, "speaker": "B", "text": "haha relieved you didn't say gym hardstyle. movie person or book person?"},
        {"turn": 9, "speaker": "A", "text": f"both tbh, been reading {a_book} lately when my brain cooperates. you?"},
    ]
    return {
        "turns": turns,
        "score": 78,
        "passed": True,
        "chemistry_summary": "Started cool, then sparked over music and books.",
        "judge_notes": "Natural stranger-to-curious progression.",
    }


def _fallback_middle_turns(
    user_a: User, user_b: User, start_turn: int, first_speaker: str
) -> List[Dict[str, Any]]:
    second_speaker = "B" if first_speaker == "A" else "A"
    b_movie = _humanize_item((user_b.movies or ["before sunrise"])[0]).lower()
    a_movie = _humanize_item((user_a.movies or ["interstellar"])[0]).lower()
    b_place = _humanize_item((user_b.places or ["lisbon"])[0]).lower()
    lines = [
        f"okay wait movie check then, last film you rewatched?",
        f"probably {b_movie} tbh, comfort classic. you?",
        f"no way, mine is {a_movie} but i love {b_movie}",
        f"wait actually?? most people say it's too much talking lol",
        f"the talking is literally the whole point tho 😭",
        f"thank you!! finally someone who gets it",
        f"random question, are you more spontaneous or planner when traveling",
        f"spontaneous 100%, book the flight to {b_place} and figure it out there",
        f"lowkey best way to travel, rigid itineraries stress me out",
        f"same lol wandering random side streets for coffee > tourist traps",
    ]
    out = []
    for idx, txt in enumerate(lines):
        t_num = start_turn + idx
        spk = first_speaker if t_num % 2 == 1 else second_speaker
        out.append({"turn": t_num, "speaker": spk, "text": txt})
    return out


def _fallback_act_two(
    user_a: User,
    user_b: User,
    dist: int,
    start_turn: int = 10,
    first_speaker: str = "A",
) -> Dict[str, Any]:
    second_speaker = "B" if first_speaker == "A" else "A"
    b_movie = _humanize_item((user_b.movies or ["before sunrise"])[0]).lower()
    b_hate = (user_b.hates or ["loud speakerphone calls"])[0].lower()
    a_job = (user_a.occupation or "tech").lower()
    b_place = _humanize_item((user_b.places or user_b.countries or ["lisbon"])[0]).lower()

    raw_lines = [
        f"biggest public pet peeve, go",
        f"{b_hate}, hands down. instant ick every single time 💀",
        "lmaoo thank you!! finally someone normal around here 😌",
        "we're doing suspiciously well so far. what do you do during the day btw?",
        f"mostly {a_job} + drinking way too much coffee lol. wbu?",
        f"pretty much same, plus daydreaming about {b_place}",
        "ngl didn't think a random proximity ping would actually be this easy to talk to",
        "haha right? way better than small talk",
        f"wild that you're literally right around here rn 👀",
        "don't be a stranger then, say hi for real ❤️",
    ]
    turns = []
    for idx, txt in enumerate(raw_lines):
        t_num = start_turn + idx
        spk = first_speaker if t_num % 2 == 1 else second_speaker
        turns.append({"turn": t_num, "speaker": spk, "text": txt})

    return {
        "turns": turns,
        "score": 89,
        "passed": True,
        "chemistry_summary": f"Started guarded, then warmed up fast over {b_movie} and {b_place}.",
        "judge_notes": f"Warm multi-act origin story between {user_a.name} and {user_b.name}.",
    }
