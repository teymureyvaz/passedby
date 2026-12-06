import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, getApiBase, setApiBase } from '../api';
import { CatalogSearchPicker } from '../components/CatalogSearchPicker';
import { ChipInputGroup } from '../components/ChipInputGroup';
import {
  ChatVoiceIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CoffeeCupIcon,
  ServerCloudIcon,
  SparksIcon,
  StoryRingSvg,
} from '../components/Icons';
import {
  AiIcebreakerIllustration,
  CrossingPathsIllustration,
  CultureAtlasIllustration,
  MutualUnblurIllustration,
  SoundwaveVinylIllustration,
  VoicePersonaIllustration,
} from '../components/Illustrations';
import { PassedByLogo } from '../components/PassedByLogo';
import { PhotoPickerRow } from '../components/PhotoPickerRow';
import { ScalePressable } from '../components/ScalePressable';
import { SpotifyPlaylistInput } from '../components/SpotifyPlaylistInput';
import { CANDID_PORTRAITS, palette, radii, shadows } from '../theme';
import { SpotifyPlaylistItem, UserProfile } from '../types';

interface Props {
  onComplete: (user: UserProfile) => void;
}

const WELCOME_SLIDES = [
  {
    key: 'paths',
    title: '“We talked before we met each other...”',
    subtitle:
      'Within 100m, the AI versions of you and someone nearby quietly cross paths and break the ice before you even look up.',
  },
  {
    key: 'icebreaker',
    title: 'Real taste, zero LinkedIn small talk',
    subtitle:
      'Your AI chats in your actual slang—bonding over your Spotify playlists, favorite films, books, cities, and quirks.',
  },
  {
    key: 'unblur',
    title: 'Blurred until you both make it 100%',
    subtitle:
      'Read your starting story first. Photos stay frosted until both of you choose to tap in and say hi for real.',
  },
];

const RELATIONSHIP_GOALS = [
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

const PERSONALITY_TRAITS = [
  'Introvert at first, warm fast',
  'Outgoing & spontaneous',
  'Night owl',
  'Early riser',
  'Playful sarcastic',
  'Hopeless romantic',
  'Deep 2am talks',
  'Calm listener',
];

const HOBBY_CHIPS = [
  'Bookstore hopping',
  'Analog photography',
  'Cooking late dinner',
  'Gym / running',
  'Live music & vinyl',
  'Coffee shop regular',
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

export const OnboardingScreen: React.FC<Props> = ({ onComplete }) => {
  const [step, setStep] = useState<number>(0);
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Progressive disclosure toggles so forms stay simple & clean
  const [showMoreStep1, setShowMoreStep1] = useState(false);
  const [showMoreStep4, setShowMoreStep4] = useState(false);

  // Step 1
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('25');
  const [gender, setGender] = useState('man');
  const [interestedIn, setInterestedIn] = useState<string[]>(['everyone']);
  const [avatarUrl, setAvatarUrl] = useState(CANDID_PORTRAITS[1]);
  const [occupation, setOccupation] = useState('');
  const [cityLiving, setCityLiving] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>(['English']);
  const [relationshipGoal, setRelationshipGoal] = useState('Something real');
  const [minAgePref, setMinAgePref] = useState('20');
  const [maxAgePref, setMaxAgePref] = useState('35');

  // Step 2
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<
    SpotifyPlaylistItem[]
  >([]);
  const [music, setMusic] = useState<string[]>([]);

  // Step 3
  const [books, setBooks] = useState<string[]>([]);
  const [movies, setMovies] = useState<string[]>([]);
  const [places, setPlaces] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);

  // Step 4
  const [textingStyle, setTextingStyle] = useState(VOICE_PERSONAS[0].value);
  const [sampleHeadphones, setSampleHeadphones] = useState('');
  const [sampleTease, setSampleTease] = useState('');
  const [currentObsession, setCurrentObsession] = useState('');
  const [personalityTraits, setPersonalityTraits] = useState<string[]>([
    'Introvert at first, warm fast',
    'Deep 2am talks',
  ]);
  const [hobbies, setHobbies] = useState<string[]>(['Coffee shop regular']);
  const [loves, setLoves] = useState<string[]>(['rainy window seats']);
  const [hates, setHates] = useState<string[]>(['speakerphone calls in cafés']);
  const [hotTake, setHotTake] = useState('');
  const [idealSunday, setIdealSunday] = useState('');
  const [extraNotes, setExtraNotes] = useState('');

  const [createdUser, setCreatedUser] = useState<UserProfile | null>(null);
  const [existingUsers, setExistingUsers] = useState<UserProfile[]>([]);
  const [loginEmail, setLoginEmail] = useState('');

  const [showServerModal, setShowServerModal] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(getApiBase());

  useEffect(() => {
    if (step !== 0) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % WELCOME_SLIDES.length);
    }, 5600);
    return () => clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (step === 6) {
      api
        .listRealUsers()
        .then(setExistingUsers)
        .catch(() => {});
    }
  }, [step]);

  const handleFinishProfile = async () => {
    if (!name.trim()) {
      setError('Tell us your first name first.');
      setStep(1);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const user = await api.createUser({
        name: name.trim(),
        email: email.trim() || null,
        age: parseInt(age, 10) || 25,
        gender,
        interested_in: interestedIn,
        avatar_url: avatarUrl,
        occupation: occupation.trim(),
        city_living: cityLiving[0] || '',
        relationship_goal: relationshipGoal,
        languages,
        min_age_pref: parseInt(minAgePref, 10) || 18,
        max_age_pref: parseInt(maxAgePref, 10) || 45,
        spotify_playlists: spotifyPlaylists,
        music,
        books,
        movies,
        places,
        countries,
        personality_traits: personalityTraits,
        hobbies,
        loves,
        hates,
        texting_style: textingStyle.trim(),
        voice_samples: {
          ...(sampleHeadphones.trim()
            ? { headphones_reply: sampleHeadphones.trim() }
            : {}),
          ...(sampleTease.trim() ? { tease_reply: sampleTease.trim() } : {}),
        },
        current_obsession: currentObsession.trim(),
        hot_take: hotTake.trim(),
        ideal_sunday: idealSunday.trim(),
        extra_notes: extraNotes.trim(),
        is_simulated: false,
      });
      setCreatedUser(user);
      setStep(5);
    } catch (err: any) {
      setError(err.message || 'Could not reach PassedBy backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginEmail = async () => {
    if (!loginEmail.trim()) return;
    setLoading(true);
    setError('');
    try {
      const user = await api.loginByEmail(loginEmail.trim());
      onComplete(user);
    } catch (err: any) {
      setError(err.message || 'Account not found.');
    } finally {
      setLoading(false);
    }
  };

  const renderStepTopBar = (
    stepNum: number,
    subtitle: string,
    prevStep: number,
    skipToStep?: number
  ) => (
    <View style={styles.stepTopWrap}>
      <View style={styles.stepTopRow}>
        <ScalePressable
          style={styles.backSquareBtn}
          onPress={() => setStep(prevStep)}
        >
          <ChevronLeftIcon color={palette.primary} size={20} />
        </ScalePressable>

        <View style={styles.stepIndicatorCol}>
          <Text style={styles.stepEyebrow}>
            Step {stepNum} of 4 · {subtitle}
          </Text>
          <View style={styles.progressTrack}>
            {[1, 2, 3, 4].map((n) => (
              <View
                key={n}
                style={[
                  styles.progressSegment,
                  n <= stepNum && styles.progressSegmentActive,
                ]}
              />
            ))}
          </View>
        </View>

        {skipToStep ? (
          <ScalePressable
            style={styles.skipBtn}
            onPress={() => setStep(skipToStep)}
          >
            <Text style={styles.skipText}>Skip</Text>
          </ScalePressable>
        ) : null}
      </View>
    </View>
  );

  const activeSlide = WELCOME_SLIDES[slideIdx];

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1, minHeight: 0 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* STEP 0: INTERACTIVE ILLUSTRATED WELCOME SHOWCASE */}
        {step === 0 && (
          <View style={styles.welcomeContainer}>
            <View style={styles.topUtilityRow}>
              <PassedByLogo size={34} showWordmark wordmarkSize={19} />
              <ScalePressable
                style={styles.serverIconBtn}
                onPress={() => {
                  setServerUrlInput(getApiBase());
                  setShowServerModal(true);
                }}
              >
                <ServerCloudIcon color={palette.textSecondary} size={17} />
              </ScalePressable>
            </View>

            {/* Tappable Custom Vector Story Stage */}
            <ScalePressable
              scaleTo={0.99}
              haptic="light"
              style={styles.illustrationStage}
              onPress={() =>
                setSlideIdx((prev) => (prev + 1) % WELCOME_SLIDES.length)
              }
            >
              {slideIdx === 0 && <CrossingPathsIllustration />}
              {slideIdx === 1 && <AiIcebreakerIllustration />}
              {slideIdx === 2 && <MutualUnblurIllustration width={276} height={218} />}
            </ScalePressable>

            {/* Editorial Headline, Subtitle & Interactive Dots */}
            <View style={styles.copyCenter}>
              <Text style={styles.heroHeadline}>{activeSlide.title}</Text>
              <Text style={styles.heroSub}>{activeSlide.subtitle}</Text>

              <View style={styles.dotsRow}>
                {WELCOME_SLIDES.map((sl, i) => (
                  <ScalePressable
                    key={sl.key}
                    onPress={() => setSlideIdx(i)}
                    style={[styles.dot, i === slideIdx && styles.dotActive]}
                  >
                    <View />
                  </ScalePressable>
                ))}
              </View>
            </View>

            {/* Primary CTA + Sign In Footer */}
            <View style={styles.welcomeFooter}>
              <ScalePressable
                haptic="medium"
                style={[styles.primaryBtn, shadows.primaryBtn]}
                onPress={() => setStep(1)}
              >
                <Text style={styles.primaryBtnText}>Create an account</Text>
              </ScalePressable>

              <View style={styles.signInRow}>
                <Text style={styles.signInMuted}>Already have an account? </Text>
                <ScalePressable
                  onPress={() => {
                    setError('');
                    setStep(6);
                  }}
                >
                  <Text style={styles.signInAccent}>Sign In</Text>
                </ScalePressable>
              </View>
            </View>
          </View>
        )}

        {/* STEP 1: BASICS (Clean Grouped Cards + Progressive Disclosure) */}
        {step === 1 && (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollPad}
            showsVerticalScrollIndicator={false}
          >
            {renderStepTopBar(1, 'Profile details', 0)}
            <Text style={styles.screenTitle}>Profile details</Text>
            <Text style={styles.screenSub}>
              Start with the essentials—your photo stays frosted until you both
              choose to make it 100%.
            </Text>

            <PhotoPickerRow avatarUrl={avatarUrl} onChange={setAvatarUrl} />

            {/* Core Identity Card */}
            <View style={[styles.groupCard, shadows.card]}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.fieldLabel}>First name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Teymur"
                    placeholderTextColor={palette.textMuted}
                    value={name}
                    onChangeText={setName}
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

              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
                Work, study or craft
              </Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Product founder, Architect, Film student..."
                placeholderTextColor={palette.textMuted}
                value={occupation}
                onChangeText={setOccupation}
              />
            </View>

            {/* Preferences Card */}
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
                      onPress={() => setGender(g.val)}
                      style={[
                        styles.segmentBtn,
                        active && styles.segmentBtnActive,
                        active && shadows.primaryBtn,
                      ]}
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

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                Interested in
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
                      onPress={() => setInterestedIn(opt.val)}
                      style={[
                        styles.segmentBtn,
                        active && styles.segmentBtnActive,
                        active && shadows.primaryBtn,
                      ]}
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

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                Looking for
              </Text>
              <View style={styles.chipWrap}>
                {RELATIONSHIP_GOALS.map((goal) => {
                  const active = relationshipGoal === goal;
                  return (
                    <ScalePressable
                      key={goal}
                      onPress={() => setRelationshipGoal(goal)}
                      style={[
                        styles.chip,
                        active && styles.chipActive,
                        active && shadows.primaryBtn,
                      ]}
                    >
                      {active && <CheckIcon color="#FFFFFF" size={13} />}
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {goal}
                      </Text>
                    </ScalePressable>
                  );
                })}
              </View>
            </View>

            {/* Optional Details Disclosure */}
            <ScalePressable
              style={styles.disclosureHeader}
              onPress={() => setShowMoreStep1((s) => !s)}
            >
              <Text style={styles.disclosureTitle}>
                City, languages, age filter &amp; email
              </Text>
              <View
                style={{
                  transform: [{ rotate: showMoreStep1 ? '180deg' : '0deg' }],
                }}
              >
                <ChevronDownIcon color={palette.primary} size={18} />
              </View>
            </ScalePressable>

            {showMoreStep1 && (
              <View style={[styles.groupCard, shadows.card, { marginTop: 10 }]}>
                <CatalogSearchPicker
                  label="City you live in"
                  category="city"
                  placeholder="Search your city (e.g. Baku, Istanbul, London)..."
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

                <Text style={styles.fieldLabel}>Preferred age range</Text>
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    keyboardType="number-pad"
                    placeholder="Min (20)"
                    placeholderTextColor={palette.textMuted}
                    value={minAgePref}
                    onChangeText={setMinAgePref}
                  />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    keyboardType="number-pad"
                    placeholder="Max (35)"
                    placeholderTextColor={palette.textMuted}
                    value={maxAgePref}
                    onChangeText={setMaxAgePref}
                  />
                </View>

                <Text style={styles.fieldLabel}>Email (optional, for sign-in)</Text>
                <TextInput
                  style={styles.input}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="you@domain.com"
                  placeholderTextColor={palette.textMuted}
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            )}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <ScalePressable
              haptic="medium"
              style={[styles.primaryBtn, shadows.primaryBtn, { marginTop: 22 }]}
              onPress={() => {
                if (!name.trim()) {
                  setError('Please enter your first name.');
                  return;
                }
                setError('');
                setStep(2);
              }}
            >
              <Text style={styles.primaryBtnText}>Continue</Text>
            </ScalePressable>
          </ScrollView>
        )}

        {/* STEP 2: MUSIC & SPOTIFY */}
        {step === 2 && (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollPad}
            showsVerticalScrollIndicator={false}
          >
            {renderStepTopBar(2, 'Soundtrack', 1, 3)}

            <View style={styles.illustratedBanner}>
              <SoundwaveVinylIllustration />
            </View>

            <Text style={styles.screenTitle}>Your soundtrack</Text>
            <Text style={styles.screenSub}>
              Import a Spotify playlist or add favorite artists so your AI
              naturally brings up music you love.
            </Text>

            <SpotifyPlaylistInput
              playlists={spotifyPlaylists}
              onChange={setSpotifyPlaylists}
            />

            <View style={[styles.groupCard, shadows.card]}>
              <CatalogSearchPicker
                label="Favorite songs & artists"
                helper="Search any song or artist from the live catalog."
                category="music"
                placeholder="e.g. Khruangbin, Radiohead, Sade, Tame Impala..."
                selected={music}
                onChange={setMusic}
              />
            </View>

            <ScalePressable
              haptic="medium"
              style={[styles.primaryBtn, shadows.primaryBtn, { marginTop: 12 }]}
              onPress={() => setStep(3)}
            >
              <Text style={styles.primaryBtnText}>Continue</Text>
            </ScalePressable>
          </ScrollView>
        )}

        {/* STEP 3: BOOKS, FILMS & PLACES */}
        {step === 3 && (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollPad}
            showsVerticalScrollIndicator={false}
          >
            {renderStepTopBar(3, 'Stories & places', 2, 4)}

            <View style={styles.illustratedBanner}>
              <CultureAtlasIllustration />
            </View>

            <Text style={styles.screenTitle}>Cultural world</Text>
            <Text style={styles.screenSub}>
              Books, films, and cities that turn a chance 100m encounter into an
              instant spark.
            </Text>

            <View style={[styles.groupCard, shadows.card]}>
              <CatalogSearchPicker
                label="Books & authors"
                category="book"
                placeholder="e.g. Murakami, Dostoevsky, Normal People..."
                selected={books}
                onChange={setBooks}
              />

              <CatalogSearchPicker
                label="Movies & series"
                category="movie"
                placeholder="e.g. Before Sunrise, Interstellar, Past Lives..."
                selected={movies}
                onChange={setMovies}
              />

              <CatalogSearchPicker
                label="Favorite cities"
                category="city"
                placeholder="e.g. Lisbon, Kyoto, Rome, Baku..."
                selected={places}
                onChange={setPlaces}
              />

              <CatalogSearchPicker
                label="Countries on your map"
                category="country"
                placeholder="e.g. Italy, Japan, Portugal..."
                selected={countries}
                onChange={setCountries}
              />
            </View>

            <ScalePressable
              haptic="medium"
              style={[styles.primaryBtn, shadows.primaryBtn, { marginTop: 12 }]}
              onPress={() => setStep(4)}
            >
              <Text style={styles.primaryBtnText}>Continue</Text>
            </ScalePressable>
          </ScrollView>
        )}

        {/* STEP 4: VOICE & PASSIONS */}
        {step === 4 && (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollPad}
            showsVerticalScrollIndicator={false}
          >
            {renderStepTopBar(4, 'Voice & passions', 3)}

            <View style={styles.illustratedBanner}>
              <VoicePersonaIllustration />
            </View>

            <Text style={styles.screenTitle}>Your voice &amp; vibe</Text>
            <Text style={styles.screenSub}>
              Choose how the AI version of you texts, then pick the passions and
              green flags you care about.
            </Text>

            {/* Scannable Voice Persona Cards */}
            <Text style={styles.sectionHeaderLabel}>Texting energy</Text>
            <View style={styles.voiceGrid}>
              {VOICE_PERSONAS.map((vp) => {
                const active = textingStyle === vp.value;
                return (
                  <ScalePressable
                    key={vp.title}
                    onPress={() => setTextingStyle(vp.value)}
                    style={[
                      styles.voiceCard,
                      active && styles.voiceCardActive,
                      active && shadows.primaryBtn,
                    ]}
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

            {/* Interactive Chat-Bubble Voice Calibration */}
            <View style={[styles.chatCalibrationCard, shadows.card]}>
              <Text style={styles.calibrationTitle}>
                Clone your exact slang (optional)
              </Text>
              <View style={styles.incomingPromptBubble}>
                <Text style={styles.incomingPromptText}>
                  “wait what’s in your headphones rn 👀”
                </Text>
              </View>
              <TextInput
                style={styles.outgoingReplyInput}
                placeholder="Type how YOU would reply in 1 line..."
                placeholderTextColor={palette.textMuted}
                value={sampleHeadphones}
                onChangeText={setSampleHeadphones}
              />
            </View>

            {/* Passions & Quirks Card */}
            <View style={[styles.groupCard, shadows.card]}>
              <ChipInputGroup
                label="Passions & rituals"
                icon={<CoffeeCupIcon color={palette.primary} size={16} />}
                suggestions={HOBBY_CHIPS}
                selected={hobbies}
                onChange={setHobbies}
                placeholder="Add a passion..."
              />

              <ChipInputGroup
                label="Personality energy"
                icon={<SparksIcon color={palette.primary} size={16} />}
                suggestions={PERSONALITY_TRAITS}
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

            {/* Progressive Disclosure for Extra Depth */}
            <ScalePressable
              style={styles.disclosureHeader}
              onPress={() => setShowMoreStep4((s) => !s)}
            >
              <Text style={styles.disclosureTitle}>
                Add current obsession, Sunday ritual &amp; hot take
              </Text>
              <View
                style={{
                  transform: [{ rotate: showMoreStep4 ? '180deg' : '0deg' }],
                }}
              >
                <ChevronDownIcon color={palette.primary} size={18} />
              </View>
            </ScalePressable>

            {showMoreStep4 && (
              <View style={[styles.groupCard, shadows.card, { marginTop: 10 }]}>
                <Text style={styles.fieldLabel}>
                  What are you building or obsessed with lately?
                </Text>
                <TextInput
                  style={[styles.input, { marginBottom: 12 }]}
                  placeholder="e.g. Building an app, training for a 10k, film cameras..."
                  placeholderTextColor={palette.textMuted}
                  value={currentObsession}
                  onChangeText={setCurrentObsession}
                />

                <Text style={styles.fieldLabel}>
                  Someone is being dramatic—how do you tease them?
                </Text>
                <TextInput
                  style={[styles.input, { marginBottom: 12 }]}
                  placeholder="e.g. lmaoo relax it's not that deep 😭"
                  placeholderTextColor={palette.textMuted}
                  value={sampleTease}
                  onChangeText={setSampleTease}
                />

                <Text style={styles.fieldLabel}>Playful hot take</Text>
                <TextInput
                  style={[styles.input, { marginBottom: 12 }]}
                  placeholder="e.g. Walking with coffee beats fancy dinners every time"
                  placeholderTextColor={palette.textMuted}
                  value={hotTake}
                  onChangeText={setHotTake}
                />

                <Text style={styles.fieldLabel}>Your ideal Sunday</Text>
                <TextInput
                  style={[styles.input, { marginBottom: 12 }]}
                  placeholder="e.g. Slow espresso, flea market, rainy movie night..."
                  placeholderTextColor={palette.textMuted}
                  value={idealSunday}
                  onChangeText={setIdealSunday}
                />

                <Text style={styles.fieldLabel}>Extra personal notes</Text>
                <TextInput
                  style={[
                    styles.input,
                    { minHeight: 78, textAlignVertical: 'top' },
                  ]}
                  multiline
                  placeholder="Stories, memories, or details you want your AI to know..."
                  placeholderTextColor={palette.textMuted}
                  value={extraNotes}
                  onChangeText={setExtraNotes}
                />
              </View>
            )}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <ScalePressable
              haptic="medium"
              disabled={loading}
              style={[styles.primaryBtn, shadows.primaryBtn, { marginTop: 22 }]}
              onPress={handleFinishProfile}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Finish &amp; Create My AI</Text>
              )}
            </ScalePressable>
          </ScrollView>
        )}

        {/* STEP 5: AI READY */}
        {step === 5 && createdUser && (
          <View style={styles.welcomeContainer}>
            <View style={{ alignItems: 'center', marginTop: 10 }}>
              <Text style={styles.stepEyebrow}>YOU, IN AI · READY</Text>
              <Text
                style={[styles.screenTitle, { textAlign: 'center', marginTop: 6 }]}
              >
                Ready for 100m sparks
              </Text>
            </View>

            <View style={[styles.personaCard, shadows.card]}>
              <View style={styles.personaStoryRing}>
                <StoryRingSvg size={108} strokeWidth={2.8} />
                <Image
                  source={{ uri: createdUser.avatar_url }}
                  style={styles.personaAvatar}
                />
              </View>
              <Text style={styles.personaTitle}>
                {createdUser.persona?.character_name || createdUser.name}
              </Text>
              <Text style={styles.personaTagline}>
                “{createdUser.persona?.tagline}”
              </Text>
              <View style={[styles.chipWrap, { justifyContent: 'center' }]}>
                {(createdUser.persona?.conversation_hooks || [])
                  .slice(0, 4)
                  .map((h) => (
                    <View key={h} style={styles.hookPill}>
                      <SparksIcon color={palette.primary} size={13} filled />
                      <Text style={styles.hookPillText}>{h}</Text>
                    </View>
                  ))}
              </View>
            </View>

            <ScalePressable
              haptic="medium"
              style={[styles.primaryBtn, shadows.primaryBtn, { width: '100%' }]}
              onPress={() => onComplete(createdUser)}
            >
              <Text style={styles.primaryBtnText}>Start Exploring</Text>
            </ScalePressable>
          </View>
        )}

        {/* STEP 6: SIGN IN / RESUME */}
        {step === 6 && (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollPad}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.stepTopRow}>
              <ScalePressable
                style={styles.backSquareBtn}
                onPress={() => setStep(0)}
              >
                <ChevronLeftIcon color={palette.primary} size={20} />
              </ScalePressable>
            </View>

            <Text style={[styles.screenTitle, { marginTop: 18 }]}>Sign in</Text>
            <Text style={styles.screenSub}>
              Resume with your email or tap an existing profile below.
            </Text>

            <View style={[styles.groupCard, shadows.card]}>
              <Text style={styles.fieldLabel}>Email address</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  autoCapitalize="none"
                  placeholder="you@domain.com"
                  placeholderTextColor={palette.textMuted}
                  value={loginEmail}
                  onChangeText={setLoginEmail}
                />
                <ScalePressable
                  style={[
                    styles.primaryBtn,
                    shadows.primaryBtn,
                    { paddingHorizontal: 20 },
                  ]}
                  onPress={handleLoginEmail}
                  disabled={loading}
                >
                  <Text style={styles.primaryBtnText}>Go</Text>
                </ScalePressable>
              </View>
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {existingUsers.length > 0 && (
              <View style={{ marginTop: 10 }}>
                <Text style={styles.sectionHeaderLabel}>Saved profiles</Text>
                <View style={{ gap: 11 }}>
                  {existingUsers.map((u) => (
                    <ScalePressable
                      key={u.id}
                      style={[styles.resumeCard, shadows.card]}
                      onPress={() => onComplete(u)}
                    >
                      <Image
                        source={{ uri: u.avatar_url }}
                        style={styles.resumeAvatar}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.resumeName}>
                          {u.name}, {u.age}
                        </Text>
                        <Text style={styles.resumeSub} numberOfLines={1}>
                          {u.persona?.character_name || u.occupation || 'Ready'}
                        </Text>
                      </View>
                      <ChevronRightIcon color={palette.primary} size={18} />
                    </ScalePressable>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <Modal visible={showServerModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.card]}>
            <Text style={styles.modalTitle}>Backend Server</Text>
            <Text style={styles.helperHint}>
              Auto-configured for Simulator, Browser &amp; Wi-Fi LAN.
            </Text>
            <TextInput
              style={[styles.input, { marginTop: 12 }]}
              autoCapitalize="none"
              value={serverUrlInput}
              onChangeText={setServerUrlInput}
            />
            <View style={styles.modalBtnRow}>
              <ScalePressable
                style={styles.secondaryBtn}
                onPress={() => setShowServerModal(false)}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </ScalePressable>
              <ScalePressable
                style={[styles.primaryBtn, shadows.primaryBtn, { flex: 1 }]}
                onPress={async () => {
                  await setApiBase(serverUrlInput);
                  setShowServerModal(false);
                }}
              >
                <Text style={styles.primaryBtnText}>Save</Text>
              </ScalePressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    minHeight: 0,
    backgroundColor: palette.bg,
  },
  welcomeContainer: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 26,
    paddingVertical: 14,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topUtilityRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  serverIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationStage: {
    width: '100%',
    height: 244,
    borderRadius: 28,
    backgroundColor: '#FFF9FA',
    borderWidth: 1,
    borderColor: '#FCE8EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyCenter: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  heroHeadline: {
    color: palette.primary,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 31,
    letterSpacing: -0.45,
  },
  heroSub: {
    color: palette.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.border,
  },
  dotActive: {
    backgroundColor: palette.primary,
    width: 24,
  },
  welcomeFooter: {
    width: '100%',
    gap: 16,
    paddingBottom: 6,
  },
  signInRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signInMuted: {
    color: palette.textSecondary,
    fontSize: 14,
  },
  signInAccent: {
    color: palette.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  scrollPad: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 46,
  },
  stepTopWrap: {
    marginBottom: 16,
  },
  stepTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backSquareBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.button,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIndicatorCol: {
    flex: 1,
    gap: 7,
  },
  stepEyebrow: {
    color: palette.primary,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: palette.border,
  },
  progressSegmentActive: {
    backgroundColor: palette.primary,
  },
  skipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  skipText: {
    color: palette.primary,
    fontSize: 14,
    fontWeight: '700',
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
  screenTitle: {
    color: palette.text,
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.6,
    lineHeight: 36,
  },
  screenSub: {
    color: palette.textSecondary,
    fontSize: 14,
    lineHeight: 20.5,
    marginTop: 5,
    marginBottom: 18,
  },
  groupCard: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 16,
    marginBottom: 16,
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
  helperHint: {
    color: palette.textSecondary,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  input: {
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.input,
    paddingHorizontal: 15,
    paddingVertical: 12.5,
    color: palette.text,
    fontSize: 14.5,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 11,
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
    fontSize: 13.5,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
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
    fontSize: 13.5,
    fontWeight: '500',
  },
  chipTextActive: {
    color: palette.textOnPrimary,
    fontWeight: '700',
  },
  disclosureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radii.card,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  disclosureTitle: {
    color: palette.primary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  voiceGrid: {
    gap: 10,
    marginBottom: 16,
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
    marginBottom: 4,
  },
  voiceCardTitle: {
    color: palette.text,
    fontSize: 14.5,
    fontWeight: '700',
  },
  voiceCardSample: {
    color: palette.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  chatCalibrationCard: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 16,
    marginBottom: 16,
  },
  calibrationTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  incomingPromptBubble: {
    alignSelf: 'flex-start',
    backgroundColor: palette.surfaceBlush,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    borderBottomRightRadius: 15,
    borderBottomLeftRadius: 4,
    marginBottom: 10,
  },
  incomingPromptText: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '500',
  },
  outgoingReplyInput: {
    backgroundColor: palette.surfaceMuted,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 4,
    color: palette.text,
    fontSize: 14,
  },
  primaryBtn: {
    height: 56,
    backgroundColor: palette.primary,
    paddingHorizontal: 24,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: palette.textOnPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryBtn: {
    height: 56,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 22,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: palette.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  errorText: {
    color: palette.primary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
  },
  personaCard: {
    width: '100%',
    borderRadius: 26,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 28,
    alignItems: 'center',
    gap: 14,
  },
  personaStoryRing: {
    width: 108,
    height: 108,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personaAvatar: {
    position: 'absolute',
    width: 94,
    height: 94,
    borderRadius: 47,
  },
  personaTitle: {
    color: palette.text,
    fontSize: 23,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  personaTagline: {
    color: palette.textSecondary,
    fontSize: 14.5,
    textAlign: 'center',
    lineHeight: 21,
  },
  hookPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  hookPillText: {
    color: palette.primary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 13,
    borderRadius: radii.card,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  resumeAvatar: {
    width: 48,
    height: 54,
    borderRadius: 12,
  },
  resumeName: {
    color: palette.text,
    fontSize: 15.5,
    fontWeight: '700',
  },
  resumeSub: {
    color: palette.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.34)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: palette.border,
  },
  modalTitle: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '700',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
});
