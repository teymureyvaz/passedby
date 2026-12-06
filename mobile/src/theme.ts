import { Platform, ViewStyle } from 'react-native';

/**
 * PassedBy Design Tokens — Inspired by the Nestle Figma UI Kit:
 * Crisp #FFFFFF canvas, #E94057 rose-coral primary accent, #E8E6EA 1px hairline borders,
 * #F3F3F3 soft secondary fills, #000000 / #323755 / #ADAFBB typography, and 15px radii.
 */
export const palette = {
  bg: '#FFFFFF',
  bgSubtle: '#FAFAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F3F3F3',
  surfaceBlush: '#FDF1F3',
  surfaceElevated: '#FFFFFF',
  surfaceHighlight: '#FCE8EB',
  border: '#E8E6EA',
  borderStrong: '#D9D6DE',
  borderAccent: '#E94057',

  text: '#000000',
  textSecondary: '#323755',
  textMuted: '#ADAFBB',
  textOnPrimary: '#FFFFFF',

  // Primary Brand Accent (#E94057) + Signature Gradient Stops
  primary: '#E94057',
  primarySoft: 'rgba(233, 64, 87, 0.10)',
  primaryGlow: 'rgba(233, 64, 87, 0.20)',
  gradientPurple: '#8A2387',
  gradientOrange: '#F27121',

  // Semantic accents
  amber: '#E94057', // Mapped cleanly for legacy accent references
  amberSoft: 'rgba(233, 64, 87, 0.10)',
  amberGlow: 'rgba(233, 64, 87, 0.08)',
  rose: '#E94057',
  roseSoft: '#FDF1F3',
  mint: '#18A974',
  mintSoft: 'rgba(24, 169, 116, 0.11)',
  darkInk: '#FFFFFF',
};

export const radii = {
  card: 15,
  button: 15,
  input: 15,
  chip: 15,
  sheet: 30,
};

export const shadows: Record<'primaryBtn' | 'card', ViewStyle> = {
  primaryBtn: Platform.select({
    ios: {
      shadowColor: '#E94057',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.22,
      shadowRadius: 15,
    },
    android: {
      elevation: 6,
    },
    default: {
      shadowColor: '#E94057',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 15,
    },
  }) as ViewStyle,
  card: Platform.select({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.06,
      shadowRadius: 24,
    },
    android: {
      elevation: 3,
    },
    default: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.06,
      shadowRadius: 24,
    },
  }) as ViewStyle,
};

export const CANDID_PORTRAITS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
];
