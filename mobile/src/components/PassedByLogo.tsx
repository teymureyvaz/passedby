import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { palette } from '../theme';

export {
  BellIcon,
  ChevronLeftIcon,
  DoubleCheckIcon,
  ProfileSlidersIcon as ProfileTabIcon,
  RadarIcon as RadarTabIcon,
  SearchIcon as SearchSvgIcon,
  SparksIcon as SparksTabIcon,
} from './Icons';

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  wordmarkSize?: number;
}

/**
 * PassedBy Brand Mark — Studio Vector Edition:
 * Porcelain blush squircle housing two fluid crossing trajectories and a 4-point rose-coral spark.
 */
export const PassedByLogo: React.FC<LogoProps> = ({
  size = 36,
  showWordmark = false,
  wordmarkSize = 20,
}) => {
  return (
    <View style={styles.row}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient
            id="pbMainGrad"
            x1="6"
            y1="58"
            x2="58"
            y2="6"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor="#8A2387" />
            <Stop offset="0.52" stopColor="#E94057" />
            <Stop offset="1" stopColor="#F27121" />
          </LinearGradient>
          <LinearGradient
            id="pbTileFill"
            x1="0"
            y1="0"
            x2="64"
            y2="64"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#FFF2F4" />
          </LinearGradient>
        </Defs>

        <Rect
          x="1.25"
          y="1.25"
          width="61.5"
          height="61.5"
          rx={18}
          fill="url(#pbTileFill)"
          stroke="#FAD4DA"
          strokeWidth="1.5"
        />

        {/* Upper-left sweeping S-curve trajectory */}
        <Path
          d="M 12 43 C 22 42, 23 28, 30 24 C 36 20, 39 18, 41 12"
          stroke="#323755"
          strokeWidth="3.6"
          strokeLinecap="round"
          fill="none"
        />

        {/* Lower-right sweeping S-curve trajectory in signature gradient */}
        <Path
          d="M 23 52 C 25 46, 28 44, 34 40 C 41 36, 42 22, 52 21"
          stroke="url(#pbMainGrad)"
          strokeWidth="3.6"
          strokeLinecap="round"
          fill="none"
        />

        {/* Central proximity 4-point spark */}
        <Path
          d="M 32 25.2 Q 32 32 38.8 32 Q 32 32 32 38.8 Q 32 32 25.2 32 Q 32 32 32 25.2 Z"
          fill="#E94057"
        />
      </Svg>

      {showWordmark && (
        <Text style={[styles.wordmark, { fontSize: wordmarkSize }]}>
          PassedBy
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmark: {
    color: palette.text,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
});
