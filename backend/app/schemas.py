from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class SpotifyPlaylistItem(BaseModel):
    playlist_id: str = ""
    url: str
    name: str = "Spotify Playlist"
    cover_url: str = ""
    track_count: int = 0
    tracks: List[str] = Field(default_factory=list)
    top_artists: List[str] = Field(default_factory=list)


class SpotifyParseRequest(BaseModel):
    url: str


class PersonaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    character_name: str
    tagline: str
    voice_style: str
    humor_style: str
    conversation_hooks: List[str]
    dealbreakers: List[str]
    ai_generated: bool
    updated_at: datetime


class UserCreate(BaseModel):
    name: str
    email: Optional[str] = None
    age: int = 25
    gender: str = "nonbinary"
    interested_in: List[str] = Field(default_factory=lambda: ["everyone"])
    avatar_url: str = ""

    occupation: str = ""
    city_living: str = ""
    relationship_goal: str = "Something real"
    languages: List[str] = Field(default_factory=list)
    min_age_pref: int = 18
    max_age_pref: int = 45

    books: List[str] = Field(default_factory=list)
    movies: List[str] = Field(default_factory=list)
    music: List[str] = Field(default_factory=list)
    places: List[str] = Field(default_factory=list)
    countries: List[str] = Field(default_factory=list)
    spotify_playlists: List[Dict[str, Any]] = Field(default_factory=list)

    bio_vibe: str = ""
    personality_traits: List[str] = Field(default_factory=list)
    hobbies: List[str] = Field(default_factory=list)
    loves: List[str] = Field(default_factory=list)
    hates: List[str] = Field(default_factory=list)
    texting_style: str = ""
    voice_samples: Dict[str, Any] = Field(default_factory=dict)
    lifestyle: Dict[str, Any] = Field(default_factory=dict)
    current_obsession: str = ""
    hot_take: str = ""
    ideal_sunday: str = ""
    extra_notes: str = ""

    lat: Optional[float] = None
    lng: Optional[float] = None
    is_simulated: bool = False


class UserUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    interested_in: Optional[List[str]] = None
    avatar_url: Optional[str] = None

    occupation: Optional[str] = None
    city_living: Optional[str] = None
    relationship_goal: Optional[str] = None
    languages: Optional[List[str]] = None
    min_age_pref: Optional[int] = None
    max_age_pref: Optional[int] = None

    books: Optional[List[str]] = None
    movies: Optional[List[str]] = None
    music: Optional[List[str]] = None
    places: Optional[List[str]] = None
    countries: Optional[List[str]] = None
    spotify_playlists: Optional[List[Dict[str, Any]]] = None

    bio_vibe: Optional[str] = None
    personality_traits: Optional[List[str]] = None
    hobbies: Optional[List[str]] = None
    loves: Optional[List[str]] = None
    hates: Optional[List[str]] = None
    texting_style: Optional[str] = None
    voice_samples: Optional[Dict[str, Any]] = None
    lifestyle: Optional[Dict[str, Any]] = None
    current_obsession: Optional[str] = None
    hot_take: Optional[str] = None
    ideal_sunday: Optional[str] = None
    extra_notes: Optional[str] = None
    is_active: Optional[bool] = None

    regenerate_persona: bool = True


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    email: Optional[str] = None
    age: int
    gender: str
    interested_in: List[str]
    avatar_url: str

    occupation: str = ""
    city_living: str = ""
    relationship_goal: str = "Something real"
    languages: List[str] = Field(default_factory=list)
    min_age_pref: int = 18
    max_age_pref: int = 45

    books: List[str] = Field(default_factory=list)
    movies: List[str] = Field(default_factory=list)
    music: List[str] = Field(default_factory=list)
    places: List[str] = Field(default_factory=list)
    countries: List[str] = Field(default_factory=list)
    spotify_playlists: List[Dict[str, Any]] = Field(default_factory=list)

    bio_vibe: str = ""
    personality_traits: List[str] = Field(default_factory=list)
    hobbies: List[str] = Field(default_factory=list)
    loves: List[str] = Field(default_factory=list)
    hates: List[str] = Field(default_factory=list)
    texting_style: str = ""
    voice_samples: Dict[str, Any] = Field(default_factory=dict)
    lifestyle: Dict[str, Any] = Field(default_factory=dict)
    current_obsession: str = ""
    hot_take: str = ""
    ideal_sunday: str = ""
    extra_notes: str = ""

    lat: Optional[float] = None
    lng: Optional[float] = None
    last_location_at: Optional[datetime] = None
    is_simulated: bool
    is_active: bool = True
    created_at: datetime
    persona: Optional[PersonaOut] = None


class LoginRequest(BaseModel):
    email: str


class LocationHeartbeat(BaseModel):
    lat: float
    lng: float
    auto_scan: bool = True


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    encounter_id: UUID
    sender_user_id: UUID
    sender_type: str
    turn_number: Optional[int] = None
    content: str
    created_at: datetime


class PartnerSummary(BaseModel):
    id: UUID
    name: str
    age: int
    gender: str
    avatar_url: str
    is_photo_blurred: bool
    occupation: str = ""
    city_living: str = ""
    relationship_goal: str = ""
    bio_vibe: str
    books: List[str]
    movies: List[str]
    music: List[str]
    places: List[str]
    countries: List[str] = Field(default_factory=list)
    hobbies: List[str] = Field(default_factory=list)
    loves: List[str]
    spotify_playlists: List[Dict[str, Any]] = Field(default_factory=list)
    is_simulated: bool
    persona_name: Optional[str] = None
    persona_tagline: Optional[str] = None


class EncounterOut(BaseModel):
    id: UUID
    user_a_id: UUID
    user_b_id: UUID
    distance_meters: float
    status: str
    midpoint_score: Optional[int] = None
    final_score: Optional[int] = None
    chemistry_summary: str
    judge_notes: str = ""
    user_a_tapped_in: bool
    user_b_tapped_in: bool
    photos_unblurred: bool
    my_tapped_in: bool = False
    partner_tapped_in: bool = False
    created_at: datetime
    matched_at: Optional[datetime] = None
    unblurred_at: Optional[datetime] = None
    partner: Optional[PartnerSummary] = None
    user_a: Optional[UserOut] = None
    user_b: Optional[UserOut] = None
    messages: List[MessageOut] = Field(default_factory=list)


class SendMessageRequest(BaseModel):
    sender_user_id: UUID
    content: str


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    encounter_id: Optional[UUID] = None
    stage: str
    title: str
    body: str
    is_read: bool
    created_at: datetime


class SpawnNearbyRequest(BaseModel):
    target_user_id: UUID
    # "soulmate" | "strong" | "borderline" | "lukewarm_unmatch" | "dealbreaker_unmatch"
    compatibility_tier: Optional[str] = None
    preset_key: Optional[str] = None
    custom_user: Optional[UserCreate] = None
    min_distance_meters: float = 18.0
    max_distance_meters: float = 88.0
    auto_trigger_encounter: bool = True


class SpawnCrowdRequest(BaseModel):
    target_user_id: UUID
    count: int = 5
    trigger_scan: bool = True


class ForceEncounterRequest(BaseModel):
    user_a_id: UUID
    user_b_id: UUID


class AdminConfigUpdate(BaseModel):
    encounter_mode: Optional[str] = None
    proximity_radius_meters: Optional[float] = None
    gemini_api_key: Optional[str] = None
    gemini_model: Optional[str] = None
