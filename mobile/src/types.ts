export interface SpotifyPlaylistItem {
  playlist_id: string;
  url: string;
  name: string;
  cover_url: string;
  track_count: number;
  tracks: string[];
  top_artists: string[];
}

export interface CatalogItem {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  value: string;
}

export interface Persona {
  id: string;
  character_name: string;
  tagline: string;
  voice_style: string;
  humor_style: string;
  conversation_hooks: string[];
  dealbreakers: string[];
  ai_generated: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email?: string | null;
  age: number;
  gender: string;
  interested_in: string[];
  avatar_url: string;

  occupation: string;
  city_living: string;
  relationship_goal: string;
  languages: string[];
  min_age_pref?: number;
  max_age_pref?: number;

  books: string[];
  movies: string[];
  music: string[];
  places: string[];
  countries: string[];
  spotify_playlists: SpotifyPlaylistItem[];

  bio_vibe: string;
  personality_traits: string[];
  hobbies: string[];
  loves: string[];
  hates: string[];
  texting_style: string;
  voice_samples?: Record<string, string>;
  lifestyle?: Record<string, string>;
  current_obsession?: string;
  hot_take: string;
  ideal_sunday: string;
  extra_notes: string;

  lat?: number | null;
  lng?: number | null;
  is_simulated: boolean;
  is_active?: boolean;
  persona?: Persona | null;
}

export interface PartnerSummary {
  id: string;
  name: string;
  age: number;
  gender: string;
  avatar_url: string;
  is_photo_blurred: boolean;
  occupation: string;
  city_living: string;
  relationship_goal: string;
  bio_vibe: string;
  books: string[];
  movies: string[];
  music: string[];
  places: string[];
  countries: string[];
  hobbies: string[];
  loves: string[];
  spotify_playlists: SpotifyPlaylistItem[];
  is_simulated: boolean;
  persona_name?: string | null;
  persona_tagline?: string | null;
}

export interface ChatMessage {
  id: string;
  encounter_id: string;
  sender_user_id: string;
  sender_type: 'ai' | 'human';
  turn_number?: number | null;
  content: string;
  created_at: string;
}

export interface Encounter {
  id: string;
  user_a_id: string;
  user_b_id: string;
  distance_meters: number;
  status: 'sparking' | 'warming_up' | 'matched' | 'unmatched' | 'failed';
  midpoint_score?: number | null;
  final_score?: number | null;
  chemistry_summary: string;
  user_a_tapped_in: boolean;
  user_b_tapped_in: boolean;
  photos_unblurred: boolean;
  my_tapped_in: boolean;
  partner_tapped_in: boolean;
  created_at: string;
  matched_at?: string | null;
  unblurred_at?: string | null;
  partner?: PartnerSummary | null;
  messages: ChatMessage[];
}

export interface AppNotification {
  id: string;
  user_id: string;
  encounter_id?: string | null;
  stage: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}
