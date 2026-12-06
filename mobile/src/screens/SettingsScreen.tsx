import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api, getApiBase, setApiBase } from '../api';
import { CatalogSearchPicker } from '../components/CatalogSearchPicker';
import { ChipInputGroup } from '../components/ChipInputGroup';
import {
  AiOrbitIcon,
  BookOpenIcon,
  ChatVoiceIcon,
  CheckIcon,
  CoffeeCupIcon,
  GlobeCompassIcon,
  LogOutIcon,
  MusicNoteIcon,
  ProfileSlidersIcon,
  ServerCloudIcon,
  SparksIcon,
  StoryRingSvg,
} from '../components/Icons';
import {
  CultureAtlasIllustration,
  SoundwaveVinylIllustration,
  VoicePersonaIllustration,
} from '../components/Illustrations';
import { PhotoPickerRow } from '../components/PhotoPickerRow';
import { ScalePressable } from '../components/ScalePressable';
import { SpotifyPlaylistInput } from '../components/SpotifyPlaylistInput';
import { CANDID_PORTRAITS, palette, radii, shadows } from '../theme';
import { SpotifyPlaylistItem, UserProfile } from '../types';

export type SettingsTabKey =
  | 'basics'
  | 'music'
  | 'culture'
  | 'places'
  | 'vibe'
  | 'account';

interface Props {
  user: UserProfile;
  initialTab?: SettingsTabKey;
  onUpdated: (updated: UserProfile) => void;
  onSignOut: () => void;
}

const TABS: { key: SettingsTabKey; label: string }[] = [
  { key: 'basics', label: 'Basics' },
  { key: 'music', label: 'Music' },
  { key: 'culture', label: 'Books & Film' },
  { key: 'places', label: 'Places' },
  { key: 'vibe', label: 'Voice & Vibe' },
  { key: 'account', label: 'Your AI' },
];

const GOALS = [
  'Long-term / marriage',
  'Something real',
  'Flirty connection',
  'Open to see',
];

const VOICE_PERSONAS = [
  {
    title: 'Playful & lowercase',
    sample: '“wait no way lol i literally had that on repeat”',
    value: 'casual lowercase, short witty replies, playful dry humor',
  },
  {
    title: 'Warm & curious',
    sample: '“okay wait tell me everything, how did you find it?”',
    value: 'warm, expressive, curious questions, zero dry replies',
  },
  {
    title: 'Flirty banter',
    sample: '“bold take tbh… you might have to prove that over coffee”',
    value: 'flirty teasing, quick banter, confident & direct',
  },
  {
    title: 'Calm & poetic',
    sample: '“honestly rainy window seats and a good book beat everything”',
    value: 'calm, thoughtful, poetic details once comfortable',
  },
];

const TRAIT_SUGGESTIONS = [
  'Introvert at first, warm fast',
  'Outgoing & spontaneous',
  'Night owl',
  'Early riser',
  'Playful sarcastic',
  'Hopeless romantic',
  'Deep 2am talks',
  'Calm listener',
];

const HOBBY_SUGGESTIONS = [
  'Coffee shop regular',
  'Bookstore hopping',
  'Analog photography',
  'Cooking late dinner',
  'Gym / running',
  'Live music & vinyl',
  'Solo travel',
  'Cinema nights',
];

const LOVE_SUGGESTIONS = [
  'rainy window seats',
  'late-night diners',
  'warm sourdough',
  'handwritten notes',
  '35mm film grain',
  'ferry rides at dusk',
];

const HATE_SUGGESTIONS = [
  'speakerphone calls in cafés',
  'LinkedIn hustle talk',
  'lukewarm coffee',
  'one-word replies',
  'slow sidewalk blockers',
  'people rude to waiters',
];

export const SettingsScreen: React.FC<Props> = ({
  user,
  initialTab = 'basics',
  onUpdated,
  onSignOut,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTabKey>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  // Basics
  const [name, setName] = useState(user.name || '');
  const [age, setAge] = useState(String(user.age || 25));
  const [gender, setGender] = useState(user.gender || 'man');
  const [interestedIn, setInterestedIn] = useState<string[]>(
    user.interested_in?.length ? user.interested_in : ['everyone']
  );
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url || '');
  const [occupation, setOccupation] = useState(user.occupation || '');
  const [cityLiving, setCityLiving] = useState<string[]>(
    user.city_living ? [user.city_living] : []
  );
  const [goal, setGoal] = useState(
    user.relationship_goal || 'Something real'
  );
  const [languages, setLanguages] = useState<string[]>(user.languages || []);
  const [minAgePref, setMinAgePref] = useState(
    String(user.min_age_pref ?? 18)
  );
  const [maxAgePref, setMaxAgePref] = useState(
    String(user.max_age_pref ?? 40)
  );

  // Music & Spotify
  const [playlists, setPlaylists] = useState<SpotifyPlaylistItem[]>(
    user.spotify_playlists || []
  );
  const [music, setMusic] = useState<string[]>(user.music || []);

  // Books & Film
  const [books, setBooks] = useState<string[]>(user.books || []);
  const [movies, setMovies] = useState<string[]>(user.movies || []);

  // Places
  const [places, setPlaces] = useState<string[]>(user.places || []);
  const [countries, setCountries] = useState<string[]>(user.countries || []);

  // Voice & Vibe
  const [textingStyle, setTextingStyle] = useState(user.texting_style || '');
  const [sampleHeadphones, setSampleHeadphones] = useState(
    user.voice_samples?.headphones_reply || ''
  );
  const [sampleTease, setSampleTease] = useState(
    user.voice_samples?.tease_reply || ''
  );
  const [sampleCoffee, setSampleCoffee] = useState(
    user.voice_samples?.coffee_invite || ''
  );
  const [currentObsession, setCurrentObsession] = useState(
    user.current_obsession || ''
  );
  const [cafeOrder, setCafeOrder] = useState(
    user.lifestyle?.cafe_order || ''
  );
  const [socialBattery, setSocialBattery] = useState(
    user.lifestyle?.social_battery || ''
  );
  const [personalityTraits, setPersonalityTraits] = useState<string[]>(
    user.personality_traits || []
  );
  const [hobbies, setHobbies] = useState<string[]>(user.hobbies || []);
  const [loves, setLoves] = useState<string[]>(user.loves || []);
  const [hates, setHates] = useState<string[]>(user.hates || []);
  const [hotTake, setHotTake] = useState(user.hot_take || '');
  const [idealSunday, setIdealSunday] = useState(user.ideal_sunday || '');
  const [bioVibe, setBioVibe] = useState(user.bio_vibe || '');
  const [extraNotes, setExtraNotes] = useState(user.extra_notes || '');

  // Server URL
  const [serverUrl, setServerUrl] = useState(getApiBase());
  const [serverSaved, setServerSaved] = useState(false);

  const isDirty = useMemo(() => {
    const snapCurrent = JSON.stringify({
      name: name.trim(),
      age: parseInt(age, 10) || 25,
      gender,
      interestedIn,
      avatarUrl,
      occupation: occupation.trim(),
      city: cityLiving[0] || '',
      goal,
      languages,
      minAge: parseInt(minAgePref, 10) || 18,
      maxAge: parseInt(maxAgePref, 10) || 40,
      playlists,
      music,
      books,
      movies,
      places,
      countries,
      textingStyle: textingStyle.trim(),
      sampleHeadphones: sampleHeadphones.trim(),
      sampleTease: sampleTease.trim(),
      sampleCoffee: sampleCoffee.trim(),
      currentObsession: currentObsession.trim(),
      cafeOrder: cafeOrder.trim(),
      socialBattery,
      personalityTraits,
      hobbies,
      loves,
      hates,
      hotTake: hotTake.trim(),
      idealSunday: idealSunday.trim(),
      bioVibe: bioVibe.trim(),
      extraNotes: extraNotes.trim(),
    });
    const snapOrig = JSON.stringify({
      name: user.name || '',
      age: user.age || 25,
      gender: user.gender || 'man',
      interestedIn: user.interested_in?.length
        ? user.interested_in
        : ['everyone'],
      avatarUrl: user.avatar_url || '',
      occupation: user.occupation || '',
      city: user.city_living || '',
      goal: user.relationship_goal || 'Something real',
      languages: user.languages || [],
      minAge: user.min_age_pref ?? 18,
      maxAge: user.max_age_pref ?? 40,
      playlists: user.spotify_playlists || [],
      music: user.music || [],
      books: user.books || [],
      movies: user.movies || [],
      places: user.places || [],
      countries: user.countries || [],
      textingStyle: user.texting_style || '',
      sampleHeadphones: user.voice_samples?.headphones_reply || '',
      sampleTease: user.voice_samples?.tease_reply || '',
      sampleCoffee: user.voice_samples?.coffee_invite || '',
      currentObsession: user.current_obsession || '',
      cafeOrder: user.lifestyle?.cafe_order || '',
      socialBattery: user.lifestyle?.social_battery || '',
      personalityTraits: user.personality_traits || [],
      hobbies: user.hobbies || [],
      loves: user.loves || [],
      hates: user.hates || [],
      hotTake: user.hot_take || '',
      idealSunday: user.ideal_sunday || '',
      bioVibe: user.bio_vibe || '',
      extraNotes: user.extra_notes || '',
    });
    return snapCurrent !== snapOrig;
  }, [
    age,
    avatarUrl,
    bioVibe,
    books,
    cityLiving,
    countries,
    extraNotes,
    gender,
    goal,
    hates,
    hobbies,
    hotTake,
    idealSunday,
    interestedIn,
    languages,
    loves,
    movies,
    music,
    name,
    occupation,
    cafeOrder,
    currentObsession,
    maxAgePref,
    minAgePref,
    sampleCoffee,
    sampleHeadphones,
    sampleTease,
    socialBattery,
    personalityTraits,
    places,
    playlists,
    textingStyle,
    user,
  ]);

  const handleSave = async () => {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      const updated = await api.updateUser(user.id, {
        name: name.trim(),
        age: parseInt(age, 10) || 25,
        gender,
        interested_in: interestedIn,
        avatar_url: avatarUrl,
        occupation: occupation.trim(),
        city_living: cityLiving[0] || '',
        relationship_goal: goal,
        languages,
        min_age_pref: parseInt(minAgePref, 10) || 18,
        max_age_pref: parseInt(maxAgePref, 10) || 40,
        spotify_playlists: playlists,
        music,
        books,
        movies,
        places,
        countries,
        texting_style: textingStyle.trim(),
        voice_samples: {
          ...(sampleHeadphones.trim()
            ? { headphones_reply: sampleHeadphones.trim() }
            : {}),
          ...(sampleTease.trim() ? { tease_reply: sampleTease.trim() } : {}),
          ...(sampleCoffee.trim()
            ? { coffee_invite: sampleCoffee.trim() }
            : {}),
        },
        lifestyle: {
          ...(user.lifestyle || {}),
          ...(cafeOrder.trim() ? { cafe_order: cafeOrder.trim() } : {}),
          ...(socialBattery ? { social_battery: socialBattery } : {}),
        },
        current_obsession: currentObsession.trim(),
        personality_traits: personalityTraits,
        hobbies,
        loves,
        hates,
        hot_take: hotTake.trim(),
        ideal_sunday: idealSunday.trim(),
        bio_vibe: bioVibe.trim(),
        extra_notes: extraNotes.trim(),
        regenerate_persona: true,
      });
      onUpdated(updated);
      setSavedBanner(true);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      }
      setTimeout(() => setSavedBanner(false), 2400);
    } catch (err) {
      console.warn('Settings save error:', err);
    } finally {
      setSaving(false);
    }
  };

  const renderTabIcon = (key: SettingsTabKey, color: string) => {
    switch (key) {
      case 'basics':
        return <ProfileSlidersIcon color={color} size={15} />;
      case 'music':
        return <MusicNoteIcon color={color} size={15} />;
      case 'culture':
        return <BookOpenIcon color={color} size={15} />;
      case 'places':
        return <GlobeCompassIcon color={color} size={15} />;
      case 'vibe':
        return <ChatVoiceIcon color={color} size={15} />;
      case 'account':
        return <AiOrbitIcon color={color} size={15} />;
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Editorial Top Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Settings</Text>
          <Text style={styles.headerSub}>
            Curate everything that shapes your AI
          </Text>
        </View>

        <ScalePressable
          haptic="medium"
          disabled={saving || (!isDirty && !savedBanner)}
          style={[
            styles.savePill,
            isDirty
              ? [styles.savePillDirty, shadows.primaryBtn]
              : savedBanner
              ? styles.savePillSaved
              : styles.savePillIdle,
          ]}
          onPress={handleSave}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              {savedBanner && <CheckIcon color={palette.mint} size={14} />}
              <Text
                style={[
                  styles.savePillText,
                  isDirty && { color: '#FFFFFF' },
                  savedBanner && { color: palette.mint },
                ]}
              >
                {savedBanner ? 'Saved' : isDirty ? 'Save' : 'Up to date'}
              </Text>
            </View>
          )}
        </ScalePressable>
      </View>

      {/* Icon-Enhanced Horizontal Topic Tabs */}
      <View style={styles.tabBarContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBarScroll}
        >
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <ScalePressable
                key={t.key}
                style={[
                  styles.tabPill,
                  active && styles.tabPillActive,
                  active && shadows.primaryBtn,
                ]}
                onPress={() => setActiveTab(t.key)}
              >
                {renderTabIcon(
                  t.key,
                  active ? '#FFFFFF' : palette.primary
                )}
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t.label}
                </Text>
              </ScalePressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Active Topic Content */}
      <ScrollView
        style={styles.scrollFlex}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentScroll}
      >
        {activeTab === 'basics' && (
          <View>
            <PhotoPickerRow avatarUrl={avatarUrl} onChange={setAvatarUrl} />

            <View style={[styles.groupCard, shadows.card]}>
              <View style={styles.row2}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.fieldLabel}>First name</Text>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Your name"
                    placeholderTextColor={palette.textMuted}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Age</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    value={age}
                    onChangeText={setAge}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Work, study or craft</Text>
              <TextInput
                style={[styles.input, { marginBottom: 0 }]}
                placeholder="e.g. Software founder, Architect, Designer..."
                placeholderTextColor={palette.textMuted}
                value={occupation}
                onChangeText={setOccupation}
              />
            </View>

            <View style={[styles.groupCard, shadows.card]}>
              <CatalogSearchPicker
                label="City you live in"
                category="city"
                placeholder="Search your city..."
                selected={cityLiving}
                onChange={setCityLiving}
                singleSelect
              />

              <CatalogSearchPicker
                label="Languages you speak"
                category="language"
                placeholder="Search languages..."
                selected={languages}
                onChange={setLanguages}
              />
            </View>

            <View style={[styles.groupCard, shadows.card]}>
              <Text style={styles.fieldLabel}>I am</Text>
              <View style={styles.segmentedRow}>
                {[
                  { label: 'Woman', val: 'woman' },
                  { label: 'Man', val: 'man' },
                  { label: 'Non-binary', val: 'nonbinary' },
                ].map((g) => {
                  const active = gender === g.val;
                  return (
                    <ScalePressable
                      key={g.val}
                      style={[
                        styles.segmentBtn,
                        active && styles.segmentBtnActive,
                        active && shadows.primaryBtn,
                      ]}
                      onPress={() => setGender(g.val)}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          active && styles.segmentTextActive,
                        ]}
                      >
                        {g.label}
                      </Text>
                    </ScalePressable>
                  );
                })}
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
                Open to meeting
              </Text>
              <View style={styles.segmentedRow}>
                {[
                  { label: 'Everyone', val: ['everyone'] },
                  { label: 'Women', val: ['woman'] },
                  { label: 'Men', val: ['man'] },
                ].map((opt) => {
                  const active = interestedIn[0] === opt.val[0];
                  return (
                    <ScalePressable
                      key={opt.label}
                      style={[
                        styles.segmentBtn,
                        active && styles.segmentBtnActive,
                        active && shadows.primaryBtn,
                      ]}
                      onPress={() => setInterestedIn(opt.val)}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          active && styles.segmentTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </ScalePressable>
                  );
                })}
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
                Preferred age range
              </Text>
              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    placeholder="Min (18)"
                    placeholderTextColor={palette.textMuted}
                    value={minAgePref}
                    onChangeText={setMinAgePref}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    placeholder="Max (40)"
                    placeholderTextColor={palette.textMuted}
                    value={maxAgePref}
                    onChangeText={setMaxAgePref}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Looking for</Text>
              <View style={styles.chipWrap}>
                {GOALS.map((g) => {
                  const active = goal === g;
                  return (
                    <ScalePressable
                      key={g}
                      style={[
                        styles.chip,
                        active && styles.chipActive,
                        active && shadows.primaryBtn,
                      ]}
                      onPress={() => setGoal(g)}
                    >
                      {active && <CheckIcon color="#FFFFFF" size={13} />}
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {g}
                      </Text>
                    </ScalePressable>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {activeTab === 'music' && (
          <View>
            <View style={styles.illustratedBanner}>
              <SoundwaveVinylIllustration />
            </View>

            <SpotifyPlaylistInput
              playlists={playlists}
              onChange={setPlaylists}
            />

            <View style={[styles.groupCard, shadows.card]}>
              <CatalogSearchPicker
                label="Favorite songs & artists"
                helper="Search any song or artist from the live catalog."
                category="music"
                placeholder="Search songs or artists (e.g. Radiohead, Sade)..."
                selected={music}
                onChange={setMusic}
              />
            </View>
          </View>
        )}

        {activeTab === 'culture' && (
          <View>
            <View style={styles.illustratedBanner}>
              <CultureAtlasIllustration />
            </View>

            <View style={[styles.groupCard, shadows.card]}>
              <CatalogSearchPicker
                label="Books & authors you love"
                category="book"
                placeholder="Search books or authors (e.g. Murakami, Dostoevsky)..."
                selected={books}
                onChange={setBooks}
              />

              <CatalogSearchPicker
                label="Movies & series you rewatch"
                category="movie"
                placeholder="Search movies or shows (e.g. Interstellar, Before Sunrise)..."
                selected={movies}
                onChange={setMovies}
              />
            </View>
          </View>
        )}

        {activeTab === 'places' && (
          <View>
            <View style={styles.illustratedBanner}>
              <CultureAtlasIllustration />
            </View>

            <View style={[styles.groupCard, shadows.card]}>
              <CatalogSearchPicker
                label="Favorite cities"
                category="city"
                placeholder="Search cities (e.g. Lisbon, Kyoto, Rome, Baku)..."
                selected={places}
                onChange={setPlaces}
              />

              <CatalogSearchPicker
                label="Countries on your map"
                category="country"
                placeholder="Search countries..."
                selected={countries}
                onChange={setCountries}
              />
            </View>
          </View>
        )}

        {activeTab === 'vibe' && (
          <View>
            <View style={styles.illustratedBanner}>
              <VoicePersonaIllustration />
            </View>

            <Text style={styles.sectionHeaderLabel}>Texting energy</Text>
            <View style={styles.voiceGrid}>
              {VOICE_PERSONAS.map((vp) => {
                const active = textingStyle === vp.value;
                return (
                  <ScalePressable
                    key={vp.title}
                    style={[
                      styles.voiceCard,
                      active && styles.voiceCardActive,
                      active && shadows.primaryBtn,
                    ]}
                    onPress={() => setTextingStyle(vp.value)}
                  >
                    <View style={styles.voiceCardHeader}>
                      <ChatVoiceIcon
                        color={active ? '#FFFFFF' : palette.primary}
                        size={16}
                      />
                      <Text
                        style={[
                          styles.voiceCardTitle,
                          active && { color: '#FFFFFF' },
                        ]}
                      >
                        {vp.title}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.voiceCardSample,
                        active && { color: 'rgba(255,255,255,0.88)' },
                      ]}
                    >
                      {vp.sample}
                    </Text>
                  </ScalePressable>
                );
              })}
            </View>

            <TextInput
              style={[styles.input, { backgroundColor: '#FFFFFF' }]}
              placeholder="Or describe your exact texting rhythm & slang..."
              placeholderTextColor={palette.textMuted}
              value={textingStyle}
              onChangeText={setTextingStyle}
            />

            {/* Chat-Bubble 3-Message Voice Calibration */}
            <View style={[styles.voiceCalibrationCard, shadows.card]}>
              <Text style={styles.voiceCardHeading}>
                3-Message Voice Calibration
              </Text>
              <Text style={styles.voiceCardSub}>
                Reply in 1 short line exactly how YOU text in real life:
              </Text>

              <View style={styles.incomingBubble}>
                <Text style={styles.incomingBubbleText}>
                  “wait what’s in your headphones rn 👀”
                </Text>
              </View>
              <TextInput
                style={styles.outgoingReplyInput}
                placeholder="e.g. radiohead lol needed to zone out, wbu?"
                placeholderTextColor={palette.textMuted}
                value={sampleHeadphones}
                onChangeText={setSampleHeadphones}
              />

              <View style={styles.incomingBubble}>
                <Text style={styles.incomingBubbleText}>
                  “this week is actually a movie omg”
                </Text>
              </View>
              <TextInput
                style={styles.outgoingReplyInput}
                placeholder="e.g. lmaoo okay relax it's not that deep 😭"
                placeholderTextColor={palette.textMuted}
                value={sampleTease}
                onChangeText={setSampleTease}
              />

              <View style={styles.incomingBubble}>
                <Text style={styles.incomingBubbleText}>
                  “we’re literally on the same street”
                </Text>
              </View>
              <TextInput
                style={[styles.outgoingReplyInput, { marginBottom: 0 }]}
                placeholder="e.g. wait let's grab espresso around here rn"
                placeholderTextColor={palette.textMuted}
                value={sampleCoffee}
                onChangeText={setSampleCoffee}
              />
            </View>

            <View style={[styles.groupCard, shadows.card]}>
              <ChipInputGroup
                label="Hobbies & rituals"
                icon={<CoffeeCupIcon color={palette.primary} size={16} />}
                suggestions={HOBBY_SUGGESTIONS}
                selected={hobbies}
                onChange={setHobbies}
                placeholder="Add a hobby..."
              />

              <ChipInputGroup
                label="Personality & social energy"
                icon={<SparksIcon color={palette.primary} size={16} />}
                suggestions={TRAIT_SUGGESTIONS}
                selected={personalityTraits}
                onChange={setPersonalityTraits}
                placeholder="Add a trait..."
              />

              <ChipInputGroup
                label="Green flags you adore"
                suggestions={LOVE_SUGGESTIONS}
                selected={loves}
                onChange={setLoves}
                placeholder="Add something you love..."
              />

              <ChipInputGroup
                label="Instant pet peeves"
                suggestions={HATE_SUGGESTIONS}
                selected={hates}
                onChange={setHates}
                placeholder="Add a pet peeve..."
              />
            </View>

            <View style={[styles.groupCard, shadows.card]}>
              <Text style={styles.fieldLabel}>Current obsession</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Building a mobile startup & learning analog film..."
                placeholderTextColor={palette.textMuted}
                value={currentObsession}
                onChangeText={setCurrentObsession}
              />

              <Text style={styles.fieldLabel}>Go-to café order</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Double espresso, iced oat latte, black tea..."
                placeholderTextColor={palette.textMuted}
                value={cafeOrder}
                onChangeText={setCafeOrder}
              />

              <Text style={styles.fieldLabel}>Social battery</Text>
              <View style={styles.chipWrap}>
                {[
                  '1-on-1 deep talks > big crowds',
                  'Balanced — cozy nights & fun outings',
                  'Always out & spontaneous',
                ].map((sb) => {
                  const active = socialBattery === sb;
                  return (
                    <ScalePressable
                      key={sb}
                      style={[
                        styles.chip,
                        active && styles.chipActive,
                        active && shadows.primaryBtn,
                      ]}
                      onPress={() => setSocialBattery(sb)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {sb}
                      </Text>
                    </ScalePressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Playful hot take</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Walking with coffee beats fancy dinners every time"
                placeholderTextColor={palette.textMuted}
                value={hotTake}
                onChangeText={setHotTake}
              />

              <Text style={styles.fieldLabel}>Your ideal Sunday</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Slow espresso, bookstore, rainy evening movie..."
                placeholderTextColor={palette.textMuted}
                value={idealSunday}
                onChangeText={setIdealSunday}
              />

              <Text style={styles.fieldLabel}>Short one-line bio</Text>
              <TextInput
                style={styles.input}
                placeholder="How close friends describe your energy..."
                placeholderTextColor={palette.textMuted}
                value={bioVibe}
                onChangeText={setBioVibe}
              />

              <Text style={styles.fieldLabel}>Extra personal stories</Text>
              <TextInput
                style={[
                  styles.input,
                  { minHeight: 80, textAlignVertical: 'top', marginBottom: 0 },
                ]}
                multiline
                placeholder="Anything else you want your AI version to know..."
                placeholderTextColor={palette.textMuted}
                value={extraNotes}
                onChangeText={setExtraNotes}
              />
            </View>
          </View>
        )}

        {activeTab === 'account' && (
          <View>
            <View style={[styles.aiSummaryCard, shadows.card]}>
              <View style={styles.aiHeaderRow}>
                <View style={styles.aiAvatarRing}>
                  <StoryRingSvg size={64} strokeWidth={2.2} />
                  <Image
                    source={{ uri: avatarUrl || CANDID_PORTRAITS[0] }}
                    style={styles.aiAvatarImg}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.aiSummaryEyebrow}>ACTIVE AI PROFILE</Text>
                  <Text style={styles.aiSummaryName}>
                    {user.persona?.character_name || user.name}
                  </Text>
                </View>
              </View>

              <Text style={styles.aiSummaryTagline}>
                “{user.persona?.tagline || 'Ready to meet someone nearby.'}”
              </Text>

              {user.persona?.voice_style ? (
                <View style={styles.aiDetailBlock}>
                  <Text style={styles.aiDetailLabel}>Texting Voice</Text>
                  <Text style={styles.aiDetailVal}>
                    {user.persona.voice_style}
                  </Text>
                </View>
              ) : null}

              {(user.persona?.conversation_hooks || []).length > 0 && (
                <View style={styles.aiDetailBlock}>
                  <Text style={styles.aiDetailLabel}>Conversation Hooks</Text>
                  <View style={[styles.chipWrap, { marginBottom: 0 }]}>
                    {(user.persona?.conversation_hooks || []).map((h) => (
                      <View key={h} style={styles.hookBadge}>
                        <SparksIcon color={palette.primary} size={12} filled />
                        <Text style={styles.hookBadgeText}>{h}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <ScalePressable
                haptic="medium"
                disabled={saving}
                style={[styles.rebuildBtn, shadows.primaryBtn]}
                onPress={handleSave}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.rebuildBtnText}>
                    Save &amp; Rebuild My AI Now
                  </Text>
                )}
              </ScalePressable>
            </View>

            <View style={[styles.serverCard, shadows.card]}>
              <View style={styles.serverLabelRow}>
                <ServerCloudIcon color={palette.primary} size={16} />
                <Text style={[styles.fieldLabel, { marginBottom: 0 }]}>
                  Backend API Server
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  autoCapitalize="none"
                  value={serverUrl}
                  onChangeText={setServerUrl}
                />
                <ScalePressable
                  style={styles.serverSaveBtn}
                  onPress={async () => {
                    await setApiBase(serverUrl);
                    setServerSaved(true);
                    setTimeout(() => setServerSaved(false), 1800);
                  }}
                >
                  <Text style={styles.serverSaveText}>
                    {serverSaved ? 'Saved' : 'Apply'}
                  </Text>
                </ScalePressable>
              </View>
            </View>

            <ScalePressable style={styles.signOutBtn} onPress={onSignOut}>
              <LogOutIcon color={palette.primary} size={17} />
              <Text style={styles.signOutText}>Switch Account / Sign Out</Text>
            </ScalePressable>
          </View>
        )}

        {isDirty && activeTab !== 'account' && (
          <ScalePressable
            haptic="medium"
            disabled={saving}
            style={[styles.floatingSaveCard, shadows.primaryBtn]}
            onPress={handleSave}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.floatingSaveText}>
                Save Changes &amp; Update My AI
              </Text>
            )}
          </ScalePressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minHeight: 0,
    backgroundColor: palette.bg,
  },
  scrollFlex: {
    flex: 1,
    minHeight: 0,
  },
  header: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
  },
  headerTitle: {
    color: palette.text,
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.65,
  },
  headerSub: {
    color: palette.textSecondary,
    fontSize: 13.5,
    marginTop: 2,
  },
  savePill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.button,
    borderWidth: 1,
  },
  savePillIdle: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
  },
  savePillDirty: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  savePillSaved: {
    backgroundColor: palette.mintSoft,
    borderColor: 'rgba(24, 169, 116, 0.35)',
  },
  savePillText: {
    color: palette.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  tabBarContainer: {
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    paddingBottom: 12,
  },
  tabBarScroll: {
    paddingHorizontal: 24,
    gap: 8,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9.5,
    borderRadius: radii.chip,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  tabPillActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  tabText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextActive: {
    color: palette.textOnPrimary,
    fontWeight: '700',
  },
  contentScroll: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 38,
  },
  illustratedBanner: {
    width: '100%',
    borderRadius: 22,
    backgroundColor: '#FFF8F9',
    borderWidth: 1,
    borderColor: '#FAD4DA',
    paddingVertical: 8,
    marginBottom: 16,
  },
  groupCard: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 16,
    marginBottom: 16,
  },
  row2: {
    flexDirection: 'row',
    gap: 12,
  },
  fieldLabel: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 7,
  },
  sectionHeaderLabel: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  input: {
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: palette.text,
    fontSize: 14.5,
    marginBottom: 12,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10.5,
    borderRadius: radii.chip,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  segmentText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9.5,
    borderRadius: radii.chip,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
  },
  chipActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  chipText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '500',
  },
  chipTextActive: {
    color: palette.textOnPrimary,
    fontWeight: '700',
  },
  voiceGrid: {
    gap: 9,
    marginBottom: 12,
  },
  voiceCard: {
    backgroundColor: palette.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 14,
  },
  voiceCardActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  voiceCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 3,
  },
  voiceCardTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  voiceCardSample: {
    color: palette.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
  },
  voiceCalibrationCard: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: 16,
  },
  voiceCardHeading: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  voiceCardSub: {
    color: palette.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
    marginBottom: 12,
  },
  incomingBubble: {
    alignSelf: 'flex-start',
    backgroundColor: palette.surfaceBlush,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    borderBottomLeftRadius: 4,
    marginBottom: 7,
  },
  incomingBubbleText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '500',
  },
  outgoingReplyInput: {
    backgroundColor: palette.surfaceMuted,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 4,
    color: palette.text,
    fontSize: 13.5,
    marginBottom: 12,
  },
  aiSummaryCard: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: 16,
  },
  aiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  aiAvatarRing: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiAvatarImg: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  aiSummaryEyebrow: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  aiSummaryName: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: 3,
  },
  aiSummaryTagline: {
    color: palette.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 12,
  },
  aiDetailBlock: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  aiDetailLabel: {
    color: palette.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  aiDetailVal: {
    color: palette.textSecondary,
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  hookBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  hookBadgeText: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  rebuildBtn: {
    marginTop: 18,
    height: 52,
    backgroundColor: palette.primary,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rebuildBtnText: {
    color: palette.textOnPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  serverCard: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: 16,
  },
  serverLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  serverSaveBtn: {
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  serverSaveText: {
    color: palette.primary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  signOutBtn: {
    height: 52,
    flexDirection: 'row',
    gap: 8,
    borderRadius: radii.button,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: '#FAD4DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    color: palette.primary,
    fontSize: 14.5,
    fontWeight: '700',
  },
  floatingSaveCard: {
    marginTop: 8,
    height: 56,
    backgroundColor: palette.primary,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingSaveText: {
    color: palette.textOnPrimary,
    fontSize: 15.5,
    fontWeight: '700',
  },
});
