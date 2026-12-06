import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8010';
const WS_URL = API_BASE.replace(/^http/, 'ws') + '/ws/admin';

interface Persona {
  id: string;
  character_name: string;
  tagline: string;
  ai_generated: boolean;
}

interface User {
  id: string;
  name: string;
  email?: string | null;
  age: number;
  gender: string;
  interested_in: string[];
  avatar_url: string;
  bio_vibe: string;
  books: string[];
  movies: string[];
  music: string[];
  places: string[];
  loves: string[];
  hates: string[];
  lat: number | null;
  lng: number | null;
  is_simulated: boolean;
  persona?: Persona | null;
}

interface Message {
  id: string;
  encounter_id: string;
  sender_user_id: string;
  sender_type: 'ai' | 'human';
  turn_number?: number | null;
  content: string;
  created_at: string;
}

interface Encounter {
  id: string;
  user_a_id: string;
  user_b_id: string;
  distance_meters: number;
  status: string;
  midpoint_score: number | null;
  final_score: number | null;
  chemistry_summary: string;
  judge_notes: string;
  user_a_tapped_in: boolean;
  user_b_tapped_in: boolean;
  photos_unblurred: boolean;
  created_at: string;
  user_a?: User;
  user_b?: User;
  messages: Message[];
}

interface Preset {
  key: string;
  label: string;
  name: string;
}

interface CompatibilityTier {
  key: string;
  label: string;
  badge: string;
  will_match: boolean;
  description: string;
}

interface AdminConfig {
  encounter_mode: 'prod' | 'fast' | 'instant';
  proximity_radius_meters: number;
  gemini_configured: boolean;
  gemini_key_masked: string;
  gemini_model: string;
}

function metersOffset(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const dy = ((lat2 - lat1) * Math.PI) / 180 * R;
  const dx = ((lng2 - lng1) * Math.PI) / 180 * R * Math.cos((lat1 * Math.PI) / 180);
  const dist = Math.sqrt(dx * dx + dy * dy);
  return { dx, dy, dist };
}

export default function App() {
  const [config, setConfig] = useState<AdminConfig>({
    encounter_mode: 'fast',
    proximity_radius_meters: 100,
    gemini_configured: false,
    gemini_key_masked: '',
    gemini_model: 'gemini-3.5-flash-lite',
  });
  const [users, setUsers] = useState<User[]>([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [tiers, setTiers] = useState<CompatibilityTier[]>([
    {
      key: 'soulmate',
      label: 'Soulmate Match (90–96%)',
      badge: '90–96% · Match',
      will_match: true,
      description: 'Shares your deepest music/film/book soul, relationship goal, humor, and exact pet peeves.',
    },
    {
      key: 'strong',
      label: 'Strong Spark (80–89%)',
      badge: '80–89% · Match',
      will_match: true,
      description: 'Warm natural chemistry—2-3 shared tastes plus fun new favorites to trade.',
    },
    {
      key: 'borderline',
      label: 'Slow-Burn / Opposites Attract (72–79%)',
      badge: '72–79% · Match',
      will_match: true,
      description: 'Different hobbies & genres at first with playful pushback, wins each other over on humor.',
    },
    {
      key: 'lukewarm_unmatch',
      label: 'Polite Wrong Wavelength (40–55% · Unmatched)',
      badge: '40–55% · No Match',
      will_match: false,
      description: 'Normal person, zero spark—mismatched relationship goals, dry replies, and opposite lifestyles.',
    },
    {
      key: 'dealbreaker_unmatch',
      label: 'Hard Dealbreaker Clash (15–38% · Unmatched)',
      badge: '15–38% · Clash',
      will_match: false,
      description: 'Directly loves everything you hate and dislikes what you adore—hilarious fast shutdown.',
    },
  ]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedEncounterId, setSelectedEncounterId] = useState<string>('');
  const [selectedTierKey, setSelectedTierKey] = useState<string>('strong');
  const [presetKey, setPresetKey] = useState<string>('');
  const [spawnTab, setSpawnTab] = useState<'tier' | 'preset' | 'custom'>('tier');
  const [statusFilter, setStatusFilter] = useState<'all' | 'matched' | 'unmatched'>('all');
  const [busy, setBusy] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [botReplyText, setBotReplyText] = useState('');
  const [replyAsUserId, setReplyAsUserId] = useState('');

  // Custom persona builder fields
  const [cName, setCName] = useState('Elena');
  const [cAge, setCAge] = useState(25);
  const [cGender, setCGender] = useState('woman');
  const [cVibe, setCVibe] = useState('Reading poetry on trams and collecting matchboxes from cozy cafés.');
  const [cBooks, setCBooks] = useState('Invisible Cities, Norwegian Wood');
  const [cMovies, setCMovies] = useState('Before Sunrise, Past Lives');
  const [cMusic, setCMusic] = useState('Khruangbin, Sade');
  const [cPlaces, setCPlaces] = useState('Lisbon, Kyoto');
  const [cLoves, setCLoves] = useState('rainy window seats, cardamom buns');
  const [cHates, setCHates] = useState('speakerphone calls, hustle talk');
  const [cOccupation, setCOccupation] = useState('Architecture grad student');
  const [cTextingStyle, setCTextingStyle] = useState('warm lowercase, playful dry humor, curious questions');
  const [cHotTake, setCHotTake] = useState('Walking with coffee beats fancy dinner dates every time.');
  const [cSpotifyUrl, setCSpotifyUrl] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/overview`);
      if (!res.ok) return;
      const data = await res.json();
      setConfig(data.config);
      setUsers(data.users);
      setEncounters(data.encounters);
      setPresets(data.presets);
      if (data.compatibility_tiers?.length) {
        setTiers(data.compatibility_tiers);
      }

      setSelectedUserId((prev) => {
        if (prev && data.users.some((u: User) => u.id === prev)) return prev;
        const real = data.users.find((u: User) => !u.is_simulated);
        return real ? real.id : data.users[0]?.id || '';
      });
      setSelectedEncounterId((prev) => {
        if (prev && data.encounters.some((e: Encounter) => e.id === prev)) return prev;
        return data.encounters[0]?.id || '';
      });
    } catch (err) {
      console.error('Overview fetch failed:', err);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let retryTimer: number | undefined;

    const connect = () => {
      ws = new WebSocket(WS_URL);
      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => {
        setWsConnected(false);
        retryTimer = window.setTimeout(connect, 2000);
      };
      ws.onmessage = () => {
        fetchOverview();
      };
    };
    connect();
    return () => {
      if (retryTimer) clearTimeout(retryTimer);
      ws?.close();
    };
  }, [fetchOverview]);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId]
  );

  const selectedEncounter = useMemo(
    () => encounters.find((e) => e.id === selectedEncounterId) || encounters[0] || null,
    [encounters, selectedEncounterId]
  );

  useEffect(() => {
    if (selectedEncounter) {
      const sim = selectedEncounter.user_b?.is_simulated
        ? selectedEncounter.user_b.id
        : selectedEncounter.user_a?.is_simulated
        ? selectedEncounter.user_a.id
        : selectedEncounter.user_b_id;
      setReplyAsUserId(sim);
    }
  }, [selectedEncounter?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedEncounter?.messages.length]);

  const updateMode = async (mode: 'prod' | 'fast' | 'instant') => {
    setConfig((c) => ({ ...c, encounter_mode: mode }));
    await fetch(`${API_BASE}/api/admin/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ encounter_mode: mode }),
    });
    fetchOverview();
  };

  const saveGeminiKey = async () => {
    setBusy(true);
    await fetch(`${API_BASE}/api/admin/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gemini_api_key: apiKeyInput }),
    });
    setApiKeyInput('');
    setShowKeyModal(false);
    setBusy(false);
    fetchOverview();
  };

  const createDemoRealUser = async () => {
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alex',
          email: `alex.demo.${Date.now().toString().slice(-4)}@passedby.app`,
          age: 26,
          gender: 'man',
          interested_in: ['everyone'],
          bio_vibe: 'Quiet coffee shop regular, always carrying a paperback I annotated in pencil.',
          books: ['Invisible Cities', 'Norwegian Wood', 'The Secret History'],
          movies: ['Before Sunrise', 'In the Mood for Love', 'Past Lives'],
          music: ['Khruangbin', 'Radiohead', 'Chet Baker'],
          places: ['Lisbon', 'Tokyo', 'Istanbul'],
          loves: ['rainy window seats', 'espresso', 'late-night walks'],
          hates: ['speakerphone calls in cafés', 'LinkedIn hustle talk'],
          lat: 40.3777,
          lng: 49.892,
          is_simulated: false,
        }),
      });
      const created = await res.json();
      await fetchOverview();
      setSelectedUserId(created.id);
    } finally {
      setBusy(false);
    }
  };

  const handleSpawnCrowd = async () => {
    if (!selectedUser) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/spawn-crowd`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_user_id: selectedUser.id,
          count: 5,
          trigger_scan: true,
        }),
      });
      const data = await res.json();
      await fetchOverview();
      if (data.started_encounters?.[0]) {
        setSelectedEncounterId(data.started_encounters[0]);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSpawn = async () => {
    if (!selectedUser) return;
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        target_user_id: selectedUser.id,
        min_distance_meters: 18,
        max_distance_meters: 88,
        auto_trigger_encounter: true,
      };
      if (spawnTab === 'tier') {
        body.compatibility_tier = selectedTierKey;
      } else if (spawnTab === 'preset') {
        if (presetKey) body.preset_key = presetKey;
      } else {
        const split = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
        let spotifyPlaylists: unknown[] = [];
        if (cSpotifyUrl.trim()) {
          const spRes = await fetch(`${API_BASE}/api/spotify/parse-playlist`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: cSpotifyUrl.trim() }),
          });
          if (spRes.ok) {
            spotifyPlaylists = [await spRes.json()];
          }
        }
        body.custom_user = {
          name: cName || 'Maya',
          age: Number(cAge) || 25,
          gender: cGender,
          interested_in: ['everyone'],
          avatar_url: '',
          occupation: cOccupation,
          texting_style: cTextingStyle,
          hot_take: cHotTake,
          spotify_playlists: spotifyPlaylists,
          bio_vibe: cVibe,
          books: split(cBooks),
          movies: split(cMovies),
          music: split(cMusic),
          places: split(cPlaces),
          loves: split(cLoves),
          hates: split(cHates),
          is_simulated: true,
        };
      }
      const res = await fetch(`${API_BASE}/api/admin/spawn-nearby`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      await fetchOverview();
      if (data.encounter_id) {
        setSelectedEncounterId(data.encounter_id);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleTapIn = async (encounterId: string, userId: string) => {
    await fetch(`${API_BASE}/api/encounters/${encounterId}/tap-in?user_id=${userId}`, {
      method: 'POST',
    });
    fetchOverview();
  };

  const handleSendHumanMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEncounter || !botReplyText.trim() || !replyAsUserId) return;
    await fetch(`${API_BASE}/api/encounters/${selectedEncounter.id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender_user_id: replyAsUserId,
        content: botReplyText.trim(),
      }),
    });
    setBotReplyText('');
    fetchOverview();
  };

  const handleDeleteEncounter = async (id: string) => {
    await fetch(`${API_BASE}/api/admin/encounters/${id}`, { method: 'DELETE' });
    fetchOverview();
  };

  const nearbyMarkers = useMemo(() => {
    if (!selectedUser || selectedUser.lat == null || selectedUser.lng == null) return [];
    const radius = config.proximity_radius_meters || 100;
    return users
      .filter((u) => u.id !== selectedUser.id && u.lat != null && u.lng != null)
      .map((u) => {
        const { dx, dy, dist } = metersOffset(
          selectedUser.lat!,
          selectedUser.lng!,
          u.lat!,
          u.lng!
        );
        const clampedScale = Math.min(1.12, dist / radius);
        const angle = Math.atan2(dy, dx);
        const rPx = clampedScale * 118;
        return {
          user: u,
          dist: Math.round(dist),
          cx: 150 + rPx * Math.cos(angle),
          cy: 150 - rPx * Math.sin(angle),
          inside: dist <= radius,
        };
      });
  }, [users, selectedUser, config.proximity_radius_meters]);

  return (
    <div>
      <header className="topbar">
        <div className="brand">
          <div className="brand-squircle">P</div>
          <div>
            <h1>PassedBy Lab</h1>
            <span>100m Proximity &amp; Gemini AI Flirt Simulator</span>
          </div>
        </div>

        <div className="topbar-controls">
          <div className="pill">
            <span className={`dot ${wsConnected ? 'ok' : 'warn'}`} />
            {wsConnected ? 'Live Stream' : 'Reconnecting...'}
          </div>

          <button className="pill" onClick={() => setShowKeyModal((s) => !s)}>
            <span className={`dot ${config.gemini_configured ? 'ok' : 'warn'}`} />
            {config.gemini_configured
              ? `Gemini Active (${config.gemini_model})`
              : 'Set Gemini API Key (Using Local Fallback)'}
          </button>

          <div className="segmented" title="Controls how fast AI-to-AI turns run">
            <button
              className={config.encounter_mode === 'instant' ? 'active' : ''}
              onClick={() => updateMode('instant')}
            >
              Instant (~2s)
            </button>
            <button
              className={config.encounter_mode === 'fast' ? 'active' : ''}
              onClick={() => updateMode('fast')}
            >
              Fast Test (~11s)
            </button>
            <button
              className={config.encounter_mode === 'prod' ? 'active' : ''}
              onClick={() => updateMode('prod')}
            >
              Prod (&le;2m)
            </button>
          </div>
        </div>
      </header>

      {showKeyModal && (
        <div style={{ maxWidth: 1440, margin: '14px auto 0', padding: '0 28px' }}>
          <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <strong>Google Gemini API Key</strong>
              <div className="subtle">
                Saved directly to PostgreSQL runtime settings (or set <code>GEMINI_API_KEY</code> in{' '}
                <code>backend/.env</code>). {config.gemini_key_masked && `Current: ${config.gemini_key_masked}`}
              </div>
            </div>
            <input
              className="input"
              style={{ maxWidth: 360 }}
              type="password"
              placeholder="Paste AIza... Gemini key"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
            />
            <button className="btn btn-primary" onClick={saveGeminiKey} disabled={busy}>
              Save Key
            </button>
          </div>
        </div>
      )}

      <main className="layout">
        {/* LEFT COLUMN: Radar + Spawn Lab */}
        <section>
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">1. Target User &amp; {config.proximity_radius_meters}m Radar</h2>
                <div className="subtle">Select your mobile user (or create a demo user)</div>
              </div>
              <button className="btn-ghost" onClick={createDemoRealUser} disabled={busy}>
                + Demo User
              </button>
            </div>

            {users.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 10px' }}>
                <p className="subtle">
                  No users yet. Complete onboarding in the Expo mobile app or click{' '}
                  <strong>+ Demo User</strong> to test right here!
                </p>
                <button className="btn btn-primary" onClick={createDemoRealUser} disabled={busy}>
                  Create Demo User (Alex)
                </button>
              </div>
            ) : (
              <>
                <div className="field">
                  <label>Active User to Center Radar Around</label>
                  <select
                    className="select"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.age}) {u.is_simulated ? '· [Bot]' : '· [Real User]'}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedUser && (
                  <div className="subtle" style={{ marginBottom: 8 }}>
                    <strong>{selectedUser.persona?.character_name || selectedUser.name}</strong>:{' '}
                    {selectedUser.persona?.tagline}
                  </div>
                )}

                <div className="radar-wrap">
                  <svg viewBox="0 0 300 300" width="100%" height="100%">
                    <circle
                      cx="150"
                      cy="150"
                      r="120"
                      fill="rgba(243, 201, 120, 0.04)"
                      stroke="rgba(243, 201, 120, 0.28)"
                      strokeDasharray="4 4"
                    />
                    <circle
                      cx="150"
                      cy="150"
                      r="60"
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                    />
                    <text x="155" y="38" fill="rgba(243,201,120,0.65)" fontSize="10">
                      100m
                    </text>
                    <text x="155" y="96" fill="rgba(255,255,255,0.35)" fontSize="10">
                      50m
                    </text>

                    {nearbyMarkers.map((m) => (
                      <g key={m.user.id}>
                        <line
                          x1="150"
                          y1="150"
                          x2={m.cx}
                          y2={m.cy}
                          stroke="rgba(255,255,255,0.12)"
                        />
                        <circle
                          cx={m.cx}
                          cy={m.cy}
                          r="8"
                          fill={m.inside ? '#7ad9a8' : '#9b9891'}
                        />
                        <text
                          x={m.cx + 11}
                          y={m.cy + 4}
                          fill="#f5f2eb"
                          fontSize="11"
                          fontWeight="600"
                        >
                          {m.user.name} ({m.dist}m)
                        </text>
                      </g>
                    ))}

                    <circle cx="150" cy="150" r="11" fill="#f3c978" />
                    <text
                      x="150"
                      y="174"
                      textAnchor="middle"
                      fill="#f3c978"
                      fontSize="11.5"
                      fontWeight="700"
                    >
                      {selectedUser?.name || 'You'}
                    </text>
                  </svg>
                </div>
              </>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">2. Spawn Nearby Persona</h2>
              <div className="segmented">
                <button
                  className={spawnTab === 'tier' ? 'active' : ''}
                  onClick={() => setSpawnTab('tier')}
                >
                  By Compatibility
                </button>
                <button
                  className={spawnTab === 'preset' ? 'active' : ''}
                  onClick={() => setSpawnTab('preset')}
                >
                  Presets
                </button>
                <button
                  className={spawnTab === 'custom' ? 'active' : ''}
                  onClick={() => setSpawnTab('custom')}
                >
                  Custom
                </button>
              </div>
            </div>

            {spawnTab === 'tier' ? (
              <div>
                <div className="subtle" style={{ marginBottom: 10 }}>
                  Dynamically generates a brand-new person calibrated against{' '}
                  <strong>{selectedUser?.name || 'your user'}</strong>’s actual tastes &amp; dealbreakers:
                </div>
                <div className="tier-list">
                  {tiers.map((t) => {
                    const isSelected = selectedTierKey === t.key;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        className={`tier-card ${t.will_match ? '' : 'unmatch'} ${
                          isSelected ? 'active' : ''
                        }`}
                        onClick={() => setSelectedTierKey(t.key)}
                      >
                        <div className="tier-top">
                          <span className="tier-title">{t.label}</span>
                          <span
                            className={`badge ${
                              t.will_match ? 'matched' : 'unmatched'
                            }`}
                          >
                            {t.badge}
                          </span>
                        </div>
                        <div className="tier-desc">{t.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : spawnTab === 'preset' ? (
              <>
                <div className="field">
                  <label>Persona Archetype (or Random Surprise)</label>
                  <select
                    className="select"
                    value={presetKey}
                    onChange={(e) => setPresetKey(e.target.value)}
                  >
                    <option value="">🎲 Random Compatible Persona</option>
                    {presets.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="subtle" style={{ marginTop: 4, marginBottom: 14 }}>
                  Tip: Pick <strong>Chad, 27 — Hustle Grindset</strong> to test an intentional AI dealbreaker mismatch!
                </p>
              </>
            ) : (
              <div>
                <div className="field-row">
                  <div className="field">
                    <label>Name</label>
                    <input className="input" value={cName} onChange={(e) => setCName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Age &amp; Gender</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="input"
                        type="number"
                        style={{ width: 72 }}
                        value={cAge}
                        onChange={(e) => setCAge(Number(e.target.value))}
                      />
                      <select
                        className="select"
                        value={cGender}
                        onChange={(e) => setCGender(e.target.value)}
                      >
                        <option value="woman">Woman</option>
                        <option value="man">Man</option>
                        <option value="nonbinary">Nonbinary</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label>Occupation</label>
                    <input className="input" value={cOccupation} onChange={(e) => setCOccupation(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Texting Style (1st-person voice)</label>
                    <input className="input" value={cTextingStyle} onChange={(e) => setCTextingStyle(e.target.value)} />
                  </div>
                </div>
                <div className="field">
                  <label>Spotify Playlist Link (optional)</label>
                  <input
                    className="input"
                    placeholder="https://open.spotify.com/playlist/..."
                    value={cSpotifyUrl}
                    onChange={(e) => setCSpotifyUrl(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Hot Take / Unpopular Opinion</label>
                  <input className="input" value={cHotTake} onChange={(e) => setCHotTake(e.target.value)} />
                </div>
                <div className="field">
                  <label>Vibe / Bio</label>
                  <input className="input" value={cVibe} onChange={(e) => setCVibe(e.target.value)} />
                </div>
                <div className="field-row">
                  <div className="field">
                    <label>Books (comma-separated)</label>
                    <input className="input" value={cBooks} onChange={(e) => setCBooks(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Movies</label>
                    <input className="input" value={cMovies} onChange={(e) => setCMovies(e.target.value)} />
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label>Music</label>
                    <input className="input" value={cMusic} onChange={(e) => setCMusic(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Cities / Countries</label>
                    <input className="input" value={cPlaces} onChange={(e) => setCPlaces(e.target.value)} />
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label>Loves</label>
                    <input className="input" value={cLoves} onChange={(e) => setCLoves(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Hates / Dealbreakers</label>
                    <input className="input" value={cHates} onChange={(e) => setCHates(e.target.value)} />
                  </div>
                </div>
              </div>
            )}

            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '13px 16px' }}
              disabled={!selectedUser || busy}
              onClick={handleSpawn}
            >
              {busy
                ? 'Spawning & Building AI Profile...'
                : `Spawn Within 100m of ${selectedUser?.name || 'User'} & Start AI Chat`}
            </button>

            <button
              className="btn"
              style={{ width: '100%', marginTop: 10, padding: '11px 16px' }}
              disabled={!selectedUser || busy}
              onClick={handleSpawnCrowd}
              title="Drops 5 people in the same room at once: tests 1-on-1 Busy Lock, Crowd Stage-1 Silencing & Fair Queue"
            >
              Simulate Crowded Room (Drop 5 People Within 100m)
            </button>
          </div>
        </section>

        {/* RIGHT COLUMN: Live AI Conversations & Match Inspector */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">3. Live AI Flirt &amp; Photo-Reveal Inspector</h2>
              <div className="subtle">
                Watch AI versions of both users talk in real time, inspect matched &amp; non-compatible chats, and simulate tap-in
              </div>
            </div>
            <div className="segmented">
              <button
                className={statusFilter === 'all' ? 'active' : ''}
                onClick={() => setStatusFilter('all')}
              >
                All ({encounters.length})
              </button>
              <button
                className={statusFilter === 'matched' ? 'active' : ''}
                onClick={() => setStatusFilter('matched')}
              >
                Matched ({encounters.filter((e) => e.status === 'matched').length})
              </button>
              <button
                className={statusFilter === 'unmatched' ? 'active' : ''}
                onClick={() => setStatusFilter('unmatched')}
              >
                Non-Compatible ({encounters.filter((e) => e.status === 'unmatched').length})
              </button>
            </div>
          </div>

          {encounters.length === 0 ? (
            <div style={{ padding: '80px 20px', textAlign: 'center' }}>
              <p className="subtle">
                No proximity encounters yet. Spawn a nearby persona on the left to watch their AIs meet!
              </p>
            </div>
          ) : (
            <div className="encounter-grid">
              <div className="encounter-list">
                {encounters
                  .filter((enc) =>
                    statusFilter === 'all' ? true : enc.status === statusFilter
                  )
                  .map((enc) => {
                  const nameA = enc.user_a?.name || 'User A';
                  const nameB = enc.user_b?.name || 'User B';
                  return (
                    <button
                      key={enc.id}
                      className={`encounter-item ${selectedEncounter?.id === enc.id ? 'selected' : ''}`}
                      onClick={() => setSelectedEncounterId(enc.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>
                          {nameA} &times; {nameB}
                        </strong>
                        <span className={`badge ${enc.status}`}>{enc.status.replace('_', ' ')}</span>
                      </div>
                      <div className="subtle" style={{ marginTop: 6 }}>
                        {Math.round(enc.distance_meters)}m apart &middot; {enc.messages.length} msgs
                        {enc.final_score != null
                          ? ` · Score ${enc.final_score}`
                          : enc.midpoint_score != null
                          ? ` · Mid ${enc.midpoint_score}`
                          : ''}
                      </div>
                      <div className="subtle" style={{ marginTop: 4, fontSize: 11.5 }}>
                        Photos: {enc.photos_unblurred ? '🔓 Unblurred' : '🔒 Blurred (Waiting mutual tap-in)'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedEncounter && (
                <div className="chat-box">
                  <div className="chat-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {selectedEncounter.user_a && (
                        <img
                          src={selectedEncounter.user_a.avatar_url}
                          alt={selectedEncounter.user_a.name}
                          className={`avatar-mini ${selectedEncounter.photos_unblurred ? '' : 'blurred'}`}
                        />
                      )}
                      {selectedEncounter.user_b && (
                        <img
                          src={selectedEncounter.user_b.avatar_url}
                          alt={selectedEncounter.user_b.name}
                          className={`avatar-mini ${selectedEncounter.photos_unblurred ? '' : 'blurred'}`}
                        />
                      )}
                      <div>
                        <div style={{ fontWeight: 600 }}>
                          {selectedEncounter.user_a?.name} &amp; {selectedEncounter.user_b?.name} (
                          {Math.round(selectedEncounter.distance_meters)}m)
                        </div>
                        <div className="subtle">
                          <span className={`badge ${selectedEncounter.status}`}>
                            {selectedEncounter.status}
                          </span>{' '}
                          {selectedEncounter.photos_unblurred
                            ? 'Both tapped in · Photos unblurred!'
                            : 'Photos blurred until both tap in'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {selectedEncounter.status === 'matched' && !selectedEncounter.user_a_tapped_in && (
                        <button
                          className="btn btn-mint"
                          onClick={() => handleTapIn(selectedEncounter.id, selectedEncounter.user_a_id)}
                        >
                          Tap In as {selectedEncounter.user_a?.name}
                        </button>
                      )}
                      {selectedEncounter.status === 'matched' && !selectedEncounter.user_b_tapped_in && (
                        <button
                          className="btn btn-mint"
                          onClick={() => handleTapIn(selectedEncounter.id, selectedEncounter.user_b_id)}
                        >
                          Tap In as {selectedEncounter.user_b?.name}
                        </button>
                      )}
                      <button
                        className="btn-ghost"
                        onClick={() => handleDeleteEncounter(selectedEncounter.id)}
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  <div className="chat-messages">
                    {selectedEncounter.messages.map((m, idx) => {
                      const isA = m.sender_user_id === selectedEncounter.user_a_id;
                      const speakerName = isA
                        ? selectedEncounter.user_a?.name
                        : selectedEncounter.user_b?.name;
                      const prev = selectedEncounter.messages[idx - 1];
                      const showTakeoverDivider =
                        m.sender_type === 'human' && (!prev || prev.sender_type === 'ai');

                      return (
                        <React.Fragment key={m.id}>
                          {showTakeoverDivider && (
                            <div className="divider-line">
                              — We talked before we met each other · Real humans chatting now —
                            </div>
                          )}
                          <div className={`msg-row ${isA ? 'left' : 'right'}`}>
                            <div className="msg-meta">
                              {m.sender_type === 'ai'
                                ? `${speakerName} · AI (Turn ${m.turn_number})`
                                : `${speakerName} (Human)`}
                            </div>
                            <div className={`msg-bubble ${m.sender_type}`}>{m.content}</div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {(selectedEncounter.chemistry_summary || selectedEncounter.judge_notes) && (
                    <div className="judge-box">
                      <div>
                        <strong>Chemistry Judge</strong>{' '}
                        {selectedEncounter.midpoint_score != null &&
                          `· Midpoint: ${selectedEncounter.midpoint_score}/100 `}
                        {selectedEncounter.final_score != null &&
                          `· Final: ${selectedEncounter.final_score}/100`}
                      </div>
                      {selectedEncounter.chemistry_summary && (
                        <div style={{ color: 'var(--amber)', marginTop: 4 }}>
                          “{selectedEncounter.chemistry_summary}”
                        </div>
                      )}
                      {selectedEncounter.judge_notes && (
                        <div className="subtle" style={{ marginTop: 4 }}>
                          {selectedEncounter.judge_notes}
                        </div>
                      )}
                    </div>
                  )}

                  {selectedEncounter.status === 'matched' && (
                    <form className="chat-footer" onSubmit={handleSendHumanMessage}>
                      <select
                        className="select"
                        style={{ width: 175 }}
                        value={replyAsUserId}
                        onChange={(e) => setReplyAsUserId(e.target.value)}
                      >
                        <option value={selectedEncounter.user_a_id}>
                          As {selectedEncounter.user_a?.name}
                        </option>
                        <option value={selectedEncounter.user_b_id}>
                          As {selectedEncounter.user_b?.name}
                        </option>
                      </select>
                      <input
                        className="input"
                        style={{ flex: 1, minWidth: 200 }}
                        disabled={!selectedEncounter.photos_unblurred}
                        placeholder={
                          selectedEncounter.photos_unblurred
                            ? 'Send a real human message to test mobile live chat...'
                            : 'Click "Tap In" for both users above to unblur photos & unlock human chat'
                        }
                        value={botReplyText}
                        onChange={(e) => setBotReplyText(e.target.value)}
                      />
                      <button
                        className="btn btn-primary"
                        type="submit"
                        disabled={!selectedEncounter.photos_unblurred || !botReplyText.trim()}
                      >
                        Send
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
