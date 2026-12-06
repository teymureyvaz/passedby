import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api';
import {
  BriefcaseCraftIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DoubleCheckIcon,
  LocationPinIcon,
  MusicNoteIcon,
  SendPlaneIcon,
  SparksIcon,
  SpotifyWaveIcon,
  StoryRingSvg,
  UnlockHeartIcon,
} from '../components/Icons';
import { MutualUnblurIllustration } from '../components/Illustrations';
import { ScalePressable } from '../components/ScalePressable';
import { SquirclePhoto } from '../components/SquirclePhoto';
import { CANDID_PORTRAITS, palette, radii, shadows } from '../theme';
import { Encounter, UserProfile } from '../types';

interface Props {
  user: UserProfile;
  encounter: Encounter;
  onBack: () => void;
  onEncounterUpdated: (enc: Encounter) => void;
}

export const MatchThreadScreen: React.FC<Props> = ({
  user,
  encounter,
  onBack,
  onEncounterUpdated,
}) => {
  const insets = useSafeAreaInsets();
  const [tappingIn, setTappingIn] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [storyCollapsed, setStoryCollapsed] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const partner = encounter.partner;
  const partnerName = partner?.name || 'Someone nearby';
  const partnerAvatar = partner?.avatar_url || CANDID_PORTRAITS[0];
  const scorePct = encounter.final_score || encounter.midpoint_score || 88;

  const aiMessages = useMemo(
    () => encounter.messages.filter((m) => m.sender_type === 'ai'),
    [encounter.messages]
  );
  const humanMessages = useMemo(
    () => encounter.messages.filter((m) => m.sender_type === 'human'),
    [encounter.messages]
  );

  // Normalized tastes of current user so shared items glow with ✓✓ in Profile Sheet
  const myTasteSet = useMemo(() => {
    const raw = [
      ...(user.music || []),
      ...(user.books || []),
      ...(user.movies || []),
      ...(user.places || []),
      ...(user.countries || []),
      ...(user.hobbies || []),
      ...(user.loves || []),
      ...(user.languages || []),
    ];
    return new Set(raw.map((x) => x.trim().toLowerCase()));
  }, [user]);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const fresh = await api.getEncounter(encounter.id, user.id);
        onEncounterUpdated(fresh);
      } catch {
        // ignore transient network blip
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [encounter.id, onEncounterUpdated, user.id]);

  useEffect(() => {
    if (humanMessages.length > 0) {
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 140);
    }
  }, [humanMessages.length, encounter.photos_unblurred]);

  const handleTapIn = async () => {
    setTappingIn(true);
    try {
      const updated = await api.tapIn(encounter.id, user.id);
      onEncounterUpdated(updated);
    } catch (err) {
      console.warn('Tap in failed:', err);
    } finally {
      setTappingIn(false);
    }
  };

  const handleSend = async (customText?: string) => {
    const text = (customText ?? draft).trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await api.sendMessage(encounter.id, user.id, text);
      if (!customText) setDraft('');
      const refreshed = await api.getEncounter(encounter.id, user.id);
      onEncounterUpdated(refreshed);
    } catch (err) {
      console.warn('Send message failed:', err);
    } finally {
      setSending(false);
    }
  };

  const starterSuggestions = useMemo(() => {
    const items: string[] = ['Wait where around here are you rn 👀'];
    const place = partner?.places?.[0]?.split(',')[0];
    const movie = partner?.movies?.[0]?.split('(')[0]?.trim();
    if (place) items.push(`Still thinking about ${place} tbh`);
    else if (movie) items.push(`Okay we need to talk about ${movie}`);
    items.push('Our AIs actually did pretty well ngl 😅');
    return items.slice(0, 3);
  }, [partner?.movies, partner?.places]);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Editorial Chat Header */}
      <View style={styles.topBar}>
        <ScalePressable style={styles.backSquareBtn} onPress={onBack}>
          <ChevronLeftIcon color={palette.primary} size={20} />
        </ScalePressable>

        <ScalePressable
          style={styles.partnerHeaderRow}
          onPress={() => setShowProfileModal(true)}
        >
          <View style={styles.headerAvatarRing}>
            <StoryRingSvg size={48} strokeWidth={2} />
            <Image
              source={{ uri: partnerAvatar }}
              style={[
                styles.headerAvatarImg,
                Platform.OS === 'web' && !encounter.photos_unblurred
                  ? ({ filter: 'blur(7px)' } as any)
                  : null,
              ]}
              blurRadius={!encounter.photos_unblurred ? 18 : 0}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.topName} numberOfLines={1}>
              {partnerName}, {partner?.age || 25}
            </Text>
            <View style={styles.statusRow}>
              <LocationPinIcon color={palette.primary} size={12} />
              <Text style={styles.topSub} numberOfLines={1}>
                {Math.round(encounter.distance_meters)}m away · Tap for profile
              </Text>
            </View>
          </View>
        </ScalePressable>

        <View
          style={[
            styles.scorePill,
            encounter.photos_unblurred && styles.scorePillFull,
          ]}
        >
          <Text
            style={[
              styles.scoreText,
              encounter.photos_unblurred && { color: palette.mint },
            ]}
          >
            {encounter.photos_unblurred ? '100%' : `${scorePct}%`}
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scrollFlex}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Jewel-Like Match Story Card */}
        <View style={[styles.storyHeroCard, shadows.card]}>
          <ScalePressable onPress={() => setShowProfileModal(true)}>
            <SquirclePhoto
              uri={partnerAvatar}
              size={168}
              height={208}
              borderRadius={radii.card}
              blurred={!encounter.photos_unblurred}
              badgeText={
                encounter.my_tapped_in ? 'Waiting...' : 'Blurred <100%'
              }
            />
          </ScalePressable>

          <Text style={styles.storyHeadline}>
            {encounter.photos_unblurred
              ? '“We talked before we met each other...”'
              : '“Our AIs were together before...”'}
          </Text>

          {encounter.chemistry_summary ? (
            <View style={styles.chemistryPill}>
              <SparksIcon color={palette.primary} size={13} filled />
              <Text style={styles.chemistryNote}>
                {encounter.chemistry_summary}
              </Text>
            </View>
          ) : null}

          <ScalePressable
            style={styles.inspectProfileBtn}
            onPress={() => setShowProfileModal(true)}
          >
            <Text style={styles.inspectProfileText}>
              View {partnerName}’s tastes &amp; playlists
            </Text>
            <ChevronRightIcon color={palette.primary} size={15} />
          </ScalePressable>
        </View>

        {/* Chapter 1: Starting Story Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerCaption}>
            Starting Story · {aiMessages.length} messages
          </Text>
          <View style={styles.dividerLine} />
        </View>

        {encounter.photos_unblurred && (
          <ScalePressable
            style={styles.collapseChip}
            onPress={() => setStoryCollapsed((c) => !c)}
          >
            <Text style={styles.collapseToggle}>
              {storyCollapsed
                ? `Show starting story (${aiMessages.length} messages)`
                : 'Collapse starting story'}
            </Text>
            <View
              style={{
                transform: [{ rotate: storyCollapsed ? '0deg' : '180deg' }],
              }}
            >
              <ChevronDownIcon color={palette.textSecondary} size={15} />
            </View>
          </ScalePressable>
        )}

        {!storyCollapsed && (
          <View style={styles.messagesList}>
            {aiMessages.map((m) => {
              const isMine = m.sender_user_id === user.id;
              return (
                <View
                  key={m.id}
                  style={[
                    styles.msgGroup,
                    isMine ? styles.msgGroupRight : styles.msgGroupLeft,
                  ]}
                >
                  <View
                    style={[
                      styles.bubble,
                      isMine ? styles.bubbleMine : styles.bubbleTheirs,
                    ]}
                  >
                    <Text style={styles.bubbleText}>{m.content}</Text>
                  </View>
                  <View style={styles.metaFootRow}>
                    <Text style={styles.speakerLabel}>
                      {isMine ? 'You · AI' : `${partnerName} · AI`}
                    </Text>
                    {isMine && (
                      <DoubleCheckIcon color={palette.primary} size={13} />
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Mutual Tap-In Gate with Custom Unblur Illustration OR 100% Real Chat */}
        {!encounter.photos_unblurred ? (
          <View style={[styles.gateCard, shadows.card]}>
            <MutualUnblurIllustration width={190} height={144} />

            {!encounter.my_tapped_in ? (
              <>
                <Text style={styles.gateTitle}>
                  {`You matched with ${partnerName} ${scorePct}%, would you like to make it 100%?`}
                </Text>
                <Text style={styles.gateSub}>
                  {encounter.partner_tapped_in
                    ? `${partnerName} already tapped in! Confirm below to hit 100%, unblur photos, and say hi.`
                    : 'Photos stay frosted until both of you choose to make it 100%.'}
                </Text>
                <ScalePressable
                  haptic="medium"
                  disabled={tappingIn}
                  style={[styles.tapInBtn, shadows.primaryBtn]}
                  onPress={handleTapIn}
                >
                  {tappingIn ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <UnlockHeartIcon color="#FFFFFF" size={18} />
                      <Text style={styles.tapInBtnText}>
                        {encounter.partner_tapped_in
                          ? 'Make it 100% & unblur photos'
                          : 'Make it 100% · Tap in to say hi'}
                      </Text>
                    </>
                  )}
                </ScalePressable>
              </>
            ) : (
              <>
                <Text style={styles.gateTitle}>
                  Waiting for {partnerName} to make it 100%...
                </Text>
                <Text style={styles.gateSub}>
                  The moment {partnerName} taps in too, you hit 100%, both
                  portraits unblur, and your real chat opens.
                </Text>
              </>
            )}
          </View>
        ) : (
          <View style={styles.realChatSection}>
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={[styles.dividerCaption, { color: palette.mint }]}>
                100% Matched · Real chat unlocked
              </Text>
              <View style={styles.dividerLine} />
            </View>

            {humanMessages.length === 0 ? (
              <View style={[styles.icebreakerBox, shadows.card]}>
                <Text style={styles.emptyRealChat}>
                  Portraits are unblurred—send the first hello or tap an
                  icebreaker:
                </Text>
                <View style={styles.icebreakerWrap}>
                  {starterSuggestions.map((s) => (
                    <ScalePressable
                      key={s}
                      style={styles.icebreakerChip}
                      onPress={() => setDraft(s)}
                    >
                      <SparksIcon color={palette.primary} size={14} />
                      <Text style={styles.icebreakerText}>{s}</Text>
                    </ScalePressable>
                  ))}
                </View>
              </View>
            ) : (
              <View style={styles.messagesList}>
                {humanMessages.map((m) => {
                  const isMine = m.sender_user_id === user.id;
                  return (
                    <View
                      key={m.id}
                      style={[
                        styles.msgGroup,
                        isMine ? styles.msgGroupRight : styles.msgGroupLeft,
                      ]}
                    >
                      <View
                        style={[
                          styles.bubble,
                          isMine ? styles.bubbleMine : styles.bubbleTheirs,
                        ]}
                      >
                        <Text style={styles.bubbleText}>{m.content}</Text>
                      </View>
                      <View style={styles.metaFootRow}>
                        <Text style={styles.speakerLabel}>
                          {isMine ? 'You' : partnerName}
                        </Text>
                        {isMine && (
                          <DoubleCheckIcon color={palette.primary} size={14} />
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Clean Message Composer */}
      {encounter.photos_unblurred && (
        <View
          style={[
            styles.composerBar,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <TextInput
            style={styles.composerInput}
            placeholder="Your message"
            placeholderTextColor={palette.textMuted}
            value={draft}
            onChangeText={setDraft}
            returnKeyType="send"
            onSubmitEditing={() => handleSend()}
          />
          <ScalePressable
            haptic="medium"
            disabled={!draft.trim() || sending}
            style={[
              styles.sendSquareBtn,
              draft.trim()
                ? [styles.sendSquareBtnActive, shadows.primaryBtn]
                : null,
            ]}
            onPress={() => handleSend()}
          >
            <SendPlaneIcon
              color={draft.trim() ? '#FFFFFF' : palette.primary}
              size={19}
            />
          </ScalePressable>
        </View>
      )}

      {/* Editorial Partner Profile Sheet */}
      <Modal visible={showProfileModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.profileSheet, shadows.card]}>
            <View style={styles.sheetHandle} />
            <View style={styles.profileSheetHeader}>
              <ScalePressable
                style={styles.backSquareSmall}
                onPress={() => setShowProfileModal(false)}
              >
                <ChevronLeftIcon color={palette.primary} size={18} />
              </ScalePressable>
              <Text style={styles.profileHeaderCaption}>Profile</Text>
              <ScalePressable onPress={() => setShowProfileModal(false)}>
                <Text style={styles.profileSheetClose}>Done</Text>
              </ScalePressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 32 }}
            >
              <View style={{ alignItems: 'center', marginTop: 8 }}>
                <SquirclePhoto
                  uri={partnerAvatar}
                  size={180}
                  height={222}
                  borderRadius={radii.card}
                  blurred={!encounter.photos_unblurred}
                  badgeText="Unblurs at 100%"
                />
              </View>

              <View style={styles.profileTitleBlock}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.profileBigName}>
                    {partnerName}, {partner?.age || 25}
                  </Text>
                  {partner?.occupation || partner?.relationship_goal ? (
                    <View style={styles.roleRow}>
                      <BriefcaseCraftIcon
                        color={palette.textSecondary}
                        size={14}
                      />
                      <Text style={styles.profileRoleSub}>
                        {[partner?.occupation, partner?.relationship_goal]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.distanceBadge}>
                  <LocationPinIcon color={palette.primary} size={14} />
                  <Text style={styles.distanceBadgeText}>
                    {Math.round(encounter.distance_meters)}m
                  </Text>
                </View>
              </View>

              {partner?.city_living ? (
                <View style={styles.profileGroup}>
                  <Text style={styles.profileSectionTitle}>Location</Text>
                  <Text style={styles.profileBodyText}>
                    {partner.city_living}
                  </Text>
                </View>
              ) : null}

              {partner?.bio_vibe ? (
                <View style={styles.profileGroup}>
                  <Text style={styles.profileSectionTitle}>About</Text>
                  <Text style={styles.profileBodyText}>{partner.bio_vibe}</Text>
                </View>
              ) : null}

              {(partner?.spotify_playlists || []).length > 0 && (
                <View style={styles.profileGroup}>
                  <View style={styles.sectionTitleIconRow}>
                    <SpotifyWaveIcon color={palette.primary} size={17} />
                    <Text style={styles.profileSectionTitleInline}>
                      Spotify Playlists
                    </Text>
                  </View>
                  {(partner?.spotify_playlists || []).map((pl) => (
                    <View key={pl.url} style={styles.playlistRow}>
                      {pl.cover_url ? (
                        <Image
                          source={{ uri: pl.cover_url }}
                          style={styles.playlistCover}
                        />
                      ) : (
                        <View
                          style={[
                            styles.playlistCover,
                            {
                              backgroundColor: '#FFFFFF',
                              alignItems: 'center',
                              justifyContent: 'center',
                            },
                          ]}
                        >
                          <MusicNoteIcon color={palette.primary} size={18} />
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.playlistName}>{pl.name}</Text>
                        <Text style={styles.playlistSub}>
                          {pl.track_count} tracks
                          {pl.top_artists?.length
                            ? ` · ${pl.top_artists.slice(0, 3).join(', ')}`
                            : ''}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {[
                {
                  title: 'Interests & Passions',
                  items: [
                    ...(partner?.hobbies || []),
                    ...(partner?.loves || []),
                  ],
                },
                { title: 'Music', items: partner?.music || [] },
                { title: 'Books', items: partner?.books || [] },
                { title: 'Movies & Shows', items: partner?.movies || [] },
                {
                  title: 'Cities & Countries',
                  items: [
                    ...(partner?.places || []),
                    ...(partner?.countries || []),
                  ],
                },
              ]
                .filter((sec) => sec.items.length > 0)
                .map((sec) => (
                  <View key={sec.title} style={styles.profileGroup}>
                    <Text style={styles.profileSectionTitle}>{sec.title}</Text>
                    <View style={styles.sharedPillsLeft}>
                      {sec.items.map((item) => {
                        const shared = myTasteSet.has(
                          item.trim().toLowerCase()
                        );
                        return (
                          <View
                            key={item}
                            style={[
                              styles.tasteTag,
                              shared && styles.tasteTagShared,
                            ]}
                          >
                            {shared && (
                              <DoubleCheckIcon
                                color={palette.primary}
                                size={13}
                              />
                            )}
                            <Text
                              style={[
                                styles.tasteTagText,
                                shared && styles.tasteTagTextShared,
                              ]}
                            >
                              {item}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  topBar: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    gap: 12,
  },
  backSquareBtn: {
    width: 46,
    height: 46,
    borderRadius: radii.button,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partnerHeaderRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerAvatarRing: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarImg: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  topName: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  topSub: {
    color: palette.textSecondary,
    fontSize: 12,
  },
  scorePill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  scorePillFull: {
    backgroundColor: palette.mintSoft,
    borderColor: 'rgba(24, 169, 116, 0.35)',
  },
  scoreText: {
    color: palette.primary,
    fontSize: 12.5,
    fontWeight: '800',
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 32,
  },
  storyHeroCard: {
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.border,
    paddingVertical: 20,
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  storyHeadline: {
    color: palette.text,
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginTop: 14,
  },
  chemistryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.surfaceBlush,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
  },
  chemistryNote: {
    color: palette.primary,
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
    flexShrink: 1,
  },
  inspectProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
  },
  inspectProfileText: {
    color: palette.text,
    fontSize: 12.5,
    fontWeight: '600',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: palette.border,
  },
  dividerCaption: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  collapseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: palette.surfaceMuted,
    marginBottom: 14,
  },
  collapseToggle: {
    color: palette.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  messagesList: {
    gap: 13,
  },
  msgGroup: {
    maxWidth: '82%',
  },
  msgGroupLeft: {
    alignSelf: 'flex-start',
  },
  msgGroupRight: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubble: {
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  bubbleTheirs: {
    backgroundColor: palette.surfaceBlush,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    borderBottomRightRadius: 15,
    borderBottomLeftRadius: 4,
  },
  bubbleMine: {
    backgroundColor: palette.surfaceMuted,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 4,
  },
  bubbleText: {
    color: palette.text,
    fontSize: 14,
    lineHeight: 20.5,
  },
  metaFootRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
    paddingHorizontal: 2,
  },
  speakerLabel: {
    color: palette.textMuted,
    fontSize: 11,
  },
  gateCard: {
    marginTop: 22,
    backgroundColor: palette.surface,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  gateTitle: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.35,
    lineHeight: 25,
    marginTop: 4,
  },
  gateSub: {
    color: palette.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 18,
  },
  tapInBtn: {
    width: '100%',
    height: 56,
    flexDirection: 'row',
    gap: 8,
    backgroundColor: palette.primary,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapInBtnText: {
    color: palette.textOnPrimary,
    fontSize: 15.5,
    fontWeight: '700',
  },
  realChatSection: {
    marginTop: 10,
  },
  icebreakerBox: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.border,
  },
  emptyRealChat: {
    color: palette.textSecondary,
    fontSize: 13.5,
    lineHeight: 19,
    marginBottom: 12,
  },
  icebreakerWrap: {
    gap: 9,
  },
  icebreakerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: palette.surfaceBlush,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  icebreakerText: {
    color: palette.primary,
    fontSize: 13.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  composerBar: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    backgroundColor: palette.bg,
  },
  composerInput: {
    flex: 1,
    height: 48,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.input,
    paddingHorizontal: 16,
    color: palette.text,
    fontSize: 14.5,
  },
  sendSquareBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.button,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendSquareBtnActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.36)',
    justifyContent: 'flex-end',
  },
  profileSheet: {
    maxHeight: '88%',
    backgroundColor: palette.surface,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border,
    marginBottom: 12,
  },
  profileSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
  },
  backSquareSmall: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileHeaderCaption: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  profileSheetClose: {
    color: palette.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  profileTitleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 12,
  },
  profileBigName: {
    color: palette.text,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  profileRoleSub: {
    color: palette.textSecondary,
    fontSize: 13.5,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: palette.surfaceBlush,
  },
  distanceBadgeText: {
    color: palette.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  profileGroup: {
    marginTop: 22,
  },
  sectionTitleIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 8,
  },
  profileSectionTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  profileSectionTitleInline: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  profileBodyText: {
    color: palette.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  sharedPillsLeft: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  tasteTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  tasteTagShared: {
    borderColor: palette.primary,
    backgroundColor: palette.surfaceBlush,
  },
  tasteTagText: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '500',
  },
  tasteTagTextShared: {
    color: palette.primary,
    fontWeight: '700',
  },
  playlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: palette.surfaceBlush,
    borderRadius: radii.card,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  playlistCover: {
    width: 46,
    height: 46,
    borderRadius: 10,
  },
  playlistName: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  playlistSub: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});
