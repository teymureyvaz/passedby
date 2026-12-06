import logging
import random
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import delete, desc, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.ai_engine import (
    compile_persona_data,
    generate_tailored_persona_profile,
    get_runtime_gemini_config,
    list_compatibility_tiers,
)
from app.catalog import parse_spotify_playlist, search_catalog
from app.config import settings
from app.database import AsyncSessionLocal, Base, engine, get_db
from app.encounter_runner import (
    create_and_push_notification,
    get_proximity_radius_meters,
    pair_already_encountered,
    scan_proximity_for_user,
    start_encounter,
)
from app.geo import haversine_meters, random_point_nearby
from app.models import AppSetting, Encounter, Message, NotificationLog, Persona, User
from app.presets import PRESET_PERSONAS, list_presets
from app.schemas import (
    AdminConfigUpdate,
    EncounterOut,
    ForceEncounterRequest,
    LocationHeartbeat,
    LoginRequest,
    MessageOut,
    NotificationOut,
    PartnerSummary,
    SendMessageRequest,
    SpawnCrowdRequest,
    SpawnNearbyRequest,
    SpotifyParseRequest,
    SpotifyPlaylistItem,
    UserCreate,
    UserOut,
    UserUpdate,
)
from app.ws_manager import ws_manager

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("passedby.api")

DEFAULT_FALLBACK_LAT = 40.3777
DEFAULT_FALLBACK_LNG = 49.8920

DEFAULT_AVATARS = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
]

MIGRATION_STATEMENTS = [
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS occupation VARCHAR(200) DEFAULT ''",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS city_living VARCHAR(200) DEFAULT ''",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS relationship_goal VARCHAR(120) DEFAULT 'Something real'",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS languages JSON DEFAULT '[]'::json",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS countries JSON DEFAULT '[]'::json",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS spotify_playlists JSON DEFAULT '[]'::json",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS personality_traits JSON DEFAULT '[]'::json",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS hobbies JSON DEFAULT '[]'::json",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS texting_style TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS hot_take TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS ideal_sunday TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS extra_notes TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS min_age_pref INTEGER DEFAULT 18",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS max_age_pref INTEGER DEFAULT 45",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS voice_samples JSON DEFAULT '{}'::json",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS lifestyle JSON DEFAULT '{}'::json",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS current_obsession TEXT DEFAULT ''",
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        for stmt in MIGRATION_STATEMENTS:
            await conn.execute(text(stmt))

    async with AsyncSessionLocal() as db:
        defaults = {
            "encounter_mode": settings.DEFAULT_ENCOUNTER_MODE,
            "proximity_radius_meters": str(settings.PROXIMITY_RADIUS_METERS),
            "gemini_model": settings.GEMINI_MODEL,
        }
        for k, v in defaults.items():
            res = await db.execute(select(AppSetting).where(AppSetting.key == k))
            if not res.scalar_one_or_none():
                db.add(AppSetting(key=k, value=v))
        await db.commit()

    yield


app = FastAPI(
    title="PassedBy API",
    description="Proximity AI Persona Dating Engine — We talked before we met each other.",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Serialization Helpers
# ---------------------------------------------------------------------------

def build_partner_summary(other: User, photos_unblurred: bool) -> PartnerSummary:
    return PartnerSummary(
        id=other.id,
        name=other.name,
        age=other.age,
        gender=other.gender,
        avatar_url=other.avatar_url or DEFAULT_AVATARS[0],
        is_photo_blurred=not photos_unblurred,
        occupation=other.occupation or "",
        city_living=other.city_living or "",
        relationship_goal=other.relationship_goal or "",
        bio_vibe=other.bio_vibe or "",
        books=other.books or [],
        movies=other.movies or [],
        music=other.music or [],
        places=other.places or [],
        countries=other.countries or [],
        hobbies=other.hobbies or [],
        loves=other.loves or [],
        spotify_playlists=other.spotify_playlists or [],
        is_simulated=other.is_simulated,
        persona_name=other.persona.character_name if other.persona else other.name,
        persona_tagline=other.persona.tagline if other.persona else "",
    )


def serialize_encounter(
    enc: Encounter,
    user_a: User,
    user_b: User,
    viewer_id: Optional[UUID] = None,
    admin_view: bool = False,
) -> EncounterOut:
    is_viewer_a = viewer_id == user_a.id if viewer_id else True
    my_tapped = enc.user_a_tapped_in if is_viewer_a else enc.user_b_tapped_in
    partner_tapped = enc.user_b_tapped_in if is_viewer_a else enc.user_a_tapped_in
    other = user_b if is_viewer_a else user_a

    visible_messages: List[MessageOut] = []
    if admin_view or enc.status == "matched":
        visible_messages = [MessageOut.model_validate(m) for m in enc.messages]

    return EncounterOut(
        id=enc.id,
        user_a_id=enc.user_a_id,
        user_b_id=enc.user_b_id,
        distance_meters=enc.distance_meters,
        status=enc.status,
        midpoint_score=enc.midpoint_score,
        final_score=enc.final_score,
        chemistry_summary=enc.chemistry_summary or "",
        judge_notes=enc.judge_notes or "" if admin_view else "",
        user_a_tapped_in=enc.user_a_tapped_in,
        user_b_tapped_in=enc.user_b_tapped_in,
        photos_unblurred=enc.photos_unblurred,
        my_tapped_in=my_tapped,
        partner_tapped_in=partner_tapped,
        created_at=enc.created_at,
        matched_at=enc.matched_at,
        unblurred_at=enc.unblurred_at,
        partner=build_partner_summary(other, enc.photos_unblurred) if viewer_id else None,
        user_a=UserOut.model_validate(user_a) if admin_view else None,
        user_b=UserOut.model_validate(user_b) if admin_view else None,
        messages=visible_messages,
    )


async def load_user_with_persona(db: AsyncSession, user_id: UUID) -> User:
    res = await db.execute(
        select(User).options(selectinload(User.persona)).where(User.id == user_id)
    )
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ---------------------------------------------------------------------------
# Health, Live Catalog Autocomplete & Spotify Playlist Import
# ---------------------------------------------------------------------------

@app.get("/health")
async def health(db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    api_key, model_name = await get_runtime_gemini_config(db)
    mode_res = await db.execute(
        select(AppSetting).where(AppSetting.key == "encounter_mode")
    )
    mode_row = mode_res.scalar_one_or_none()
    radius = await get_proximity_radius_meters(db)
    return {
        "status": "ok",
        "service": "passedby-api",
        "gemini_configured": bool(api_key),
        "gemini_model": model_name,
        "encounter_mode": mode_row.value if mode_row else settings.DEFAULT_ENCOUNTER_MODE,
        "proximity_radius_meters": radius,
    }


@app.get("/api/catalog/search")
async def catalog_search_endpoint(
    category: str = Query(..., description="music | book | movie | city | country | language"),
    q: str = Query("", description="Search query"),
) -> List[Dict[str, Any]]:
    return await search_catalog(category, q)


@app.post("/api/spotify/parse-playlist", response_model=SpotifyPlaylistItem)
async def spotify_parse_endpoint(payload: SpotifyParseRequest) -> SpotifyPlaylistItem:
    try:
        parsed = await parse_spotify_playlist(payload.url)
        return SpotifyPlaylistItem(**parsed)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.warning("Spotify parse error: %s", exc)
        raise HTTPException(
            status_code=400,
            detail="Could not read that Spotify playlist. Make sure it's a public playlist link.",
        )


# ---------------------------------------------------------------------------
# Users & Deep Onboarding
# ---------------------------------------------------------------------------

@app.post("/api/users", response_model=UserOut)
async def create_user(payload: UserCreate, db: AsyncSession = Depends(get_db)) -> UserOut:
    clean_email = payload.email.strip().lower() if payload.email else None
    if clean_email:
        existing_res = await db.execute(
            select(User).options(selectinload(User.persona)).where(User.email == clean_email)
        )
        existing = existing_res.scalar_one_or_none()
        if existing:
            return UserOut.model_validate(existing)

    avatar = payload.avatar_url.strip() if payload.avatar_url else random.choice(DEFAULT_AVATARS)

    # Merge top Spotify tracks into music anchors if user didn't pick many songs manually
    merged_music = [x.strip() for x in payload.music if x.strip()]
    for pl in payload.spotify_playlists:
        for tr in (pl.get("tracks") or [])[:6]:
            if tr not in merged_music:
                merged_music.append(tr)

    user = User(
        name=payload.name.strip(),
        email=clean_email,
        age=payload.age,
        gender=payload.gender.strip().lower(),
        interested_in=payload.interested_in or ["everyone"],
        avatar_url=avatar,
        occupation=payload.occupation.strip(),
        city_living=payload.city_living.strip(),
        relationship_goal=payload.relationship_goal.strip() or "Something real",
        languages=[x.strip() for x in payload.languages if x.strip()],
        min_age_pref=payload.min_age_pref,
        max_age_pref=payload.max_age_pref,
        books=[x.strip() for x in payload.books if x.strip()],
        movies=[x.strip() for x in payload.movies if x.strip()],
        music=merged_music,
        places=[x.strip() for x in payload.places if x.strip()],
        countries=[x.strip() for x in payload.countries if x.strip()],
        spotify_playlists=payload.spotify_playlists or [],
        bio_vibe=payload.bio_vibe.strip(),
        personality_traits=[x.strip() for x in payload.personality_traits if x.strip()],
        hobbies=[x.strip() for x in payload.hobbies if x.strip()],
        loves=[x.strip() for x in payload.loves if x.strip()],
        hates=[x.strip() for x in payload.hates if x.strip()],
        texting_style=payload.texting_style.strip(),
        voice_samples=payload.voice_samples or {},
        lifestyle=payload.lifestyle or {},
        current_obsession=payload.current_obsession.strip(),
        hot_take=payload.hot_take.strip(),
        ideal_sunday=payload.ideal_sunday.strip(),
        extra_notes=payload.extra_notes.strip(),
        lat=payload.lat,
        lng=payload.lng,
        last_location_at=datetime.now(timezone.utc) if payload.lat is not None else None,
        is_simulated=payload.is_simulated,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    persona_data = await compile_persona_data(db, user)
    persona = Persona(user_id=user.id, **persona_data)
    db.add(persona)
    await db.commit()

    full_user = await load_user_with_persona(db, user.id)
    await ws_manager.broadcast_admin({"type": "user_created", "data": {"user_id": str(user.id)}})
    return UserOut.model_validate(full_user)


@app.post("/api/users/login", response_model=UserOut)
async def login_user(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> UserOut:
    clean_email = payload.email.strip().lower()
    res = await db.execute(
        select(User).options(selectinload(User.persona)).where(User.email == clean_email)
    )
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with that email")
    return UserOut.model_validate(user)


@app.get("/api/users", response_model=List[UserOut])
async def list_users(
    include_simulated: bool = Query(True),
    db: AsyncSession = Depends(get_db),
) -> List[UserOut]:
    stmt = select(User).options(selectinload(User.persona)).order_by(desc(User.created_at))
    if not include_simulated:
        stmt = stmt.where(User.is_simulated.is_(False))
    res = await db.execute(stmt)
    return [UserOut.model_validate(u) for u in res.scalars().all()]


@app.get("/api/users/{user_id}", response_model=UserOut)
async def get_user(user_id: UUID, db: AsyncSession = Depends(get_db)) -> UserOut:
    user = await load_user_with_persona(db, user_id)
    return UserOut.model_validate(user)


@app.patch("/api/users/{user_id}", response_model=UserOut)
async def update_user(
    user_id: UUID,
    payload: UserUpdate,
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    user = await load_user_with_persona(db, user_id)
    update_fields = payload.model_dump(exclude_unset=True, exclude={"regenerate_persona"})
    for field, val in update_fields.items():
        if val is not None:
            setattr(user, field, val)
    await db.commit()
    await db.refresh(user)

    if payload.regenerate_persona:
        pdata = await compile_persona_data(db, user)
        if user.persona:
            for k, v in pdata.items():
                setattr(user.persona, k, v)
        else:
            db.add(Persona(user_id=user.id, **pdata))
        await db.commit()

    full_user = await load_user_with_persona(db, user_id)
    await ws_manager.broadcast_admin({"type": "user_updated", "data": {"user_id": str(user.id)}})
    return UserOut.model_validate(full_user)


@app.post("/api/users/{user_id}/regenerate-persona", response_model=UserOut)
async def regenerate_user_persona(
    user_id: UUID, db: AsyncSession = Depends(get_db)
) -> UserOut:
    user = await load_user_with_persona(db, user_id)
    pdata = await compile_persona_data(db, user)
    if user.persona:
        for k, v in pdata.items():
            setattr(user.persona, k, v)
    else:
        db.add(Persona(user_id=user.id, **pdata))
    await db.commit()
    full_user = await load_user_with_persona(db, user_id)
    return UserOut.model_validate(full_user)


# ---------------------------------------------------------------------------
# Location Heartbeat & 100m Proximity Trigger
# ---------------------------------------------------------------------------

@app.post("/api/users/{user_id}/location")
async def update_location(
    user_id: UUID,
    payload: LocationHeartbeat,
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    user = await load_user_with_persona(db, user_id)
    user.lat = payload.lat
    user.lng = payload.lng
    user.last_location_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(user)

    await ws_manager.broadcast_admin(
        {
            "type": "location_updated",
            "data": {
                "user_id": str(user.id),
                "name": user.name,
                "lat": user.lat,
                "lng": user.lng,
            },
        }
    )

    started = []
    if payload.auto_scan:
        started = await scan_proximity_for_user(db, user)

    return {
        "status": "ok",
        "lat": user.lat,
        "lng": user.lng,
        "started_encounters": [str(e.id) for e in started],
    }


# ---------------------------------------------------------------------------
# Encounters, Mutual Tap-In Photo Reveal & Real-Time Human Chat
# ---------------------------------------------------------------------------

@app.get("/api/users/{user_id}/encounters", response_model=List[EncounterOut])
async def list_user_encounters(
    user_id: UUID,
    include_unmatched: bool = Query(False),
    db: AsyncSession = Depends(get_db),
) -> List[EncounterOut]:
    allowed_statuses = ["sparking", "warming_up", "matched"]
    if include_unmatched:
        allowed_statuses.append("unmatched")

    stmt = (
        select(Encounter)
        .options(selectinload(Encounter.messages))
        .where(
            or_(Encounter.user_a_id == user_id, Encounter.user_b_id == user_id),
            Encounter.status.in_(allowed_statuses),
        )
        .order_by(desc(Encounter.created_at))
    )
    res = await db.execute(stmt)
    encounters = res.scalars().all()

    out: List[EncounterOut] = []
    for enc in encounters:
        ua = await load_user_with_persona(db, enc.user_a_id)
        ub = await load_user_with_persona(db, enc.user_b_id)
        out.append(serialize_encounter(enc, ua, ub, viewer_id=user_id, admin_view=False))
    return out


@app.get("/api/encounters/{encounter_id}", response_model=EncounterOut)
async def get_encounter(
    encounter_id: UUID,
    viewer_id: Optional[UUID] = Query(None),
    admin: bool = Query(False),
    db: AsyncSession = Depends(get_db),
) -> EncounterOut:
    res = await db.execute(
        select(Encounter)
        .options(selectinload(Encounter.messages))
        .where(Encounter.id == encounter_id)
    )
    enc = res.scalar_one_or_none()
    if not enc:
        raise HTTPException(status_code=404, detail="Encounter not found")

    ua = await load_user_with_persona(db, enc.user_a_id)
    ub = await load_user_with_persona(db, enc.user_b_id)
    return serialize_encounter(enc, ua, ub, viewer_id=viewer_id, admin_view=admin)


@app.post("/api/encounters/{encounter_id}/tap-in", response_model=EncounterOut)
async def tap_in_to_say_hi(
    encounter_id: UUID,
    user_id: UUID = Query(...),
    db: AsyncSession = Depends(get_db),
) -> EncounterOut:
    res = await db.execute(
        select(Encounter)
        .options(selectinload(Encounter.messages))
        .where(Encounter.id == encounter_id)
    )
    enc = res.scalar_one_or_none()
    if not enc:
        raise HTTPException(status_code=404, detail="Encounter not found")
    if enc.status != "matched":
        raise HTTPException(status_code=400, detail="Encounter is not matched yet")

    ua = await load_user_with_persona(db, enc.user_a_id)
    ub = await load_user_with_persona(db, enc.user_b_id)

    if user_id == enc.user_a_id:
        enc.user_a_tapped_in = True
        actor, partner = ua, ub
    elif user_id == enc.user_b_id:
        enc.user_b_tapped_in = True
        actor, partner = ub, ua
    else:
        raise HTTPException(status_code=403, detail="User is not part of this encounter")

    just_unblurred = False
    if enc.user_a_tapped_in and enc.user_b_tapped_in and not enc.photos_unblurred:
        enc.photos_unblurred = True
        enc.unblurred_at = datetime.now(timezone.utc)
        just_unblurred = True

    await db.commit()
    await db.refresh(enc)

    pair_ids = [str(ua.id), str(ub.id)]
    if just_unblurred:
        await create_and_push_notification(
            db,
            ua.id,
            enc.id,
            "photos_unblurred",
            "100% Matched!",
            f"You and {ub.name} made it 100%! Photos are now unblurred—say hi for real.",
        )
        await create_and_push_notification(
            db,
            ub.id,
            enc.id,
            "photos_unblurred",
            "100% Matched!",
            f"You and {ua.name} made it 100%! Photos are now unblurred—say hi for real.",
        )
        await ws_manager.emit_event(
            pair_ids,
            "photos_unblurred",
            {"encounter_id": str(enc.id), "photos_unblurred": True},
        )
    else:
        await create_and_push_notification(
            db,
            partner.id,
            enc.id,
            "partner_tapped_in",
            f"{actor.name} wants to say hi",
            f"Tap in on your AI match with {actor.name} to unblur each other's photos.",
        )
        await ws_manager.emit_event(
            pair_ids,
            "encounter_updated",
            {
                "encounter_id": str(enc.id),
                "user_a_tapped_in": enc.user_a_tapped_in,
                "user_b_tapped_in": enc.user_b_tapped_in,
                "photos_unblurred": enc.photos_unblurred,
            },
        )

    res_fresh = await db.execute(
        select(Encounter)
        .options(selectinload(Encounter.messages))
        .where(Encounter.id == encounter_id)
    )
    enc_fresh = res_fresh.scalar_one()
    return serialize_encounter(enc_fresh, ua, ub, viewer_id=user_id, admin_view=False)


@app.post("/api/encounters/{encounter_id}/messages", response_model=MessageOut)
async def send_human_message(
    encounter_id: UUID,
    payload: SendMessageRequest,
    db: AsyncSession = Depends(get_db),
) -> MessageOut:
    res = await db.execute(select(Encounter).where(Encounter.id == encounter_id))
    enc = res.scalar_one_or_none()
    if not enc:
        raise HTTPException(status_code=404, detail="Encounter not found")
    if enc.status != "matched":
        raise HTTPException(status_code=400, detail="Encounter is not matched yet")
    if payload.sender_user_id not in (enc.user_a_id, enc.user_b_id):
        raise HTTPException(status_code=403, detail="User is not part of this encounter")
    if not enc.photos_unblurred:
        raise HTTPException(
            status_code=400,
            detail="Both humans must tap in to say hi (unblurring photos) before sending real messages.",
        )

    text_val = payload.content.strip()
    if not text_val:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    sender = await load_user_with_persona(db, payload.sender_user_id)
    recipient_id = enc.user_b_id if payload.sender_user_id == enc.user_a_id else enc.user_a_id

    msg = Message(
        encounter_id=enc.id,
        sender_user_id=sender.id,
        sender_type="human",
        turn_number=None,
        content=text_val,
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)

    msg_data = {
        "id": str(msg.id),
        "encounter_id": str(msg.encounter_id),
        "sender_user_id": str(msg.sender_user_id),
        "sender_name": sender.name,
        "sender_type": "human",
        "turn_number": None,
        "content": msg.content,
        "created_at": msg.created_at.isoformat(),
    }
    await ws_manager.emit_event(
        [str(enc.user_a_id), str(enc.user_b_id)], "human_message", msg_data
    )
    await create_and_push_notification(
        db,
        recipient_id,
        enc.id,
        "human_message",
        sender.name,
        text_val,
    )
    return MessageOut.model_validate(msg)


# ---------------------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------------------

@app.get("/api/users/{user_id}/notifications", response_model=List[NotificationOut])
async def list_notifications(
    user_id: UUID,
    limit: int = Query(30, le=100),
    db: AsyncSession = Depends(get_db),
) -> List[NotificationOut]:
    res = await db.execute(
        select(NotificationLog)
        .where(NotificationLog.user_id == user_id)
        .order_by(desc(NotificationLog.created_at))
        .limit(limit)
    )
    return [NotificationOut.model_validate(n) for n in res.scalars().all()]


@app.post("/api/users/{user_id}/notifications/read-all")
async def mark_notifications_read(
    user_id: UUID, db: AsyncSession = Depends(get_db)
) -> Dict[str, str]:
    res = await db.execute(
        select(NotificationLog).where(
            NotificationLog.user_id == user_id,
            NotificationLog.is_read.is_(False),
        )
    )
    for n in res.scalars().all():
        n.is_read = True
    await db.commit()
    return {"status": "ok"}


# ---------------------------------------------------------------------------
# Admin Testing Panel Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/admin/presets")
async def admin_presets() -> List[Dict[str, Any]]:
    return list_presets()


@app.get("/api/admin/overview")
async def admin_overview(db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    api_key, model_name = await get_runtime_gemini_config(db)
    settings_res = await db.execute(select(AppSetting))
    cfg = {r.key: r.value for r in settings_res.scalars().all()}

    users_res = await db.execute(
        select(User).options(selectinload(User.persona)).order_by(desc(User.created_at))
    )
    all_users = users_res.scalars().all()
    user_map = {u.id: u for u in all_users}

    enc_res = await db.execute(
        select(Encounter)
        .options(selectinload(Encounter.messages))
        .order_by(desc(Encounter.created_at))
    )
    encounters_out = []
    for enc in enc_res.scalars().all():
        ua = user_map.get(enc.user_a_id)
        ub = user_map.get(enc.user_b_id)
        if ua and ub:
            encounters_out.append(serialize_encounter(enc, ua, ub, admin_view=True))

    return {
        "config": {
            "encounter_mode": cfg.get("encounter_mode", settings.DEFAULT_ENCOUNTER_MODE),
            "proximity_radius_meters": float(
                cfg.get("proximity_radius_meters", settings.PROXIMITY_RADIUS_METERS)
            ),
            "gemini_configured": bool(api_key),
            "gemini_key_masked": f"{api_key[:6]}...{api_key[-4:]}" if len(api_key) > 10 else "",
            "gemini_model": model_name,
        },
        "users": [UserOut.model_validate(u) for u in all_users],
        "encounters": encounters_out,
        "presets": list_presets(),
        "compatibility_tiers": list_compatibility_tiers(),
    }


@app.patch("/api/admin/config")
async def admin_update_config(
    payload: AdminConfigUpdate, db: AsyncSession = Depends(get_db)
) -> Dict[str, Any]:
    updates: Dict[str, str] = {}
    if payload.encounter_mode in ("prod", "fast", "instant"):
        updates["encounter_mode"] = payload.encounter_mode
    if payload.proximity_radius_meters is not None and payload.proximity_radius_meters > 0:
        updates["proximity_radius_meters"] = str(payload.proximity_radius_meters)
    if payload.gemini_api_key is not None:
        updates["gemini_api_key"] = payload.gemini_api_key.strip()
    if payload.gemini_model is not None and payload.gemini_model.strip():
        updates["gemini_model"] = payload.gemini_model.strip()

    for k, v in updates.items():
        res = await db.execute(select(AppSetting).where(AppSetting.key == k))
        row = res.scalar_one_or_none()
        if row:
            row.value = v
        else:
            db.add(AppSetting(key=k, value=v))
    await db.commit()

    api_key, model_name = await get_runtime_gemini_config(db)
    return {
        "status": "ok",
        "gemini_configured": bool(api_key),
        "gemini_model": model_name,
    }


@app.post("/api/admin/spawn-nearby")
async def admin_spawn_nearby(
    payload: SpawnNearbyRequest, db: AsyncSession = Depends(get_db)
) -> Dict[str, Any]:
    target = await load_user_with_persona(db, payload.target_user_id)

    if target.lat is None or target.lng is None:
        target.lat = DEFAULT_FALLBACK_LAT
        target.lng = DEFAULT_FALLBACK_LNG
        target.last_location_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(target)

    bot_lat, bot_lng, actual_dist = random_point_nearby(
        target.lat,
        target.lng,
        min_meters=payload.min_distance_meters,
        max_meters=payload.max_distance_meters,
    )

    existing_res = await db.execute(
        select(User.name).where(User.is_simulated.is_(True))
    )
    used_names = [r[0] for r in existing_res.all() if r[0]]

    if payload.custom_user:
        src = payload.custom_user.model_dump()
    elif payload.compatibility_tier:
        src = await generate_tailored_persona_profile(
            db, target, payload.compatibility_tier, used_names
        )
    else:
        if payload.preset_key and payload.preset_key in PRESET_PERSONAS:
            preset = PRESET_PERSONAS[payload.preset_key]
        else:
            unused = [
                p for k, p in PRESET_PERSONAS.items()
                if p["name"] not in set(used_names) and k != "chad_hustle"
            ]
            pool = unused if unused else [p for k, p in PRESET_PERSONAS.items() if k != "chad_hustle"]
            preset = random.choice(pool)
        src = dict(preset)

    bot = User(
        name=src["name"],
        email=None,
        age=src.get("age", 25),
        gender=src.get("gender", "nonbinary"),
        interested_in=src.get("interested_in") or ["everyone"],
        avatar_url=src.get("avatar_url") or random.choice(DEFAULT_AVATARS),
        occupation=src.get("occupation", ""),
        city_living=src.get("city_living", ""),
        relationship_goal=src.get("relationship_goal", "Something real"),
        languages=src.get("languages", []),
        books=src.get("books", []),
        movies=src.get("movies", []),
        music=src.get("music", []),
        places=src.get("places", []),
        countries=src.get("countries", []),
        spotify_playlists=src.get("spotify_playlists", []),
        bio_vibe=src.get("bio_vibe", ""),
        personality_traits=src.get("personality_traits", []),
        hobbies=src.get("hobbies", []),
        loves=src.get("loves", []),
        hates=src.get("hates", []),
        texting_style=src.get("texting_style", ""),
        hot_take=src.get("hot_take", ""),
        ideal_sunday=src.get("ideal_sunday", ""),
        extra_notes=src.get("extra_notes", ""),
        lat=bot_lat,
        lng=bot_lng,
        last_location_at=datetime.now(timezone.utc),
        is_simulated=True,
        # Keep inactive while persona compiles so background GPS heartbeats don't double-trigger
        is_active=False,
    )
    db.add(bot)
    await db.commit()
    await db.refresh(bot)

    pdata = await compile_persona_data(db, bot)
    db.add(Persona(user_id=bot.id, **pdata))
    bot.is_active = True
    await db.commit()

    full_bot = await load_user_with_persona(db, bot.id)
    await ws_manager.broadcast_admin({"type": "user_created", "data": {"user_id": str(bot.id)}})

    started_encounter_id: Optional[str] = None
    if payload.auto_trigger_encounter and not await pair_already_encountered(db, target.id, full_bot.id):
        enc = await start_encounter(
            db,
            target,
            full_bot,
            actual_dist,
            compatibility_tier=payload.compatibility_tier,
        )
        started_encounter_id = str(enc.id)

    return {
        "spawned_user": UserOut.model_validate(full_bot),
        "distance_meters": actual_dist,
        "encounter_id": started_encounter_id,
    }


@app.post("/api/admin/spawn-crowd")
async def admin_spawn_crowd(
    payload: SpawnCrowdRequest, db: AsyncSession = Depends(get_db)
) -> Dict[str, Any]:
    """
    Spawns a room of `count` diverse people within 100m of `target_user_id` simultaneously,
    then runs `scan_proximity_for_user` to demonstrate:
    - Mutual 1-on-1 Busy Lock (only 1 chat starts, NOT `count` simultaneous chats!)
    - Crowd-Mode Notification Silencing (Stage 1 silenced when >=4 people are nearby)
    - Fair Serendipity Queue (80% best-fit / 20% wildcard + fairness boost)
    """
    target = await load_user_with_persona(db, payload.target_user_id)
    if target.lat is None or target.lng is None:
        target.lat = DEFAULT_FALLBACK_LAT
        target.lng = DEFAULT_FALLBACK_LNG
        target.last_location_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(target)

    preset_pool = list(PRESET_PERSONAS.values())
    random.shuffle(preset_pool)
    count = max(2, min(8, payload.count))
    spawned_users: List[UserOut] = []

    for idx in range(count):
        preset = preset_pool[idx % len(preset_pool)]
        bot_lat, bot_lng, _ = random_point_nearby(target.lat, target.lng, 16.0, 92.0)
        suffix = f" #{idx + 1}" if idx >= len(preset_pool) else ""
        bot = User(
            name=f"{preset['name']}{suffix}",
            age=preset.get("age", 25),
            gender=preset.get("gender", "woman"),
            interested_in=preset.get("interested_in") or ["everyone"],
            avatar_url=preset.get("avatar_url") or random.choice(DEFAULT_AVATARS),
            occupation=preset.get("occupation", ""),
            city_living=preset.get("city_living", ""),
            relationship_goal=preset.get("relationship_goal", "Something real"),
            languages=preset.get("languages", ["English"]),
            books=preset.get("books", []),
            movies=preset.get("movies", []),
            music=preset.get("music", []),
            places=preset.get("places", []),
            countries=preset.get("countries", []),
            bio_vibe=preset.get("bio_vibe", ""),
            personality_traits=preset.get("personality_traits", []),
            hobbies=preset.get("hobbies", []),
            loves=preset.get("loves", []),
            hates=preset.get("hates", []),
            texting_style=preset.get("texting_style", ""),
            hot_take=preset.get("hot_take", ""),
            ideal_sunday=preset.get("ideal_sunday", ""),
            lat=bot_lat,
            lng=bot_lng,
            last_location_at=datetime.now(timezone.utc),
            is_simulated=True,
            is_active=True,
        )
        db.add(bot)
        await db.commit()
        await db.refresh(bot)
        # Use quick deterministic persona sheet for instant crowd creation
        from app.ai_engine import _fallback_persona_dict
        db.add(Persona(user_id=bot.id, **_fallback_persona_dict(bot)))
        await db.commit()
        full_bot = await load_user_with_persona(db, bot.id)
        spawned_users.append(UserOut.model_validate(full_bot))

    await ws_manager.broadcast_admin({"type": "crowd_spawned", "data": {"count": len(spawned_users)}})

    started_encounters: List[str] = []
    if payload.trigger_scan:
        encs = await scan_proximity_for_user(db, target, bypass_dwell=True)
        started_encounters = [str(e.id) for e in encs]

    return {
        "spawned_count": len(spawned_users),
        "started_encounters": started_encounters,
        "crowd_mode_active": len(spawned_users) >= 4,
    }


@app.post("/api/admin/force-encounter")
async def admin_force_encounter(
    payload: ForceEncounterRequest, db: AsyncSession = Depends(get_db)
) -> Dict[str, Any]:
    if payload.user_a_id == payload.user_b_id:
        raise HTTPException(status_code=400, detail="Choose two different users")

    ua = await load_user_with_persona(db, payload.user_a_id)
    ub = await load_user_with_persona(db, payload.user_b_id)

    if ua.lat is not None and ua.lng is not None and ub.lat is not None and ub.lng is not None:
        dist = round(haversine_meters(ua.lat, ua.lng, ub.lat, ub.lng), 1)
    else:
        dist = 42.0

    enc = await start_encounter(db, ua, ub, dist)
    return {"encounter_id": str(enc.id), "distance_meters": dist}


@app.delete("/api/admin/users/{user_id}")
async def admin_delete_user(
    user_id: UUID, db: AsyncSession = Depends(get_db)
) -> Dict[str, str]:
    await db.execute(delete(User).where(User.id == user_id))
    await db.commit()
    await ws_manager.broadcast_admin({"type": "user_deleted", "data": {"user_id": str(user_id)}})
    return {"status": "deleted"}


@app.delete("/api/admin/encounters/{encounter_id}")
async def admin_delete_encounter(
    encounter_id: UUID, db: AsyncSession = Depends(get_db)
) -> Dict[str, str]:
    await db.execute(delete(Encounter).where(Encounter.id == encounter_id))
    await db.commit()
    await ws_manager.broadcast_admin(
        {"type": "encounter_deleted", "data": {"encounter_id": str(encounter_id)}}
    )
    return {"status": "deleted"}


# ---------------------------------------------------------------------------
# WebSockets
# ---------------------------------------------------------------------------

@app.websocket("/ws/users/{user_id}")
async def user_websocket(websocket: WebSocket, user_id: str) -> None:
    await ws_manager.connect_user(user_id, websocket)
    try:
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text('{"type":"pong"}')
    except WebSocketDisconnect:
        await ws_manager.disconnect_user(user_id, websocket)
    except Exception:
        await ws_manager.disconnect_user(user_id, websocket)


@app.websocket("/ws/admin")
async def admin_websocket(websocket: WebSocket) -> None:
    await ws_manager.connect_admin(websocket)
    try:
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text('{"type":"pong"}')
    except WebSocketDisconnect:
        await ws_manager.disconnect_admin(websocket)
    except Exception:
        await ws_manager.disconnect_admin(websocket)
