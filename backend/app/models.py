import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class AppSetting(Base):
    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String(100), primary_key=True)
    value: Mapped[str] = mapped_column(Text, nullable=False, default="")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(255), unique=True, nullable=True)
    age: Mapped[int] = mapped_column(Integer, default=25)
    gender: Mapped[str] = mapped_column(String(40), default="nonbinary")
    interested_in: Mapped[List[str]] = mapped_column(JSON, default=lambda: ["everyone"])
    avatar_url: Mapped[str] = mapped_column(Text, default="")

    # Rich Life & Identity Details
    occupation: Mapped[str] = mapped_column(String(200), default="")
    city_living: Mapped[str] = mapped_column(String(200), default="")
    relationship_goal: Mapped[str] = mapped_column(String(120), default="Something real")
    languages: Mapped[List[str]] = mapped_column(JSON, default=list)
    min_age_pref: Mapped[int] = mapped_column(Integer, default=18)
    max_age_pref: Mapped[int] = mapped_column(Integer, default=45)

    # Cultural & Taste DNA
    books: Mapped[List[str]] = mapped_column(JSON, default=list)
    movies: Mapped[List[str]] = mapped_column(JSON, default=list)
    music: Mapped[List[str]] = mapped_column(JSON, default=list)
    places: Mapped[List[str]] = mapped_column(JSON, default=list)      # Cities loved / visited / dreamed
    countries: Mapped[List[str]] = mapped_column(JSON, default=list)   # Countries loved / visited / dreamed
    spotify_playlists: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list)

    # Personality, Voice & Deep Prompts
    bio_vibe: Mapped[str] = mapped_column(Text, default="")
    personality_traits: Mapped[List[str]] = mapped_column(JSON, default=list)
    hobbies: Mapped[List[str]] = mapped_column(JSON, default=list)
    loves: Mapped[List[str]] = mapped_column(JSON, default=list)
    hates: Mapped[List[str]] = mapped_column(JSON, default=list)
    texting_style: Mapped[str] = mapped_column(Text, default="")
    voice_samples: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict)
    lifestyle: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict)
    current_obsession: Mapped[str] = mapped_column(Text, default="")
    hot_take: Mapped[str] = mapped_column(Text, default="")
    ideal_sunday: Mapped[str] = mapped_column(Text, default="")
    extra_notes: Mapped[str] = mapped_column(Text, default="")

    lat: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    lng: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    last_location_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    persona: Mapped[Optional["Persona"]] = relationship(
        "Persona", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class Persona(Base):
    __tablename__ = "personas"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    character_name: Mapped[str] = mapped_column(String(160), nullable=False)
    tagline: Mapped[str] = mapped_column(Text, default="")
    voice_style: Mapped[str] = mapped_column(Text, default="")
    humor_style: Mapped[str] = mapped_column(Text, default="")
    conversation_hooks: Mapped[List[str]] = mapped_column(JSON, default=list)
    dealbreakers: Mapped[List[str]] = mapped_column(JSON, default=list)
    system_prompt: Mapped[str] = mapped_column(Text, default="")
    ai_generated: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )

    user: Mapped["User"] = relationship("User", back_populates="persona")


class Encounter(Base):
    __tablename__ = "encounters"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_a_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    user_b_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    distance_meters: Mapped[float] = mapped_column(Float, default=0.0)
    status: Mapped[str] = mapped_column(String(40), default="sparking", index=True)

    midpoint_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    final_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    chemistry_summary: Mapped[str] = mapped_column(Text, default="")
    judge_notes: Mapped[str] = mapped_column(Text, default="")

    user_a_tapped_in: Mapped[bool] = mapped_column(Boolean, default=False)
    user_b_tapped_in: Mapped[bool] = mapped_column(Boolean, default=False)
    photos_unblurred: Mapped[bool] = mapped_column(Boolean, default=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    matched_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    unblurred_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    messages: Mapped[List["Message"]] = relationship(
        "Message",
        back_populates="encounter",
        cascade="all, delete-orphan",
        order_by="Message.created_at",
    )


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    encounter_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("encounters.id", ondelete="CASCADE"),
        index=True,
    )
    sender_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
    )
    sender_type: Mapped[str] = mapped_column(String(20), default="ai")
    turn_number: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    encounter: Mapped["Encounter"] = relationship("Encounter", back_populates="messages")


class NotificationLog(Base):
    __tablename__ = "notifications"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
    )
    encounter_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("encounters.id", ondelete="CASCADE"),
        nullable=True,
    )
    stage: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
