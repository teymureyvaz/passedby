import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { api, createUserWebSocket } from '../api';
import {
  AiOrbitIcon,
  BellIcon,
  ChatVoiceIcon,
  ChevronRightIcon,
  CrownProIcon,
  HomeSparkIcon,
  LocationPinIcon,
  MoonPauseIcon,
  MusicNoteIcon,
  ProfileSlidersIcon,
  SparksIcon,
  SpotifyWaveIcon,
  StoryRingSvg,
  UnlockHeartIcon,
} from '../components/Icons';
import {
  CrossingPathsIllustration,
  EmptySparksIllustration,
} from '../components/Illustrations';
import { LiveBannerToast } from '../components/LiveBannerToast';
import { PassedByLogo } from '../components/PassedByLogo';
import { ProMembershipModal } from '../components/ProMembershipModal';
import { ScalePressable } from '../components/ScalePressable';
import { SquirclePhoto } from '../components/SquirclePhoto';
import { CANDID_PORTRAITS, palette, radii, shadows } from '../theme';
import { AppNotification, Encounter, UserProfile } from '../types';
import { MatchThreadScreen } from './MatchThreadScreen';
import { SettingsScreen, SettingsTabKey } from './SettingsScreen';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

const DEFAULT_LAT = 40.3777;
const DEFAULT_LNG = 49.892;

const RANGE_OPTIONS = [
  { meters: 100, isPro: false },
  { meters: 200, isPro: true },
  { meters: 300, isPro: true },
  { meters: 500, isPro: true },
];

interface Props {
  user: UserProfile;
  onUserUpdated: (u: UserProfile) => void;
  onSignOut: () => void;
}

type MainTab = 'home' | 'sparks' | 'settings';
type SparksFilter = 'all' | 'pending' | 'unlocked';

export const HomeRadarScreen: React.FC<Props> = ({
  user,
  onUserUpdated,
  onSignOut,
}) => {
  const insets = useSafeAreaInsets();
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toastNotif, setToastNotif] = useState<AppNotification | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [settingsTargetTab, setSettingsTargetTab] =
    useState<SettingsTabKey>('basics');
  const [sparksFilter, setSparksFilter] = useState<SparksFilter>('all');
  const [openedEncounterId, setOpenedEncounterId] = useState<string | null>(
    null
  );
  const [showNotifSheet, setShowNotifSheet] = useState(false);
  const [proModalRange, setProModalRange] = useState<number | null>(null);

  // Discovery On / Off state (persisted to backend user.is_active)
  const [isActive, setIsActive] = useState<boolean>(user.is_active ?? true);
  const [togglingActive, setTogglingActive] = useState(false);

  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: user.lat ?? DEFAULT_LAT,
    lng: user.lng ?? DEFAULT_LNG,
  });

  useEffect(() => {
    if (user.is_active !== undefined) {
      setIsActive(user.is_active);
    }
  }, [user.is_active]);

  // Gentle equalizer / live activity pulse animation
  const eqAnim1 = useRef(new Animated.Value(0.45)).current;
  const eqAnim2 = useRef(new Animated.Value(0.95)).current;
  const switchAnim = useRef(new Animated.Value((user.is_active ?? true) ? 1 : 0)).current;

  const { width: windowWidth } = useWindowDimensions();
  const shellWidth =
    Platform.OS === 'web' && windowWidth > 520 ? 412 : windowWidth;
  const gridCardWidth = Math.floor((shellWidth - 48 - 14) / 2);
  const gridCardHeight = Math.round(gridCardWidth * 1.4);

  useEffect(() => {
    Animated.spring(switchAnim, {
      toValue: isActive ? 1 : 0,
      damping: 22,
      stiffness: 300,
      useNativeDriver: true,
    }).start();
  }, [isActive, switchAnim]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(eqAnim1, {
            toValue: 1,
            duration: 900,
            useNativeDriver: true,
          }),
          Animated.timing(eqAnim1, {
            toValue: 0.35,
            duration: 900,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(eqAnim2, {
            toValue: 0.4,
            duration: 900,
            useNativeDriver: true,
          }),
          Animated.timing(eqAnim2, {
            toValue: 1,
            duration: 900,
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [eqAnim1, eqAnim2]);

  const refreshAll = useCallback(async () => {
    try {
      const [encList, notifList] = await Promise.all([
        api.listEncounters(user.id),
        api.listNotifications(user.id),
      ]);
      setEncounters(encList);
      setNotifications(notifList);
    } catch (err) {
      console.warn('Refresh error:', err);
    }
  }, [user.id]);

  // Automatic silent background location & proximity heartbeat (runs ONLY when isActive is true)
  const syncLocationSilently = useCallback(async () => {
    let lat = coords.lat;
    let lng = coords.lng;
    try {
      if (Platform.OS !== 'web') {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
          setCoords({ lat, lng });
        }
      }
    } catch {
      // Simulator / browser fallback
    }

    try {
      await api.sendLocation(user.id, lat, lng);
      await refreshAll();
    } catch (err) {
      console.warn('Background location sync failed:', err);
    }
  }, [coords.lat, coords.lng, refreshAll, user.id]);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      Notifications.requestPermissionsAsync().catch(() => {});
    }
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (!isActive) return;

    syncLocationSilently();
    const gpsTimer = setInterval(() => {
      syncLocationSilently();
    }, 22000);

    return () => clearInterval(gpsTimer);
  }, [isActive, syncLocationSilently]);

  useEffect(() => {
    const disconnect = createUserWebSocket(
      user.id,
      (evt) => {
        if (evt.type === 'notification') {
          const n = evt.data as AppNotification;
          setToastNotif(n);
          if (Platform.OS !== 'web') {
            Notifications.scheduleNotificationAsync({
              content: {
                title: n.title,
                body: n.body,
                data: { encounter_id: n.encounter_id },
              },
              trigger: null,
            }).catch(() => {});
          }
        }
        refreshAll();
      }
    );
    return disconnect;
  }, [refreshAll, user.id]);

  const handleToggleDiscovery = async () => {
    if (togglingActive) return;
    const next = !isActive;
    setIsActive(next);
    setTogglingActive(true);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    try {
      const updated = await api.updateUser(user.id, {
        is_active: next,
        regenerate_persona: false,
      });
      onUserUpdated(updated);
    } catch (err) {
      console.warn('Toggle discovery failed:', err);
    } finally {
      setTogglingActive(false);
    }
  };

  const liveEncounter = useMemo(
    () =>
      encounters.find(
        (e) => e.status === 'sparking' || e.status === 'warming_up'
      ) || null,
    [encounters]
  );

  const matchedEncounters = useMemo(
    () => encounters.filter((e) => e.status === 'matched'),
    [encounters]
  );

  const pendingMatches = useMemo(
    () => matchedEncounters.filter((e) => !e.photos_unblurred),
    [matchedEncounters]
  );

  const unlockedMatches = useMemo(
    () => matchedEncounters.filter((e) => e.photos_unblurred),
    [matchedEncounters]
  );

  const openedEncounter = useMemo(
    () => encounters.find((e) => e.id === openedEncounterId) || null,
    [encounters, openedEncounterId]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const awaitingMyTapCount = useMemo(
    () => matchedEncounters.filter((e) => !e.my_tapped_in).length,
    [matchedEncounters]
  );

  const aiHooks = useMemo(() => {
    const raw = [
      ...(user.persona?.conversation_hooks || []),
      ...(user.books || []),
      ...(user.movies || []),
      ...(user.places || []),
      ...(user.hobbies || []),
    ];
    return Array.from(new Set(raw.filter(Boolean))).slice(0, 4);
  }, [user]);

  const primaryPlaylist = user.spotify_playlists?.[0] || null;
  const hasSoundtrack = Boolean(
    primaryPlaylist || (user.music && user.music.length > 0)
  );

  const openSettingsAt = (tab: SettingsTabKey) => {
    setSettingsTargetTab(tab);
    setActiveTab('settings');
  };

  const renderSparkPortraitCard = (enc: Encounter) => {
    const unlocked = enc.photos_unblurred;
    const score = enc.final_score || 88;
    const realMsgs = enc.messages.filter((m) => m.sender_type === 'human');

    const ctaText = unlocked
      ? realMsgs.length > 0
        ? `${realMsgs.length} msg · Chat`
        : 'Say hi'
      : enc.my_tapped_in
      ? 'Waiting...'
      : enc.partner_tapped_in
      ? 'Tapped in!'
      : 'Make it 100%';

    return (
      <ScalePressable
        key={enc.id}
        onPress={() => setOpenedEncounterId(enc.id)}
      >
        <SquirclePhoto
          uri={enc.partner?.avatar_url || CANDID_PORTRAITS[0]}
          size={gridCardWidth}
          height={gridCardHeight}
          borderRadius={radii.card}
          blurred={!unlocked}
          badgeText={!unlocked ? 'lock' : undefined}
          showBottomGradient
          topRightBadge={
            <View
              style={[
                styles.cardScorePill,
                unlocked && styles.cardScorePillUnlocked,
              ]}
            >
              <Text
                style={[
                  styles.cardScoreText,
                  unlocked && { color: '#FFFFFF' },
                ]}
              >
                {unlocked ? '100%' : `${score}%`}
              </Text>
            </View>
          }
          bottomOverlay={
            <View style={styles.cardBottomWrap}>
              <Text style={styles.cardPortraitName} numberOfLines={1}>
                {enc.partner?.name}, {enc.partner?.age || 25}
              </Text>
              <View style={styles.cardActionBar}>
                <View style={styles.cardActionLeft}>
                  {unlocked ? (
                    <ChatVoiceIcon color="#FFFFFF" size={14} />
                  ) : (
                    <UnlockHeartIcon color="#FFFFFF" size={14} />
                  )}
                  <Text style={styles.cardActionText} numberOfLines={1}>
                    {ctaText}
                  </Text>
                </View>
                <ChevronRightIcon color="rgba(255,255,255,0.85)" size={15} />
              </View>
            </View>
          }
        />
      </ScalePressable>
    );
  };

  const hasAnyStreamItems = Boolean(
    liveEncounter ||
      pendingMatches.length > 0 ||
      unlockedMatches.length > 0 ||
      notifications.length > 0
  );

  const knobTranslateX = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 18],
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <LiveBannerToast
        notification={toastNotif}
        onDismiss={() => setToastNotif(null)}
        onPress={(n) => {
          setToastNotif(null);
          if (n.encounter_id) {
            const target = encounters.find(
              (e) => e.id === n.encounter_id && e.status === 'matched'
            );
            if (target) {
              setOpenedEncounterId(target.id);
            } else {
              setActiveTab('home');
            }
          }
        }}
      />

      {openedEncounter ? (
        <MatchThreadScreen
          user={user}
          encounter={openedEncounter}
          onBack={() => {
            setOpenedEncounterId(null);
            refreshAll();
          }}
          onEncounterUpdated={(updated) => {
            setEncounters((prev) =>
              prev.map((x) => (x.id === updated.id ? updated : x))
            );
          }}
        />
      ) : (
        <View style={styles.mainBody}>
          {/* Editorial Top Header on Home & Sparks */}
          {activeTab !== 'settings' && (
            <View style={styles.topHeader}>
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  {activeTab === 'home' && <PassedByLogo size={30} />}
                  <Text style={styles.largeTitle}>
                    {activeTab === 'home' ? 'PassedBy' : 'Sparks'}
                  </Text>
                </View>
                {activeTab === 'sparks' && (
                  <Text style={styles.headerSubtitle} numberOfLines={1}>
                    “We talked before we met each other...”
                  </Text>
                )}
              </View>

              <View style={styles.headerRightActions}>
                {/* Discovery ON / OFF Switch on Home */}
                {activeTab === 'home' && (
                  <ScalePressable
                    haptic="none"
                    style={[
                      styles.discoveryTogglePill,
                      isActive
                        ? styles.discoveryTogglePillOn
                        : styles.discoveryTogglePillOff,
                    ]}
                    onPress={handleToggleDiscovery}
                  >
                    <Text
                      style={[
                        styles.discoveryToggleLabel,
                        isActive
                          ? styles.discoveryToggleLabelOn
                          : styles.discoveryToggleLabelOff,
                      ]}
                    >
                      {isActive ? 'On' : 'Off'}
                    </Text>
                    <View
                      style={[
                        styles.switchTrack,
                        isActive ? styles.switchTrackOn : styles.switchTrackOff,
                      ]}
                    >
                      <Animated.View
                        style={[
                          styles.switchThumb,
                          { transform: [{ translateX: knobTranslateX }] },
                        ]}
                      />
                    </View>
                  </ScalePressable>
                )}

                <ScalePressable
                  style={styles.squareActionBtn}
                  onPress={async () => {
                    setShowNotifSheet(true);
                    await api.markNotificationsRead(user.id).catch(() => {});
                    refreshAll();
                  }}
                >
                  <BellIcon color={palette.primary} size={20} />
                  {unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadBadgeText}>{unreadCount}</Text>
                    </View>
                  )}
                </ScalePressable>
              </View>
            </View>
          )}

          {/* TAB 1: HOME — "YOU, IN AI" + RANGE SELECTOR + SPOTIFY + LIVE STREAM */}
          {activeTab === 'home' && (
            <ScrollView
              style={styles.scrollFlex}
              contentContainerStyle={styles.homeScroll}
              showsVerticalScrollIndicator={false}
            >
              {/* HERO CARD: "YOU, IN AI" CHARACTER + RANGE + SPOTIFY */}
              <View style={[styles.aiHeroCard, shadows.card]}>
                <View style={styles.aiHeroTopRow}>
                  <ScalePressable
                    style={styles.aiPortraitWrap}
                    onPress={() => openSettingsAt('basics')}
                  >
                    <StoryRingSvg size={72} strokeWidth={2.4} />
                    <Image
                      source={{ uri: user.avatar_url || CANDID_PORTRAITS[0] }}
                      style={[
                        styles.aiPortraitImg,
                        !isActive && { opacity: 0.58 },
                      ]}
                    />
                    <View
                      style={[
                        styles.aiOnlineDot,
                        !isActive && { backgroundColor: palette.textMuted },
                      ]}
                    />
                  </ScalePressable>

                  <View style={{ flex: 1 }}>
                    <View style={styles.aiEyebrowRow}>
                      <View style={styles.aiEyebrowBadge}>
                        <AiOrbitIcon
                          color={isActive ? palette.primary : palette.textMuted}
                          size={13}
                        />
                        <Text
                          style={[
                            styles.aiEyebrowText,
                            !isActive && { color: palette.textMuted },
                          ]}
                        >
                          {isActive ? 'YOU, IN AI · LIVE' : 'YOU, IN AI · PAUSED'}
                        </Text>
                      </View>

                      <ScalePressable
                        style={styles.tuneBtn}
                        onPress={() => openSettingsAt('account')}
                      >
                        <Text style={styles.tuneBtnText}>Tune AI</Text>
                        <ChevronRightIcon color={palette.primary} size={13} />
                      </ScalePressable>
                    </View>

                    <Text style={styles.aiCharacterName} numberOfLines={1}>
                      {user.persona?.character_name || user.name}
                    </Text>
                    <Text style={styles.aiCharacterTagline} numberOfLines={2}>
                      “
                      {user.persona?.tagline ||
                        'Ready to cross paths with someone on your wavelength.'}
                      ”
                    </Text>
                  </View>
                </View>

                {/* DISCOVERY RANGE SELECTOR (100m Free · 200m–500m Pro) */}
                <View style={styles.rangeBlock}>
                  <View style={styles.rangeHeaderRow}>
                    <View style={styles.rangeTitleLeft}>
                      <LocationPinIcon color={palette.primary} size={14} />
                      <Text style={styles.rangeTitle}>Discovery range</Text>
                    </View>
                    <Text style={styles.rangeRightCaption}>
                      100m Free · 200–500m Pro
                    </Text>
                  </View>

                  <View style={styles.rangePillsRow}>
                    {RANGE_OPTIONS.map((opt) => {
                      const selectedFree = !opt.isPro;
                      return (
                        <ScalePressable
                          key={opt.meters}
                          style={[
                            styles.rangePill,
                            selectedFree &&
                              (isActive
                                ? [styles.rangePillActive, shadows.primaryBtn]
                                : styles.rangePillPausedActive),
                          ]}
                          onPress={() => {
                            if (opt.isPro) {
                              setProModalRange(opt.meters);
                            }
                          }}
                        >
                          {opt.isPro && (
                            <CrownProIcon color={palette.primary} size={12} />
                          )}
                          <Text
                            style={[
                              styles.rangePillText,
                              selectedFree && styles.rangePillTextActive,
                            ]}
                          >
                            {opt.meters}m
                          </Text>
                        </ScalePressable>
                      );
                    })}
                  </View>
                </View>

                {/* Embedded Spotify / Soundtrack Strip */}
                <ScalePressable
                  style={styles.soundtrackCard}
                  onPress={() => openSettingsAt('music')}
                >
                  {primaryPlaylist?.cover_url ? (
                    <Image
                      source={{ uri: primaryPlaylist.cover_url }}
                      style={styles.soundtrackCover}
                    />
                  ) : (
                    <View style={styles.soundtrackIconTile}>
                      {primaryPlaylist ? (
                        <SpotifyWaveIcon color={palette.primary} size={20} />
                      ) : (
                        <MusicNoteIcon color={palette.primary} size={19} />
                      )}
                    </View>
                  )}

                  <View style={{ flex: 1 }}>
                    <View style={styles.soundtrackEyebrowRow}>
                      <SpotifyWaveIcon color={palette.primary} size={12} />
                      <Text style={styles.soundtrackEyebrow}>
                        {hasSoundtrack ? 'ON YOUR SOUNDTRACK' : 'SPOTIFY & MUSIC'}
                      </Text>
                    </View>

                    <Text style={styles.soundtrackTitle} numberOfLines={1}>
                      {primaryPlaylist
                        ? primaryPlaylist.name
                        : user.music?.length
                        ? user.music[0]
                        : 'Link your Spotify playlist'}
                    </Text>

                    <Text style={styles.soundtrackSub} numberOfLines={1}>
                      {primaryPlaylist
                        ? `${primaryPlaylist.track_count} tracks${
                            primaryPlaylist.top_artists?.length
                              ? ` · ${primaryPlaylist.top_artists
                                  .slice(0, 2)
                                  .join(', ')}`
                              : ''
                          }`
                        : user.music && user.music.length > 1
                        ? user.music.slice(1, 3).join(' · ')
                        : 'Let your AI bond over songs you genuinely play'}
                    </Text>
                  </View>

                  {hasSoundtrack ? (
                    <View style={styles.eqBarsWrap}>
                      <Animated.View
                        style={[
                          styles.eqBar,
                          {
                            height: 15,
                            opacity: isActive ? 1 : 0.35,
                            transform: [
                              { scaleY: isActive ? eqAnim1 : 0.55 },
                            ],
                          },
                        ]}
                      />
                      <Animated.View
                        style={[
                          styles.eqBar,
                          {
                            height: 21,
                            opacity: isActive ? 1 : 0.35,
                            transform: [
                              { scaleY: isActive ? eqAnim2 : 0.45 },
                            ],
                          },
                        ]}
                      />
                      <Animated.View
                        style={[
                          styles.eqBar,
                          {
                            height: 13,
                            opacity: isActive ? 1 : 0.35,
                            transform: [
                              { scaleY: isActive ? eqAnim1 : 0.6 },
                            ],
                          },
                        ]}
                      />
                    </View>
                  ) : (
                    <View style={styles.linkMusicPill}>
                      <Text style={styles.linkMusicPillText}>Add</Text>
                    </View>
                  )}
                </ScalePressable>

                {/* Active Conversation Hooks */}
                {aiHooks.length > 0 && (
                  <View style={styles.hooksWrap}>
                    {aiHooks.map((hook) => (
                      <View key={hook} style={styles.hookChip}>
                        <SparksIcon color={palette.primary} size={11} filled />
                        <Text style={styles.hookChipText} numberOfLines={1}>
                          {hook}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* LIVE ACTIVITY STREAM HEADER (Clean Automatic Divider — No Manual Refresh Button) */}
              <View style={styles.streamHeaderRow}>
                <View style={styles.hairlineLine} />
                <Text style={styles.streamHeaderLabel}>Live Activity</Text>
                <View style={styles.hairlineLine} />
              </View>

              {/* STREAM ITEMS */}
              <View style={styles.streamStack}>
                {/* Paused Banner when Discovery is Turned Off */}
                {!isActive && (
                  <View style={[styles.pausedCard, shadows.card]}>
                    <View style={styles.pausedIconCircle}>
                      <MoonPauseIcon color={palette.textSecondary} size={20} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pausedTitle}>Discovery is off</Text>
                      <Text style={styles.pausedSub}>
                        Your AI is resting and won’t start new nearby
                        conversations until you turn it back on.
                      </Text>
                    </View>
                    <ScalePressable
                      haptic="medium"
                      style={[styles.resumeBtn, shadows.primaryBtn]}
                      onPress={handleToggleDiscovery}
                    >
                      <Text style={styles.resumeBtnText}>Turn On</Text>
                    </ScalePressable>
                  </View>
                )}

                {/* 1. Active Live 100m AI Conversation */}
                {liveEncounter && (
                  <View style={[styles.liveStreamCard, shadows.card]}>
                    <View style={styles.liveStreamTop}>
                      <View style={styles.livePill}>
                        <Animated.View
                          style={[styles.liveDot, { opacity: eqAnim2 }]}
                        />
                        <Text style={styles.livePillText}>
                          LIVE · {Math.round(liveEncounter.distance_meters)}m AWAY
                        </Text>
                      </View>
                      <Text style={styles.liveStageTag}>
                        {liveEncounter.status === 'warming_up'
                          ? 'Warming up <3'
                          : 'Breaking the ice'}
                      </Text>
                    </View>

                    <View style={styles.livePairRow}>
                      <Image
                        source={{ uri: user.avatar_url || CANDID_PORTRAITS[0] }}
                        style={styles.liveMiniAvatar}
                      />
                      <View style={styles.liveBridge}>
                        <View style={styles.bridgeDash} />
                        <SparksIcon color={palette.primary} size={16} filled />
                        <View style={styles.bridgeDash} />
                      </View>
                      <SquirclePhoto
                        uri={
                          liveEncounter.partner?.avatar_url ||
                          CANDID_PORTRAITS[2]
                        }
                        size={44}
                        height={52}
                        borderRadius={12}
                        blurred
                      />
                      <View style={{ flex: 1, marginLeft: 4 }}>
                        <Text style={styles.liveQuoteTitle}>
                          {liveEncounter.status === 'warming_up'
                            ? '“I think I will give you good news soon <3”'
                            : '“Hey, I think I found somebody to talk...”'}
                        </Text>
                        <Text style={styles.liveQuoteSub}>
                          Your AIs are talking nearby right now.
                        </Text>
                      </View>
                    </View>

                    {liveEncounter.messages.length > 0 && (
                      <View style={styles.liveSnippetBubble}>
                        <Text style={styles.liveSnippetText} numberOfLines={2}>
                          “
                          {
                            liveEncounter.messages[
                              liveEncounter.messages.length - 1
                            ].content
                          }
                          ”
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {/* 2. Pending <100% Matches Ready to Unlock */}
                {pendingMatches.map((enc) => {
                  const score = enc.final_score || 88;
                  return (
                    <ScalePressable
                      key={enc.id}
                      haptic="medium"
                      style={[styles.streamMatchCard, shadows.card]}
                      onPress={() => setOpenedEncounterId(enc.id)}
                    >
                      <SquirclePhoto
                        uri={enc.partner?.avatar_url || CANDID_PORTRAITS[0]}
                        size={62}
                        height={76}
                        borderRadius={14}
                        blurred
                        badgeText="lock"
                      />

                      <View style={{ flex: 1 }}>
                        <View style={styles.matchBadgeRow}>
                          <SparksIcon
                            color={palette.primary}
                            size={12}
                            filled
                          />
                          <Text style={styles.matchScoreEyebrow}>
                            MATCHED {score}% ·{' '}
                            {Math.round(enc.distance_meters)}m
                          </Text>
                        </View>

                        <Text style={styles.streamCardTitle} numberOfLines={1}>
                          You matched with {enc.partner?.name} {score}%
                        </Text>

                        <Text style={styles.streamCardBody} numberOfLines={2}>
                          {enc.chemistry_summary ||
                            'Read your starting story and decide whether to make it 100%.'}
                        </Text>

                        <Text style={styles.streamCardCta}>
                          {enc.my_tapped_in
                            ? `Waiting for ${enc.partner?.name} to make it 100%...`
                            : enc.partner_tapped_in
                            ? `${enc.partner?.name} tapped in! Make it 100% ›`
                            : 'Would you like to make it 100%? ›'}
                        </Text>
                      </View>
                    </ScalePressable>
                  );
                })}

                {/* 3. Unlocked 100% Connections */}
                {unlockedMatches.slice(0, 3).map((enc) => {
                  const realMsgs = enc.messages.filter(
                    (m) => m.sender_type === 'human'
                  );
                  const latest =
                    realMsgs[realMsgs.length - 1] ||
                    enc.messages[enc.messages.length - 1];
                  return (
                    <ScalePressable
                      key={enc.id}
                      style={[styles.streamUnlockedCard, shadows.card]}
                      onPress={() => setOpenedEncounterId(enc.id)}
                    >
                      <SquirclePhoto
                        uri={enc.partner?.avatar_url || CANDID_PORTRAITS[0]}
                        size={54}
                        height={64}
                        borderRadius={13}
                        blurred={false}
                      />
                      <View style={{ flex: 1 }}>
                        <View style={styles.unlockedRowTop}>
                          <Text style={styles.streamCardTitle}>
                            {enc.partner?.name}, {enc.partner?.age || 25}
                          </Text>
                          <View style={styles.mintPill}>
                            <Text style={styles.mintPillText}>100%</Text>
                          </View>
                        </View>
                        <Text style={styles.streamCardBody} numberOfLines={1}>
                          {latest
                            ? latest.content
                            : 'Photos unblurred · Say hi for real'}
                        </Text>
                      </View>
                      <ChevronRightIcon color={palette.textMuted} size={17} />
                    </ScalePressable>
                  );
                })}

                {/* 4. Recent Proximity Moments */}
                {matchedEncounters.length === 0 &&
                  notifications.slice(0, 3).map((n) => (
                    <ScalePressable
                      key={n.id}
                      style={[styles.streamEventRow, shadows.card]}
                      onPress={() => {
                        if (n.encounter_id) {
                          const m = encounters.find(
                            (e) =>
                              e.id === n.encounter_id && e.status === 'matched'
                          );
                          if (m) setOpenedEncounterId(m.id);
                        }
                      }}
                    >
                      <View style={styles.notifIconBox}>
                        <SparksIcon color={palette.primary} size={15} filled />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.notifItemTitle}>{n.title}</Text>
                        <Text style={styles.notifItemBody} numberOfLines={2}>
                          {n.body}
                        </Text>
                      </View>
                    </ScalePressable>
                  ))}

                {/* 5. Calm Illustrated Empty Stream State (when On & quiet) */}
                {isActive && !hasAnyStreamItems && (
                  <View style={[styles.calmEmptyCard, shadows.card]}>
                    <CrossingPathsIllustration width={236} height={182} />
                    <Text style={styles.calmEmptyTitle}>
                      Listening automatically within 100m
                    </Text>
                    <Text style={styles.calmEmptyBody}>
                      No buttons needed—whenever someone compatible crosses your
                      path, your AIs quietly break the ice and stream right here.
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>
          )}

          {/* TAB 2: SPARKS — Filter Pills + 2-Column Editorial Portrait Grid */}
          {activeTab === 'sparks' && (
            <ScrollView
              style={styles.scrollFlex}
              contentContainerStyle={styles.sparksScroll}
              showsVerticalScrollIndicator={false}
            >
              {matchedEncounters.length > 0 && (
                <View style={styles.filterPillsRow}>
                  {[
                    {
                      key: 'all' as SparksFilter,
                      label: `All (${matchedEncounters.length})`,
                    },
                    {
                      key: 'pending' as SparksFilter,
                      label: `Make it 100% (${pendingMatches.length})`,
                    },
                    {
                      key: 'unlocked' as SparksFilter,
                      label: `100% Chat (${unlockedMatches.length})`,
                    },
                  ].map((f) => {
                    const active = sparksFilter === f.key;
                    return (
                      <ScalePressable
                        key={f.key}
                        onPress={() => setSparksFilter(f.key)}
                        style={[
                          styles.filterPill,
                          active && styles.filterPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.filterPillText,
                            active && styles.filterPillTextActive,
                          ]}
                        >
                          {f.label}
                        </Text>
                      </ScalePressable>
                    );
                  })}
                </View>
              )}

              {matchedEncounters.length === 0 ? (
                <View style={[styles.emptySparksCard, shadows.card]}>
                  <EmptySparksIllustration />
                  <Text style={styles.emptySparksTitle}>No sparks yet</Text>
                  <Text style={styles.emptySparksBody}>
                    Walk past a café, bookstore, or campus—you’ll get notified
                    automatically the moment your AI clicks with someone nearby.
                  </Text>
                </View>
              ) : (
                <>
                  {sparksFilter !== 'unlocked' && pendingMatches.length > 0 && (
                    <View style={styles.sparkSection}>
                      <View style={styles.hairlineDividerRow}>
                        <View style={styles.hairlineLine} />
                        <Text style={styles.hairlineLabel}>
                          Make it 100% ({pendingMatches.length})
                        </Text>
                        <View style={styles.hairlineLine} />
                      </View>

                      <View style={styles.portraitGrid}>
                        {pendingMatches.map(renderSparkPortraitCard)}
                      </View>
                    </View>
                  )}

                  {sparksFilter !== 'pending' && unlockedMatches.length > 0 && (
                    <View style={styles.sparkSection}>
                      <View style={styles.hairlineDividerRow}>
                        <View style={styles.hairlineLine} />
                        <Text style={styles.hairlineLabel}>
                          100% Connections ({unlockedMatches.length})
                        </Text>
                        <View style={styles.hairlineLine} />
                      </View>

                      <View style={styles.portraitGrid}>
                        {unlockedMatches.map(renderSparkPortraitCard)}
                      </View>
                    </View>
                  )}
                </>
              )}
            </ScrollView>
          )}

          {/* TAB 3: SETTINGS & TASTE */}
          {activeTab === 'settings' && (
            <SettingsScreen
              user={user}
              initialTab={settingsTargetTab}
              onUpdated={onUserUpdated}
              onSignOut={onSignOut}
            />
          )}

          {/* Full-Width Pinned Bottom Navigation Bar */}
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <BlurView
              intensity={85}
              tint="light"
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <View style={styles.bottomBarRow}>
              <ScalePressable
                style={[
                  styles.navItem,
                  activeTab === 'home' && styles.navItemActive,
                ]}
                onPress={() => setActiveTab('home')}
              >
                <View
                  style={[
                    styles.navTopIndicator,
                    activeTab === 'home' && styles.navTopIndicatorActive,
                  ]}
                />
                <View style={styles.navIconWrap}>
                  <HomeSparkIcon
                    color={
                      activeTab === 'home' ? palette.primary : palette.textMuted
                    }
                    size={24}
                    filled={activeTab === 'home'}
                  />
                  {liveEncounter && <View style={styles.navDotBadge} />}
                </View>
                <Text
                  style={[
                    styles.navLabel,
                    activeTab === 'home' && styles.navLabelActive,
                  ]}
                >
                  Home
                </Text>
              </ScalePressable>

              <ScalePressable
                style={[
                  styles.navItem,
                  activeTab === 'sparks' && styles.navItemActive,
                ]}
                onPress={() => setActiveTab('sparks')}
              >
                <View
                  style={[
                    styles.navTopIndicator,
                    activeTab === 'sparks' && styles.navTopIndicatorActive,
                  ]}
                />
                <View style={styles.navIconWrap}>
                  <SparksIcon
                    color={
                      activeTab === 'sparks'
                        ? palette.primary
                        : palette.textMuted
                    }
                    size={24}
                    filled={activeTab === 'sparks'}
                  />
                  {awaitingMyTapCount > 0 && (
                    <View style={styles.navCountBadge}>
                      <Text style={styles.navCountText}>
                        {awaitingMyTapCount}
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.navLabel,
                    activeTab === 'sparks' && styles.navLabelActive,
                  ]}
                >
                  Sparks
                </Text>
              </ScalePressable>

              <ScalePressable
                style={[
                  styles.navItem,
                  activeTab === 'settings' && styles.navItemActive,
                ]}
                onPress={() => {
                  setSettingsTargetTab('basics');
                  setActiveTab('settings');
                }}
              >
                <View
                  style={[
                    styles.navTopIndicator,
                    activeTab === 'settings' && styles.navTopIndicatorActive,
                  ]}
                />
                <View style={styles.navIconWrap}>
                  <ProfileSlidersIcon
                    color={
                      activeTab === 'settings'
                        ? palette.primary
                        : palette.textMuted
                    }
                    size={24}
                    filled={activeTab === 'settings'}
                  />
                </View>
                <Text
                  style={[
                    styles.navLabel,
                    activeTab === 'settings' && styles.navLabelActive,
                  ]}
                >
                  Settings
                </Text>
              </ScalePressable>
            </View>
          </View>
        </View>
      )}

      {/* PassedBy Pro Membership Modal (Triggered by 200m / 300m / 500m) */}
      <ProMembershipModal
        visible={proModalRange !== null}
        requestedRangeMeters={proModalRange || 200}
        onClose={() => setProModalRange(null)}
      />

      {/* Updates Inbox Modal */}
      <Modal visible={showNotifSheet} transparent animationType="slide">
        <View style={styles.sheetBackdrop}>
          <View style={[styles.sheetCard, shadows.card]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Updates</Text>
              <ScalePressable onPress={() => setShowNotifSheet(false)}>
                <Text style={styles.closeText}>Done</Text>
              </ScalePressable>
            </View>

            <ScrollView
              style={{ marginTop: 4 }}
              showsVerticalScrollIndicator={false}
            >
              {notifications.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 18 }}>
                  <EmptySparksIllustration width={180} height={134} />
                  <Text style={styles.emptyUpdates}>
                    Proximity alerts and match stories appear here.
                  </Text>
                </View>
              ) : (
                notifications.map((n) => (
                  <ScalePressable
                    key={n.id}
                    style={styles.notifItem}
                    onPress={() => {
                      setShowNotifSheet(false);
                      if (n.encounter_id) {
                        const m = encounters.find(
                          (e) =>
                            e.id === n.encounter_id && e.status === 'matched'
                        );
                        if (m) setOpenedEncounterId(m.id);
                      }
                    }}
                  >
                    <View style={styles.notifIconBox}>
                      <SparksIcon color={palette.primary} size={16} filled />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.notifItemTitle}>{n.title}</Text>
                      <Text style={styles.notifItemBody}>{n.body}</Text>
                    </View>
                    <ChevronRightIcon color={palette.textMuted} size={16} />
                  </ScalePressable>
                ))
              )}
            </ScrollView>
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
  mainBody: {
    flex: 1,
    minHeight: 0,
    backgroundColor: palette.bg,
  },
  scrollFlex: {
    flex: 1,
    minHeight: 0,
  },
  topHeader: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  largeTitle: {
    color: palette.text,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    color: palette.textSecondary,
    fontSize: 13.5,
    marginTop: 2,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  discoveryTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingLeft: 13,
    paddingRight: 9,
    borderRadius: radii.button,
    borderWidth: 1,
  },
  discoveryTogglePillOn: {
    backgroundColor: '#F3FBF8',
    borderColor: 'rgba(24, 169, 116, 0.35)',
  },
  discoveryTogglePillOff: {
    backgroundColor: palette.bgSubtle,
    borderColor: palette.border,
  },
  discoveryToggleLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  discoveryToggleLabelOn: {
    color: palette.mint,
  },
  discoveryToggleLabelOff: {
    color: palette.textMuted,
  },
  switchTrack: {
    width: 40,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
  },
  switchTrackOn: {
    backgroundColor: palette.mint,
  },
  switchTrackOff: {
    backgroundColor: '#D6D4DC',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  squareActionBtn: {
    width: 46,
    height: 46,
    borderRadius: radii.button,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: palette.bg,
  },
  unreadBadgeText: {
    color: palette.textOnPrimary,
    fontSize: 10.5,
    fontWeight: '800',
  },
  homeScroll: {
    paddingHorizontal: 24,
    paddingTop: 6,
    paddingBottom: 28,
  },
  aiHeroCard: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 18,
  },
  aiHeroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  aiPortraitWrap: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiPortraitImg: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  aiOnlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: palette.mint,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  aiEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  aiEyebrowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  aiEyebrowText: {
    color: palette.primary,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  tuneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: palette.surfaceBlush,
  },
  tuneBtnText: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  aiCharacterName: {
    color: palette.text,
    fontSize: 19.5,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  aiCharacterTagline: {
    color: palette.textSecondary,
    fontSize: 13,
    lineHeight: 18.5,
    marginTop: 2,
  },
  rangeBlock: {
    marginTop: 15,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  rangeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  rangeTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rangeTitle: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  rangeRightCaption: {
    color: palette.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  rangePillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rangePill: {
    flex: 1,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 12,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
  },
  rangePillActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  rangePillPausedActive: {
    backgroundColor: palette.textSecondary,
    borderColor: palette.textSecondary,
  },
  rangePillText: {
    color: palette.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  rangePillTextActive: {
    color: '#FFFFFF',
  },
  soundtrackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#FFF7F8',
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  soundtrackCover: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  soundtrackIconTile: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FAD4DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundtrackEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  soundtrackEyebrow: {
    color: palette.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  soundtrackTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  soundtrackSub: {
    color: palette.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  eqBarsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
  },
  eqBar: {
    width: 3.2,
    borderRadius: 2,
    backgroundColor: palette.primary,
  },
  linkMusicPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: palette.primary,
  },
  linkMusicPillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  hooksWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 13,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  hookChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 9,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
    maxWidth: '100%',
  },
  hookChipText: {
    color: palette.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  streamHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
    marginBottom: 14,
  },
  streamHeaderLabel: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  streamStack: {
    gap: 12,
  },
  pausedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: palette.surface,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: palette.border,
  },
  pausedIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: palette.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pausedTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  pausedSub: {
    color: palette.textSecondary,
    fontSize: 12.5,
    lineHeight: 17.5,
    marginTop: 2,
  },
  resumeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: palette.primary,
  },
  resumeBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  liveStreamCard: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: palette.primary,
  },
  liveStreamTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: palette.surfaceBlush,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: palette.primary,
  },
  livePillText: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  liveStageTag: {
    color: palette.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  livePairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveMiniAvatar: {
    width: 44,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
  },
  liveBridge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  bridgeDash: {
    width: 8,
    height: 1.5,
    backgroundColor: '#FAD4DA',
  },
  liveQuoteTitle: {
    color: palette.text,
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 20,
  },
  liveQuoteSub: {
    color: palette.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  liveSnippetBubble: {
    marginTop: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 13,
    backgroundColor: palette.surfaceBlush,
  },
  liveSnippetText: {
    color: palette.text,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 18.5,
  },
  streamMatchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: palette.surface,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  matchBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  matchScoreEyebrow: {
    color: palette.primary,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  streamCardTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  streamCardBody: {
    color: palette.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 2,
  },
  streamCardCta: {
    color: palette.primary,
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 5,
  },
  streamUnlockedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: palette.surface,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: palette.border,
  },
  unlockedRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mintPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: palette.mintSoft,
  },
  mintPillText: {
    color: palette.mint,
    fontSize: 10.5,
    fontWeight: '800',
  },
  streamEventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: palette.surface,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: palette.border,
  },
  calmEmptyCard: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 22,
    paddingVertical: 22,
    alignItems: 'center',
  },
  calmEmptyTitle: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginTop: 4,
  },
  calmEmptyBody: {
    color: palette.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 5,
  },
  sparksScroll: {
    paddingHorizontal: 24,
    paddingTop: 4,
    paddingBottom: 32,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  filterPillActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  filterPillText: {
    color: palette.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  emptySparksCard: {
    marginTop: 18,
    backgroundColor: palette.surface,
    borderRadius: 24,
    paddingHorizontal: 26,
    paddingVertical: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: palette.border,
  },
  emptySparksTitle: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginTop: 6,
  },
  emptySparksBody: {
    color: palette.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20.5,
    marginTop: 6,
  },
  sparkSection: {
    marginBottom: 22,
  },
  hairlineDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  hairlineLine: {
    flex: 1,
    height: 1,
    backgroundColor: palette.border,
  },
  hairlineLabel: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  portraitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  cardScorePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  cardScorePillUnlocked: {
    backgroundColor: palette.mint,
  },
  cardScoreText: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  cardBottomWrap: {
    paddingTop: 12,
  },
  cardPortraitName: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    paddingHorizontal: 12,
    marginBottom: 7,
  },
  cardActionBar: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  cardActionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  cardActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  bottomBar: {
    width: '100%',
    flexShrink: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: 6,
    paddingHorizontal: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 8,
  },
  bottomBarRow: {
    flexDirection: 'row',
    width: '100%',
    height: 58,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  navItem: {
    flex: 1,
    height: 54,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
  },
  navItemActive: {
    backgroundColor: palette.surfaceBlush,
  },
  navTopIndicator: {
    position: 'absolute',
    top: -6,
    width: 38,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
  navTopIndicatorActive: {
    backgroundColor: palette.primary,
  },
  navIconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    height: 26,
  },
  navLabel: {
    color: palette.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  navLabelActive: {
    color: palette.primary,
    fontWeight: '700',
  },
  navDotBadge: {
    position: 'absolute',
    top: 0,
    right: -6,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: palette.primary,
  },
  navCountBadge: {
    position: 'absolute',
    top: -4,
    right: -12,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  navCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.34)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    maxHeight: '78%',
    backgroundColor: palette.surface,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 28,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border,
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sheetTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '700',
  },
  closeText: {
    color: palette.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyUpdates: {
    color: palette.textMuted,
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  notifIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: palette.surfaceBlush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifItemTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  notifItemBody: {
    color: palette.textSecondary,
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
});
