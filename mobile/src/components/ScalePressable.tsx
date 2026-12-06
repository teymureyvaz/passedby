import * as Haptics from 'expo-haptics';
import React, { useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';

interface Props extends PressableProps {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: 'light' | 'medium' | 'none';
  children: React.ReactNode;
}

export const ScalePressable: React.FC<Props> = ({
  style,
  scaleTo = 0.97,
  haptic = 'light',
  onPressIn,
  onPressOut,
  disabled,
  hitSlop = 6,
  children,
  ...rest
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const flat = (StyleSheet.flatten(style) || {}) as ViewStyle;
  const {
    flex,
    flexGrow,
    flexShrink,
    flexBasis,
    alignSelf,
    marginTop,
    marginBottom,
    ...restVisual
  } = flat;

  const outerLayoutStyle: ViewStyle = {
    ...(flex !== undefined ? { flex } : {}),
    ...(flexGrow !== undefined ? { flexGrow } : {}),
    ...(flexShrink !== undefined ? { flexShrink } : {}),
    ...(flexBasis !== undefined ? { flexBasis } : {}),
    ...(alignSelf !== undefined ? { alignSelf } : {}),
    ...(flat.width !== undefined ? { width: flat.width } : {}),
    ...(marginTop !== undefined ? { marginTop } : {}),
    ...(marginBottom !== undefined ? { marginBottom } : {}),
  };

  const innerVisualStyle: ViewStyle = {
    ...restVisual,
    ...(flex !== undefined && restVisual.width === undefined
      ? { width: '100%' }
      : {}),
  };

  const handlePressIn: PressableProps['onPressIn'] = (e) => {
    Animated.spring(scale, {
      toValue: scaleTo,
      damping: 24,
      stiffness: 360,
      mass: 0.7,
      useNativeDriver: true,
    }).start();

    if (Platform.OS !== 'web' && haptic !== 'none') {
      Haptics.impactAsync(
        haptic === 'medium'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light
      ).catch(() => {});
    }
    onPressIn?.(e);
  };

  const handlePressOut: PressableProps['onPressOut'] = (e) => {
    Animated.spring(scale, {
      toValue: 1,
      damping: 22,
      stiffness: 300,
      mass: 0.7,
      useNativeDriver: true,
    }).start();
    onPressOut?.(e);
  };

  return (
    <Pressable
      disabled={disabled}
      hitSlop={hitSlop}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        outerLayoutStyle,
        Platform.OS === 'web' && !disabled
          ? ({ cursor: 'pointer' } as any)
          : null,
      ]}
      {...rest}
    >
      <Animated.View
        style={[
          innerVisualStyle,
          disabled && { opacity: 0.45 },
          { transform: [{ scale }] },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};
