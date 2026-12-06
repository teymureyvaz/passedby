import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { palette, radii, shadows } from '../theme';
import {
  AiOrbitIcon,
  CheckIcon,
  CloseIcon,
  CrownProIcon,
  LocationPinIcon,
  SparksIcon,
} from './Icons';
import { ProRangeIllustration } from './Illustrations';
import { ScalePressable } from './ScalePressable';

interface Props {
  visible: boolean;
  requestedRangeMeters: number;
  onClose: () => void;
}

export const ProMembershipModal: React.FC<Props> = ({
  visible,
  requestedRangeMeters,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedPlan, setSelectedPlan] = useState<'annual' | 'monthly'>(
    'annual'
  );
  const [mockTapped, setMockTapped] = useState(false);

  useEffect(() => {
    if (visible) {
      setMockTapped(false);
    }
  }, [visible, requestedRangeMeters]);

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            shadows.card,
            { paddingBottom: Math.max(insets.bottom, 18) },
          ]}
        >
          <View style={styles.handle} />

          <View style={styles.topRow}>
            <View style={styles.proPill}>
              <CrownProIcon color={palette.primary} size={14} />
              <Text style={styles.proPillText}>PASSEDBY PRO</Text>
            </View>
            <ScalePressable style={styles.closeBtn} onPress={onClose}>
              <CloseIcon color={palette.textSecondary} size={15} />
            </ScalePressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <ProRangeIllustration width={254} height={156} />

            <Text style={styles.headline}>
              Activate {requestedRangeMeters}m Range
            </Text>
            <Text style={styles.subtitle}>
              100m discovery is always free. Upgrade to PassedBy Pro to expand
              your reach up to 500m—across entire campuses, parks, and streets.
            </Text>

            {/* Range Tier Visual Strip */}
            <View style={styles.tierCompareCard}>
              <View style={styles.tierRow}>
                <Text style={styles.tierLabel}>100m Range</Text>
                <View style={styles.freeTag}>
                  <Text style={styles.freeTagText}>Included · Free</Text>
                </View>
              </View>
              <View style={styles.tierDivider} />
              <View style={styles.tierRow}>
                <Text style={[styles.tierLabel, { color: palette.primary }]}>
                  200m · 300m · 500m Range
                </Text>
                <View style={styles.proMiniTag}>
                  <CrownProIcon color="#FFFFFF" size={11} />
                  <Text style={styles.proMiniTagText}>PRO</Text>
                </View>
              </View>
            </View>

            {/* Pro Perks */}
            <View style={styles.perksList}>
              <View style={styles.perkRow}>
                <View style={styles.perkIconBox}>
                  <LocationPinIcon color={palette.primary} size={17} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.perkTitle}>
                    200m – 500m Extended Discovery
                  </Text>
                  <Text style={styles.perkSub}>
                    Spot compatible people across the avenue, café terrace, or
                    university quad.
                  </Text>
                </View>
              </View>

              <View style={styles.perkRow}>
                <View style={styles.perkIconBox}>
                  <SparksIcon color={palette.primary} size={17} filled />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.perkTitle}>Priority Busy-Room Queue</Text>
                  <Text style={styles.perkSub}>
                    Your AI steps first in line when dozens of people gather in
                    the same venue.
                  </Text>
                </View>
              </View>

              <View style={styles.perkRow}>
                <View style={styles.perkIconBox}>
                  <AiOrbitIcon color={palette.primary} size={17} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.perkTitle}>Unlimited AI Rebuilds</Text>
                  <Text style={styles.perkSub}>
                    Refresh your Spotify soundtrack and AI voice anytime you
                    switch moods.
                  </Text>
                </View>
              </View>
            </View>

            {/* Plan Selector Cards */}
            <View style={styles.plansRow}>
              <ScalePressable
                style={[
                  styles.planCard,
                  selectedPlan === 'monthly' && styles.planCardActive,
                ]}
                onPress={() => setSelectedPlan('monthly')}
              >
                <Text style={styles.planName}>Monthly</Text>
                <Text style={styles.planPrice}>$9.99</Text>
                <Text style={styles.planSub}>per month</Text>
              </ScalePressable>

              <ScalePressable
                style={[
                  styles.planCard,
                  selectedPlan === 'annual' && styles.planCardActive,
                ]}
                onPress={() => setSelectedPlan('annual')}
              >
                <View style={styles.saveBadge}>
                  <Text style={styles.saveBadgeText}>SAVE 50%</Text>
                </View>
                <Text style={styles.planName}>Annual</Text>
                <Text style={styles.planPrice}>$4.99</Text>
                <Text style={styles.planSub}>per month · $59.88/yr</Text>
              </ScalePressable>
            </View>

            {mockTapped && (
              <View style={styles.mockNoticeCard}>
                <CheckIcon color={palette.primary} size={15} />
                <Text style={styles.mockNoticeText}>
                  PassedBy Pro billing will be connected soon. Your active range
                  stays on 100m (Free) for now.
                </Text>
              </View>
            )}

            <ScalePressable
              haptic="medium"
              style={[styles.primaryCta, shadows.primaryBtn]}
              onPress={() => setMockTapped(true)}
            >
              <CrownProIcon color="#FFFFFF" size={17} />
              <Text style={styles.primaryCtaText}>
                Get PassedBy Pro · Unlock {requestedRangeMeters}m
              </Text>
            </ScalePressable>

            <ScalePressable style={styles.keepFreeBtn} onPress={onClose}>
              <Text style={styles.keepFreeText}>
                Continue with 100m (Free)
              </Text>
            </ScalePressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 14, 24, 0.42)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: palette.surface,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  proPillText: {
    color: palette.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 8,
  },
  headline: {
    color: palette.text,
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  subtitle: {
    color: palette.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    paddingHorizontal: 6,
  },
  tierCompareCard: {
    marginTop: 16,
    backgroundColor: palette.bgSubtle,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierDivider: {
    height: 1,
    backgroundColor: palette.border,
    marginVertical: 9,
  },
  tierLabel: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  freeTag: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
    backgroundColor: palette.mintSoft,
  },
  freeTagText: {
    color: palette.mint,
    fontSize: 11,
    fontWeight: '700',
  },
  proMiniTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
    backgroundColor: palette.primary,
  },
  proMiniTagText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  perksList: {
    marginTop: 16,
    gap: 12,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  perkIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: palette.surfaceBlush,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  perkTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  perkSub: {
    color: palette.textSecondary,
    fontSize: 12.5,
    lineHeight: 17.5,
    marginTop: 1,
  },
  plansRow: {
    flexDirection: 'row',
    gap: 11,
    marginTop: 18,
  },
  planCard: {
    flex: 1,
    backgroundColor: palette.surface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: palette.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  planCardActive: {
    borderColor: palette.primary,
    backgroundColor: '#FFF9FA',
  },
  saveBadge: {
    position: 'absolute',
    top: -9,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: palette.primary,
  },
  saveBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  planName: {
    color: palette.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  planPrice: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 3,
  },
  planSub: {
    color: palette.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  mockNoticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  mockNoticeText: {
    flex: 1,
    color: palette.primary,
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  primaryCta: {
    marginTop: 16,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radii.button,
    backgroundColor: palette.primary,
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
  keepFreeBtn: {
    marginTop: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  keepFreeText: {
    color: palette.textSecondary,
    fontSize: 13.5,
    fontWeight: '600',
  },
});
