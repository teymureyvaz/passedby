import asyncio
import logging
import random
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Set, Tuple
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.ai_engine import (
    ENDING_STYLES,
    OPENING_STYLES,
    TOPIC_SPOTLIGHTS,
    compile_persona_data,
    generate_act_one,
    generate_act_three,
    generate_act_two,
)
from app.config import settings
from app.database import AsyncSessionLocal
from app.geo import haversine_meters
from app.models import AppSetting, Encounter, Message, NotificationLog, Persona, User
from app.ws_manager import ws_manager

logger = logging.getLogger("passedby.runner")

_active_tasks: Set[asyncio.Task] = set()

# Atomic concurrency guard preventing any user from being pulled into >1 simultaneous AI chat
_pairing_lock = asyncio.Lock()
_busy_users: Set[UUID] = set()

# Dwell tracker: pair_key -> (first_seen_monotonic, last_seen_monotonic, sightings_count)
_pair_sightings: Dict[Tuple[str, str], Tuple[float, float, int]] = {}

CROWD_SILENCE_STAGE1_THRESHOLD = 4  # When 4+ other active users are within 100m, silence Stage 1


def _pair_key(u1: UUID, u2: UUID) -> Tuple[str, str]:
    s1, s2 = str(u1), str(u2)
    return (s1, s2) if s1 < s2 else (s2, s1)


async def get_encounter_mode(db: AsyncSession) -> str:
    res = await db.execute(
        select(AppSetting).where(AppSetting.key == "encounter_mode")
    )
    row = res.scalar_one_or_none()
    return (row.value if row else settings.DEFAULT_ENCOUNTER_MODE).strip().lower()


async def get_encounter_delay_seconds(db: AsyncSession) -> float:
    mode = await get_encounter_mode(db)
    if mode == "prod":
        return 1.65
    if mode == "instant":
        return 0.02
    return 0.24


async def get_proximity_radius_meters(db: AsyncSession) -> float:
    res = await db.execute(
        select(AppSetting).where(AppSetting.key == "proximity_radius_meters")
    )
    row = res.scalar_one_or_none()
    if row:
        try:
            return float(row.value)
        except ValueError:
            pass
    return settings.PROXIMITY_RADIUS_METERS


async def ensure_persona(db: AsyncSession, user: User) -> Persona:
    res = await db.execute(select(Persona).where(Persona.user_id == user.id))
    persona = res.scalar_one_or_none()
    if persona:
        return persona

    pdata = await compile_persona_data(db, user)
    persona = Persona(user_id=user.id, **pdata)
    db.add(persona)
    await db.commit()
    await db.refresh(persona)
    return persona


async def create_and_push_notification(
    db: AsyncSession,
    user_id: UUID,
    encounter_id: UUID,
    stage: str,
    title: str,
    body: str,
) -> NotificationLog:
    notif = NotificationLog(
        user_id=user_id,
        encounter_id=encounter_id,
        stage=stage,
        title=title,
        body=body,
    )
    db.add(notif)
    await db.commit()
    await db.refresh(notif)

    payload = {
        "id": str(notif.id),
        "user_id": str(notif.user_id),
        "encounter_id": str(notif.encounter_id) if notif.encounter_id else None,
        "stage": notif.stage,
        "title": notif.title,
        "body": notif.body,
        "is_read": notif.is_read,
        "created_at": notif.created_at.isoformat(),
    }
    await ws_manager.emit_event([str(user_id)], "notification", payload)
    return notif


def preferences_compatible(a: User, b: User) -> bool:
    """Hard consent boundaries ONLY: mutual gender interest + mutual age range window."""
    a_prefs = [x.lower() for x in (a.interested_in or ["everyone"])]
    b_prefs = [x.lower() for x in (b.interested_in or ["everyone"])]
    a_gender_ok = "everyone" in a_prefs or b.gender.lower() in a_prefs
    b_gender_ok = "everyone" in b_prefs or a.gender.lower() in b_prefs
    if not (a_gender_ok and b_gender_ok):
        return False

    a_min = a.min_age_pref or 18
    a_max = a.max_age_pref or 60
    b_min = b.min_age_pref or 18
    b_max = b.max_age_pref or 60
    if not (a_min <= b.age <= a_max and b_min <= a.age <= b_max):
        return False

    return True


async def pair_already_encountered(db: AsyncSession, uid1: UUID, uid2: UUID) -> bool:
    stmt = select(Encounter.id).where(
        or_(
            (Encounter.user_a_id == uid1) & (Encounter.user_b_id == uid2),
            (Encounter.user_a_id == uid2) & (Encounter.user_b_id == uid1),
        ),
        Encounter.status.in_(["sparking", "warming_up", "matched", "unmatched"]),
    )
    res = await db.execute(stmt)
    return res.first() is not None


async def is_user_busy_or_cooling_down(
    db: AsyncSession, user_id: UUID, mode: str
) -> bool:
    """Prevent crowded-room notification storms: 1 active chat max + post-match cooldown."""
    if user_id in _busy_users:
        return True

    active_res = await db.execute(
        select(Encounter.id).where(
            or_(Encounter.user_a_id == user_id, Encounter.user_b_id == user_id),
            Encounter.status.in_(["sparking", "warming_up"]),
        )
    )
    if active_res.first() is not None:
        return True

    if mode == "prod":
        now_utc = datetime.now(timezone.utc)
        # 15-minute cooldown after receiving a Match so user focuses on the match in front of them
        match_cutoff = now_utc - timedelta(minutes=15)
        recent_match = await db.execute(
            select(Encounter.id).where(
                or_(Encounter.user_a_id == user_id, Encounter.user_b_id == user_id),
                Encounter.status == "matched",
                Encounter.matched_at >= match_cutoff,
            )
        )
        if recent_match.first() is not None:
            return True

        # 90-second breather after a silent unmatch
        unmatch_cutoff = now_utc - timedelta(seconds=90)
        recent_unmatch = await db.execute(
            select(Encounter.id).where(
                or_(Encounter.user_a_id == user_id, Encounter.user_b_id == user_id),
                Encounter.status == "unmatched",
                Encounter.created_at >= unmatch_cutoff,
            )
        )
        if recent_unmatch.first() is not None:
            return True

    return False


def _check_and_record_dwell(u1: UUID, u2: UUID, mode: str, bypass_dwell: bool) -> bool:
    """In prod mode, require >=2 sightings spanning >=35s within 100m so walk-bys don't trigger."""
    key = _pair_key(u1, u2)
    now_m = time.monotonic()
    prev = _pair_sightings.get(key)

    if prev is None or (now_m - prev[1]) > 300.0:
        _pair_sightings[key] = (now_m, now_m, 1)
    else:
        _pair_sightings[key] = (prev[0], now_m, prev[2] + 1)

    if bypass_dwell or mode != "prod":
        return True

    first_ts, _, count = _pair_sightings[key]
    return count >= 2 and (now_m - first_ts) >= 35.0


def _soft_compatibility_score(a: User, b: User, b_encounter_count: int) -> Tuple[float, bool]:
    """
    Soft queue priority score (NEVER excludes anyone—used only to order candidates when a room is crowded!).
    Combines taste/goal affinity + Fairness Boost for unvisited users in the room.
    Returns (score, has_dealbreaker_clash).
    """
    def norm_tokens(items: List[str]) -> Set[str]:
        out: Set[str] = set()
        for raw in items:
            base = raw.split("—")[0].split("(")[0].split(",")[0].strip().lower()
            if base:
                out.add(base)
        return out

    a_tastes = norm_tokens(
        (a.books or []) + (a.movies or []) + (a.music or []) + (a.places or []) + (a.countries or []) + (a.hobbies or []) + (a.loves or [])
    )
    b_tastes = norm_tokens(
        (b.books or []) + (b.movies or []) + (b.music or []) + (b.places or []) + (b.countries or []) + (b.hobbies or []) + (b.loves or [])
    )
    overlap_count = len(a_tastes & b_tastes)
    taste_pts = min(36.0, overlap_count * 9.0)

    # Shared spoken language bonus
    a_langs = {x.lower() for x in (a.languages or ["english"])}
    b_langs = {x.lower() for x in (b.languages or ["english"])}
    lang_pts = 10.0 if (a_langs & b_langs) else 0.0

    # Relationship goal alignment (soft, never exclusive)
    serious = {"long-term / marriage", "something real"}
    ag = (a.relationship_goal or "").lower()
    bg = (b.relationship_goal or "").lower()
    if ag == bg:
        goal_pts = 18.0
    elif ag in serious and bg in serious:
        goal_pts = 14.0
    else:
        goal_pts = 6.0

    # Check if either person's hobbies/loves directly hit the other's hates
    has_clash = False
    for h in (a.hates or []):
        hl = h.lower()
        if any(hl in bt or bt in hl for bt in b_tastes):
            has_clash = True
            break
    if not has_clash:
        for h in (b.hates or []):
            hl = h.lower()
            if any(hl in at or at in hl for at in a_tastes):
                has_clash = True
                break

    clash_penalty = -28.0 if has_clash else 0.0

    # Fairness boost so nobody in a crowded room gets starved while 2 popular profiles get everything
    fairness_boost = 28.0 / (1.0 + b_encounter_count)

    total = taste_pts + lang_pts + goal_pts + fairness_boost + clash_penalty + random.uniform(0.0, 4.0)
    return total, has_clash


async def _recent_encounter_counts(db: AsyncSession, user_ids: List[UUID]) -> Dict[UUID, int]:
    if not user_ids:
        return {}
    counts: Dict[UUID, int] = {uid: 0 for uid in user_ids}
    res = await db.execute(
        select(Encounter.user_a_id, Encounter.user_b_id).where(
            or_(Encounter.user_a_id.in_(user_ids), Encounter.user_b_id.in_(user_ids))
        )
    )
    for ua, ub in res.all():
        if ua in counts:
            counts[ua] += 1
        if ub in counts:
            counts[ub] += 1
    return counts


async def scan_proximity_for_user(
    db: AsyncSession,
    user: User,
    bypass_dwell: bool = False,
) -> List[Encounter]:
    """
    Crowd-safe 100m scanner:
    - Atomic 1-on-1 busy lock (impossible to be pulled into multiple chats at once)
    - Dwell check in prod mode
    - Zero-exclusion soft ranking + 20% Serendipity Wildcard ("opposites attract") + Fairness boost
    - Adaptive Crowd-Mode Stage 1 notification silencing when 4+ people are nearby
    """
    if not user.is_active or user.lat is None or user.lng is None:
        return []

    async with _pairing_lock:
        mode = await get_encounter_mode(db)
        if await is_user_busy_or_cooling_down(db, user.id, mode):
            return []

        radius = await get_proximity_radius_meters(db)
        res = await db.execute(
            select(User).where(
                User.id != user.id,
                User.is_active.is_(True),
                User.lat.is_not(None),
                User.lng.is_not(None),
            )
        )
        all_others = res.scalars().all()

        # Count everyone physically within 100m to detect Crowded Room mode
        in_radius_all: List[Tuple[User, float]] = []
        for other in all_others:
            dist = haversine_meters(user.lat, user.lng, other.lat, other.lng)
            if dist <= radius:
                in_radius_all.append((other, round(dist, 1)))

        crowd_mode = len(in_radius_all) >= CROWD_SILENCE_STAGE1_THRESHOLD

        # Filter ONLY by hard consent boundaries, availability & dwell (NEVER by taste!)
        eligible: List[Tuple[User, float]] = []
        for other, dist in in_radius_all:
            if not preferences_compatible(user, other):
                continue
            if await pair_already_encountered(db, user.id, other.id):
                continue
            if await is_user_busy_or_cooling_down(db, other.id, mode):
                continue
            if not _check_and_record_dwell(user.id, other.id, mode, bypass_dwell):
                continue
            eligible.append((other, dist))

        if not eligible:
            return []

        # Single candidate nearby -> always talk (0% exclusion!)
        if len(eligible) == 1:
            chosen_other, chosen_dist = eligible[0]
        else:
            enc_counts = await _recent_encounter_counts(db, [u.id for u, _ in eligible])
            scored = []
            for other, dist in eligible:
                sc, has_clash = _soft_compatibility_score(user, other, enc_counts.get(other.id, 0))
                scored.append((sc, has_clash, other, dist))
            scored.sort(key=lambda x: x[0], reverse=True)

            # 80% Best-Scored / 20% Serendipity Wildcard ("opposites attract" without dealbreaker clash)
            non_clash_wildcards = [item for item in scored[1:] if not item[1]]
            if non_clash_wildcards and random.random() < 0.20:
                _, _, chosen_other, chosen_dist = random.choice(non_clash_wildcards)
            else:
                _, _, chosen_other, chosen_dist = scored[0]

        # Reserve both users inside _pairing_lock BEFORE releasing lock!
        _busy_users.add(user.id)
        _busy_users.add(chosen_other.id)

        encounter = await start_encounter(
            db,
            user,
            chosen_other,
            chosen_dist,
            crowd_mode=crowd_mode,
        )
        return [encounter]


async def start_encounter(
    db: AsyncSession,
    user_a: User,
    user_b: User,
    distance_meters: float,
    compatibility_tier: Optional[str] = None,
    crowd_mode: bool = False,
) -> Encounter:
    _busy_users.add(user_a.id)
    _busy_users.add(user_b.id)

    encounter = Encounter(
        user_a_id=user_a.id,
        user_b_id=user_b.id,
        distance_meters=distance_meters,
        status="sparking",
    )
    db.add(encounter)
    await db.commit()
    await db.refresh(encounter)

    task = asyncio.create_task(
        run_encounter_loop(
            encounter.id,
            user_a.id,
            user_b.id,
            compatibility_tier=compatibility_tier,
            crowd_mode=crowd_mode,
        )
    )
    _active_tasks.add(task)
    task.add_done_callback(_active_tasks.discard)
    return encounter


async def _persist_and_stream_turns(
    db: AsyncSession,
    encounter: Encounter,
    user_a: User,
    user_b: User,
    turns: List[Dict[str, Any]],
    history: List[Dict[str, str]],
) -> None:
    for item in turns:
        delay = await get_encounter_delay_seconds(db)
        await asyncio.sleep(delay)

        speaker = user_a if item["speaker"] == "A" else user_b
        turn_num = int(item["turn"])
        content = str(item["text"])

        msg = Message(
            encounter_id=encounter.id,
            sender_user_id=speaker.id,
            sender_type="ai",
            turn_number=turn_num,
            content=content,
        )
        db.add(msg)
        await db.commit()
        await db.refresh(msg)

        history.append(
            {
                "speaker_id": str(speaker.id),
                "speaker_name": speaker.name,
                "content": content,
            }
        )

        await ws_manager.broadcast_admin(
            {
                "type": "ai_message",
                "data": {
                    "encounter_id": str(encounter.id),
                    "id": str(msg.id),
                    "sender_user_id": str(speaker.id),
                    "sender_name": speaker.name,
                    "sender_type": "ai",
                    "turn_number": turn_num,
                    "content": content,
                    "created_at": msg.created_at.isoformat(),
                },
            }
        )


async def run_encounter_loop(
    encounter_id: UUID,
    uid_a: UUID,
    uid_b: UUID,
    compatibility_tier: Optional[str] = None,
    crowd_mode: bool = False,
) -> None:
    """3-Act 50-58 Turn autonomous encounter loop with Crowd-Safe lock release."""
    try:
        async with AsyncSessionLocal() as db:
            try:
                res = await db.execute(
                    select(Encounter).where(Encounter.id == encounter_id)
                )
                encounter = res.scalar_one_or_none()
                if not encounter:
                    return

                ua_res = await db.execute(
                    select(User).options(selectinload(User.persona)).where(User.id == encounter.user_a_id)
                )
                ub_res = await db.execute(
                    select(User).options(selectinload(User.persona)).where(User.id == encounter.user_b_id)
                )
                user_a = ua_res.scalar_one_or_none()
                user_b = ub_res.scalar_one_or_none()
                if not user_a or not user_b:
                    return

                await ensure_persona(db, user_a)
                await ensure_persona(db, user_b)

                pair_ids = [str(user_a.id), str(user_b.id)]

                # Adaptive Crowd Notifications:
                # In quiet areas (<4 nearby), send Stage 1 teaser.
                # In crowded rooms (4+ nearby), silence Stage 1 so dead-end chats never spam phones!
                if not crowd_mode:
                    await create_and_push_notification(
                        db,
                        user_a.id,
                        encounter.id,
                        "found_someone",
                        "PassedBy",
                        "Hey, I think I found somebody to talk...",
                    )
                    await create_and_push_notification(
                        db,
                        user_b.id,
                        encounter.id,
                        "found_someone",
                        "PassedBy",
                        "Hey, I think I found somebody to talk...",
                    )

                await ws_manager.emit_event(
                    pair_ids,
                    "encounter_updated",
                    {
                        "encounter_id": str(encounter.id),
                        "status": encounter.status,
                        "distance_meters": encounter.distance_meters,
                        "crowd_mode": crowd_mode,
                    },
                )

                history: List[Dict[str, str]] = []

                first_speaker = random.choice(["A", "B"])
                opening_style = random.choice(OPENING_STYLES)
                spotlights = random.sample(TOPIC_SPOTLIGHTS, k=3)
                ending_style = random.choice(ENDING_STYLES)
                act_two_count = random.randint(17, 20)
                act_three_count = random.randint(17, 22)

                # ACT 1 (Turns 1..16)
                act1 = await generate_act_one(
                    db,
                    user_a,
                    user_b,
                    encounter.distance_meters,
                    first_speaker=first_speaker,
                    opening_style=opening_style,
                    spotlight=spotlights[0],
                    compatibility_tier=compatibility_tier,
                )
                await _persist_and_stream_turns(db, encounter, user_a, user_b, act1["turns"], history)

                encounter.midpoint_score = act1["score"]
                encounter.chemistry_summary = act1["chemistry_summary"]
                encounter.judge_notes = act1["judge_notes"]

                if not act1["passed"]:
                    encounter.status = "unmatched"
                    encounter.final_score = act1["score"]
                    await db.commit()
                    await ws_manager.emit_event(
                        pair_ids,
                        "encounter_updated",
                        {
                            "encounter_id": str(encounter.id),
                            "status": "unmatched",
                            "midpoint_score": encounter.midpoint_score,
                            "chemistry_summary": encounter.chemistry_summary,
                            "judge_notes": encounter.judge_notes,
                        },
                    )
                    return

                # Stage 2 Notification: "I think I will give you good news soon <3"
                encounter.status = "warming_up"
                await db.commit()

                await create_and_push_notification(
                    db,
                    user_a.id,
                    encounter.id,
                    "good_news_soon",
                    "PassedBy",
                    "I think I will give you good news soon <3",
                )
                await create_and_push_notification(
                    db,
                    user_b.id,
                    encounter.id,
                    "good_news_soon",
                    "PassedBy",
                    "I think I will give you good news soon <3",
                )
                await ws_manager.emit_event(
                    pair_ids,
                    "encounter_updated",
                    {
                        "encounter_id": str(encounter.id),
                        "status": "warming_up",
                        "midpoint_score": encounter.midpoint_score,
                        "chemistry_summary": encounter.chemistry_summary,
                    },
                )

                # ACT 2 (Turns 17..~35)
                act2_turns = await generate_act_two(
                    db,
                    user_a,
                    user_b,
                    encounter.distance_meters,
                    history,
                    first_speaker=first_speaker,
                    act_two_count=act_two_count,
                    spotlight=spotlights[1],
                )
                await _persist_and_stream_turns(db, encounter, user_a, user_b, act2_turns, history)

                # ACT 3 (Turns ~36..55)
                act3 = await generate_act_three(
                    db,
                    user_a,
                    user_b,
                    encounter.distance_meters,
                    history,
                    first_speaker=first_speaker,
                    act_three_count=act_three_count,
                    spotlight=spotlights[2],
                    ending_style=ending_style,
                    compatibility_tier=compatibility_tier,
                )
                await _persist_and_stream_turns(db, encounter, user_a, user_b, act3["turns"], history)

                encounter.final_score = act3["score"]
                encounter.chemistry_summary = act3["chemistry_summary"] or encounter.chemistry_summary
                encounter.judge_notes = act3["judge_notes"] or encounter.judge_notes

                if act3["passed"]:
                    encounter.status = "matched"
                    encounter.matched_at = datetime.now(timezone.utc)
                    await db.commit()

                    score_pct = encounter.final_score or 88
                    await create_and_push_notification(
                        db,
                        user_a.id,
                        encounter.id,
                        "flirt_went_well",
                        "Our first AI flirt went well",
                        f"You matched with {user_b.name} {score_pct}%, would you like to make it 100%?",
                    )
                    await create_and_push_notification(
                        db,
                        user_b.id,
                        encounter.id,
                        "flirt_went_well",
                        "Our first AI flirt went well",
                        f"You matched with {user_a.name} {score_pct}%, would you like to make it 100%?",
                    )
                else:
                    encounter.status = "unmatched"
                    await db.commit()

                await ws_manager.emit_event(
                    pair_ids,
                    "encounter_updated",
                    {
                        "encounter_id": str(encounter.id),
                        "status": encounter.status,
                        "midpoint_score": encounter.midpoint_score,
                        "final_score": encounter.final_score,
                        "chemistry_summary": encounter.chemistry_summary,
                        "judge_notes": encounter.judge_notes,
                    },
                )
            except Exception as exc:
                logger.exception("Encounter loop failed for %s: %s", encounter_id, exc)
                try:
                    res = await db.execute(select(Encounter).where(Encounter.id == encounter_id))
                    enc = res.scalar_one_or_none()
                    if enc:
                        enc.status = "failed"
                        enc.judge_notes = f"Error: {exc}"
                        await db.commit()
                except Exception:
                    pass
    finally:
        # Always release both users' 1-on-1 busy locks when encounter finishes!
        _busy_users.discard(uid_a)
        _busy_users.discard(uid_b)
