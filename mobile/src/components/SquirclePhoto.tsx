import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { palette, radii, shadows } from '../theme';
import { LockBlurIcon } from './Icons';

interface SquirclePhotoProps {
  uri: string;
  size: number;
  height?: number;
  borderRadius?: number;
  blurred: boolean;
  badgeText?: string;
  topRightBadge?: React.ReactNode;
  bottomOverlay?: React.ReactNode;
  showBottomGradient?: boolean;
}

export const SquirclePhoto: React.FC<SquirclePhotoProps> = ({
  uri,
  size,
  height,
  borderRadius,
  blurred,
  badgeText,
  topRightBadge,
  bottomOverlay,
  showBottomGradient = false,
}) => {
  const h = height ?? size;
  const radius = borderRadius ?? radii.card;
  const blurOpacity = useRef(new Animated.Value(blurred ? 1 : 0)).current;
  const cardScale = useRef(new Animated.Value(1)).current;
  const prevBlurred = useRef(blurred);

  useEffect(() => {
    if (prevBlurred.current && !blurred) {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      }
      cardScale.setValue(0.95);
      Animated.parallel([
        Animated.timing(blurOpacity, {
          toValue: 0,
          duration: 460,
          useNativeDriver: true,
        }),
        Animated.spring(cardScale, {
          toValue: 1,
          damping: 20,
          stiffness: 240,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(blurOpacity, {
        toValue: blurred ? 1 : 0,
        duration: 240,
        useNativeDriver: true,
      }).start();
    }
    prevBlurred.current = blurred;
  }, [blurred, blurOpacity, cardScale]);

  return (
    <Animated.View
      style={[
        styles.frame,
        shadows.card,
        {
          width: size,
          height: h,
          borderRadius: radius,
          transform: [{ scale: cardScale }],
        },
      ]}
    >
      <Image
        source={{ uri }}
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius },
          Platform.OS === 'web' && blurred
            ? ({ filter: 'blur(22px) scale(1.09)' } as any)
            : null,
        ]}
        blurRadius={blurred ? (Platform.OS === 'android' ? 22 : 30) : 0}
        resizeMode="cover"
      />

      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { opacity: blurOpacity, borderRadius: radius, overflow: 'hidden' },
        ]}
      >
        <BlurView intensity={68} tint="light" style={StyleSheet.absoluteFill} />
        {badgeText ? (
          <View style={styles.frostedCenter}>
            <View style={styles.lockPill}>
              <LockBlurIcon color={palette.primary} size={13} />
              {badgeText !== 'lock' && (
                <Text style={styles.lockText} numberOfLines={1}>
                  {badgeText}
                </Text>
              )}
            </View>
          </View>
        ) : null}
      </Animated.View>

      {showBottomGradient && (
        <View pointerEvents="none" style={styles.scrimSvgWrap}>
          <Svg width={size} height={Math.round(h * 0.56)}>
            <Defs>
              <LinearGradient id="cardScrim" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#0D0E16" stopOpacity="0" />
                <Stop offset="0.58" stopColor="#0D0E16" stopOpacity="0.46" />
                <Stop offset="1" stopColor="#0D0E16" stopOpacity="0.84" />
              </LinearGradient>
            </Defs>
            <Rect
              x="0"
              y="0"
              width={size}
              height={Math.round(h * 0.56)}
              fill="url(#cardScrim)"
            />
          </Svg>
        </View>
      )}

      {topRightBadge && <View style={styles.topRightWrap}>{topRightBadge}</View>}
      {bottomOverlay && <View style={styles.bottomOverlay}>{bottomOverlay}</View>}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: palette.surfaceMuted,
    borderWidth: 1,
    borderColor: palette.border,
  },
  frostedCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(233, 64, 87, 0.22)',
  },
  lockText: {
    color: palette.text,
    fontSize: 11.5,
    fontWeight: '700',
  },
  scrimSvgWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  topRightWrap: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  bottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
