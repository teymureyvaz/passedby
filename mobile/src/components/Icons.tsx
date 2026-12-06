import React from 'react';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { palette } from '../theme';

export interface IconProps {
  color?: string;
  size?: number;
  filled?: boolean;
}

/**
 * Studio-crafted 24x24 geometric icon set for PassedBy.
 * Uniform 1.9px rounded strokes, optical balance, and optional duotone blush accents.
 */

export const HomeSparkIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 22,
  filled = false,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4.2 10.6L11.15 4.55C11.64 4.12 12.36 4.12 12.85 4.55L19.8 10.6C20.12 10.88 20.3 11.28 20.3 11.7V18.4C20.3 19.45 19.45 20.3 18.4 20.3H5.6C4.55 20.3 3.7 19.45 3.7 18.4V11.7C3.7 11.28 3.88 10.88 4.2 10.6Z"
      fill={filled ? color : 'none'}
      fillOpacity={filled ? 0.14 : 0}
      stroke={color}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <Path
      d="M12 9.4C12.32 11.75 13.75 13.18 16.1 13.5C13.75 13.82 12.32 15.25 12 17.6C11.68 15.25 10.25 13.82 7.9 13.5C10.25 13.18 11.68 11.75 12 9.4Z"
      fill={color}
    />
  </Svg>
);

export const RadarIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 22,
  filled = false,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled && (
      <Circle cx="12" cy="12" r="9.5" fill={color} fillOpacity={0.12} />
    )}
    <Circle
      cx="12"
      cy="12"
      r="9.2"
      stroke={color}
      strokeWidth="1.85"
      strokeOpacity={filled ? 0.95 : 0.65}
    />
    <Circle
      cx="12"
      cy="12"
      r="5.3"
      stroke={color}
      strokeWidth="1.85"
      strokeDasharray={filled ? undefined : '2.5 2.5'}
    />
    <Circle cx="12" cy="12" r="2.3" fill={color} />
    <Circle cx="17.2" cy="7.2" r="1.5" fill={color} />
  </Svg>
);

export const SparksIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 22,
  filled = false,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2.8C12.55 7.75 16.25 11.45 21.2 12C16.25 12.55 12.55 16.25 12 21.2C11.45 16.25 7.75 12.55 2.8 12C7.75 11.45 11.45 7.75 12 2.8Z"
      fill={filled ? color : 'none'}
      fillOpacity={filled ? 0.16 : 0}
      stroke={color}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <Path
      d="M18.5 3.5V6.5M17 5H20"
      stroke={color}
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </Svg>
);

export const ProfileSlidersIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 22,
  filled = false,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="12"
      cy="8.2"
      r="3.8"
      fill={filled ? color : 'none'}
      fillOpacity={filled ? 0.16 : 0}
      stroke={color}
      strokeWidth="1.9"
    />
    <Path
      d="M4.8 19.6C6.15 16.4 8.75 14.8 12 14.8C15.25 14.8 17.85 16.4 19.2 19.6"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </Svg>
);

export const BellIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 20,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M17.8 9.6C17.8 6.4 15.2 3.8 12 3.8C8.8 3.8 6.2 6.4 6.2 9.6C6.2 14.6 4.3 16.3 4.3 16.3H19.7C19.7 16.3 17.8 14.6 17.8 9.6Z"
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <Path
      d="M9.8 19.3C10.35 20.25 11.1 20.7 12 20.7C12.9 20.7 13.65 20.25 14.2 19.3"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </Svg>
);

export const ChevronLeftIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 20,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M14.5 6L8.5 12L14.5 18"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 18,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9.5 6L15.5 12L9.5 18"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({
  color = palette.textSecondary,
  size = 18,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6.5 9.5L12 15L17.5 9.5"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const CloseIcon: React.FC<IconProps> = ({
  color = palette.textSecondary,
  size = 15,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7 7L17 17M17 7L7 17"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </Svg>
);

export const PlusIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 16,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 5.5V18.5M5.5 12H18.5"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </Svg>
);

export const CheckIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 15,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 12.5L9.6 17L19 7.5"
      stroke={color}
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const DoubleCheckIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 15,
}) => (
  <Svg width={size} height={size} viewBox="0 0 20 14" fill="none">
    <Path
      d="M1.5 7.5L5.2 11.2L13 3"
      stroke={color}
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M7 7.5L10.7 11.2L18.5 3"
      stroke={color}
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const SearchIcon: React.FC<IconProps> = ({
  color = palette.textMuted,
  size = 18,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="6.8" stroke={color} strokeWidth="2" />
    <Path
      d="M16.2 16.2L20 20"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
    />
  </Svg>
);

export const SendPlaneIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 19,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20.6 3.4L10.2 13.8M20.6 3.4L14.3 20.6L10.2 13.8M20.6 3.4L3.4 9.7L10.2 13.8"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const LockBlurIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 14,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="5"
      y="10.5"
      width="14"
      height="10"
      rx="3.2"
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth="1.9"
    />
    <Path
      d="M8.5 10.5V7.8C8.5 5.87 10.07 4.3 12 4.3C13.93 4.3 15.5 5.87 15.5 7.8V10.5"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </Svg>
);

export const UnlockHeartIcon: React.FC<IconProps> = ({
  color = '#FFFFFF',
  size = 18,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 20.2C12 20.2 4.5 15.3 4.5 9.6C4.5 7.05 6.5 5 9 5C10.52 5 11.86 5.76 12 6.95C12.14 5.76 13.48 5 15 5C17.5 5 19.5 7.05 19.5 9.6C19.5 15.3 12 20.2 12 20.2Z"
      fill={color}
      fillOpacity={0.22}
      stroke={color}
      strokeWidth="1.95"
      strokeLinejoin="round"
    />
  </Svg>
);

export const LocationPinIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 15,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 20.8C12 20.8 18.2 15.2 18.2 9.9C18.2 6.48 15.42 3.7 12 3.7C8.58 3.7 5.8 6.48 5.8 9.9C5.8 15.2 12 20.8 12 20.8Z"
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="9.8" r="2.2" fill={color} />
  </Svg>
);

export const RefreshPulseIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 16,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4.8 12C4.8 8.02 8.02 4.8 12 4.8C14.65 4.8 16.96 6.23 18.2 8.36M19.2 12C19.2 15.98 15.98 19.2 12 19.2C9.35 19.2 7.04 17.77 5.8 15.64"
      stroke={color}
      strokeWidth="1.95"
      strokeLinecap="round"
    />
    <Path
      d="M18.5 4.8V8.6H14.7M5.5 19.2V15.4H9.3"
      stroke={color}
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const CameraPhotoIcon: React.FC<IconProps> = ({
  color = '#FFFFFF',
  size = 17,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 8.5C4 7.4 4.9 6.5 6 6.5H7.6L9.1 4.6H14.9L16.4 6.5H18C19.1 6.5 20 7.4 20 8.5V17.5C20 18.6 19.1 19.5 18 19.5H6C4.9 19.5 4 18.6 4 17.5V8.5Z"
      stroke={color}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="13" r="3.2" stroke={color} strokeWidth="1.9" />
  </Svg>
);

export const EyePreviewIcon: React.FC<IconProps & { crossed?: boolean }> = ({
  color = palette.primary,
  size = 16,
  crossed = false,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2.8 12C4.6 7.8 8 5.5 12 5.5C16 5.5 19.4 7.8 21.2 12C19.4 16.2 16 18.5 12 18.5C8 18.5 4.6 16.2 2.8 12Z"
      stroke={color}
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="12" r="2.6" stroke={color} strokeWidth="1.85" />
    {crossed && (
      <Path
        d="M4.5 19.5L19.5 4.5"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    )}
  </Svg>
);

export const MusicNoteIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 17,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 17.5V6.2L19 4.2V15.5"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx="6.6"
      cy="17.6"
      r="2.4"
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth="1.85"
    />
    <Circle
      cx="16.6"
      cy="15.6"
      r="2.4"
      fill={color}
      fillOpacity={0.16}
      stroke={color}
      strokeWidth="1.85"
    />
  </Svg>
);

export const SpotifyWaveIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 18,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="12"
      cy="12"
      r="9.2"
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth="1.85"
    />
    <Path
      d="M7.5 9.8C10.5 8.8 14.2 9.1 16.8 10.6M8.2 12.8C10.7 12 13.6 12.3 15.8 13.5M9 15.6C11 15 13.1 15.2 14.8 16.1"
      stroke={color}
      strokeWidth="1.85"
      strokeLinecap="round"
    />
  </Svg>
);

export const BookOpenIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 17,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 6.5C10.2 5.2 7.4 4.8 4.2 5.4V18.2C7.4 17.6 10.2 18 12 19.3M12 6.5C13.8 5.2 16.6 4.8 19.8 5.4V18.2C16.6 17.6 13.8 18 12 19.3M12 6.5V19.3"
      stroke={color}
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const FilmReelIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 17,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="3.5"
      y="5"
      width="17"
      height="14"
      rx="3"
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth="1.85"
    />
    <Path
      d="M7.5 5V19M16.5 5V19M3.5 9.5H7.5M16.5 9.5H20.5M3.5 14.5H7.5M16.5 14.5H20.5"
      stroke={color}
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </Svg>
);

export const GlobeCompassIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 17,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="8.8" stroke={color} strokeWidth="1.85" />
    <Path
      d="M3.5 12H20.5M12 3.3C14.4 5.8 15.6 8.8 15.6 12C15.6 15.2 14.4 18.2 12 20.7C9.6 18.2 8.4 15.2 8.4 12C8.4 8.8 9.6 5.8 12 3.3Z"
      stroke={color}
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ChatVoiceIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 17,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4.2 11.5C4.2 7.36 7.69 4 12 4C16.31 4 19.8 7.36 19.8 11.5C19.8 15.64 16.31 19 12 19C10.64 19 9.35 18.66 8.23 18.06L4.5 19.3L5.64 15.95C4.73 14.68 4.2 13.15 4.2 11.5Z"
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <Path
      d="M9 11.5V12.5M12 9.2V13.8M15 10.5V12.5"
      stroke={color}
      strokeWidth="1.95"
      strokeLinecap="round"
    />
  </Svg>
);

export const AiOrbitIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 17,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="8.8" stroke={color} strokeWidth="1.75" strokeDasharray="3 3" />
    <Path
      d="M12 6.8C12.35 9.85 14.15 11.65 17.2 12C14.15 12.35 12.35 14.15 12 17.2C11.65 14.15 9.85 12.35 6.8 12C9.85 11.65 11.65 9.85 12 6.8Z"
      fill={color}
      fillOpacity={0.2}
      stroke={color}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </Svg>
);

export const CoffeeCupIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 16,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 9H16V14.5C16 17.54 13.54 20 10.5 20C7.46 20 5 17.54 5 14.5V9Z"
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <Path
      d="M16 10.2H17.8C19.3 10.2 20.5 11.4 20.5 12.9C20.5 14.4 19.3 15.6 17.8 15.6H16M8.5 4.8V6.6M12.5 4.8V6.6"
      stroke={color}
      strokeWidth="1.85"
      strokeLinecap="round"
    />
  </Svg>
);

export const BriefcaseCraftIcon: React.FC<IconProps> = ({
  color = palette.textSecondary,
  size = 15,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="3.5"
      y="7.5"
      width="17"
      height="12"
      rx="3"
      stroke={color}
      strokeWidth="1.85"
    />
    <Path
      d="M9 7.5V5.8C9 4.8 9.8 4 10.8 4H13.2C14.2 4 15 4.8 15 5.8V7.5"
      stroke={color}
      strokeWidth="1.85"
    />
  </Svg>
);

export const ServerCloudIcon: React.FC<IconProps> = ({
  color = palette.textSecondary,
  size = 16,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="4"
      y="5"
      width="16"
      height="6"
      rx="2.4"
      stroke={color}
      strokeWidth="1.85"
    />
    <Rect
      x="4"
      y="13"
      width="16"
      height="6"
      rx="2.4"
      stroke={color}
      strokeWidth="1.85"
    />
    <Circle cx="8" cy="8" r="1" fill={color} />
    <Circle cx="8" cy="16" r="1" fill={color} />
  </Svg>
);

export const CrownProIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 15,
  filled = true,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4.2 17.8L3.2 8.2L8.4 12.1L12 6.2L15.6 12.1L20.8 8.2L19.8 17.8H4.2Z"
      fill={filled ? color : 'none'}
      fillOpacity={filled ? 0.18 : 0}
      stroke={color}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <Path
      d="M5 20.2H19"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </Svg>
);

export const MoonPauseIcon: React.FC<IconProps> = ({
  color = palette.textSecondary,
  size = 18,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19.5 14.4C18.3 14.85 17 15.1 15.6 15.1C10.25 15.1 5.9 10.75 5.9 5.4C5.9 4.65 5.98 3.92 6.14 3.22C3.92 4.78 2.5 7.36 2.5 10.3C2.5 15.1 6.4 19 11.2 19C14.82 19 17.92 16.79 19.5 14.4Z"
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
  </Svg>
);

export const LogOutIcon: React.FC<IconProps> = ({
  color = palette.primary,
  size = 17,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M10 4.5H6.8C5.53 4.5 4.5 5.53 4.5 6.8V17.2C4.5 18.47 5.53 19.5 6.8 19.5H10M15.5 16L19.5 12L15.5 8M9.5 12H19.2"
      stroke={color}
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Gradient Story Ring Wrapper SVG used on Radar & Chat Header Avatars
 */
export const StoryRingSvg: React.FC<{ size: number; strokeWidth?: number }> = ({
  size,
  strokeWidth = 2.4,
}) => {
  const half = size / 2;
  const r = half - strokeWidth;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <LinearGradient
          id="pbStoryRing"
          x1="0"
          y1={String(size)}
          x2={String(size)}
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#8A2387" />
          <Stop offset="0.52" stopColor="#E94057" />
          <Stop offset="1" stopColor="#F27121" />
        </LinearGradient>
      </Defs>
      <Circle
        cx={half}
        cy={half}
        r={r}
        stroke="url(#pbStoryRing)"
        strokeWidth={strokeWidth}
        fill="#FFFFFF"
      />
    </Svg>
  );
};
