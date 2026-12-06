import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { palette } from '../theme';

/**
 * Bespoke Multi-Layered Vector Editorial Illustrations for PassedBy.
 * Crafted in the exact #FFFFFF / #FDF1F3 / #E94057 / #323755 / #8A2387->#F27121 palette.
 */

export const CrossingPathsIllustration: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = 280, height = 224 }) => (
  <View style={styles.center}>
    <Svg width={width} height={height} viewBox="0 0 280 224" fill="none">
      <Defs>
        <RadialGradient id="cpGlow" cx="140" cy="112" r="102" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#E94057" stopOpacity="0.18" />
          <Stop offset="0.58" stopColor="#FDF1F3" stopOpacity="0.65" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="cpBrand" x1="42" y1="184" x2="238" y2="40" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#8A2387" />
          <Stop offset="0.5" stopColor="#E94057" />
          <Stop offset="1" stopColor="#F27121" />
        </LinearGradient>
      </Defs>

      {/* Soft Ambient Aura */}
      <Circle cx="140" cy="112" r="102" fill="url(#cpGlow)" />

      {/* Concentric 100m Proximity Rings */}
      <Circle
        cx="140"
        cy="112"
        r="88"
        stroke="#E94057"
        strokeOpacity="0.22"
        strokeWidth="1.3"
        strokeDasharray="5 6"
      />
      <Circle
        cx="140"
        cy="112"
        r="58"
        stroke="#E8E6EA"
        strokeWidth="1.3"
      />

      {/* Trajectory A (Deep Slate) */}
      <Path
        d="M 34 166 C 84 162, 96 96, 132 82 C 166 68, 188 52, 208 26"
        stroke="#323755"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Trajectory B (Brand Gradient) */}
      <Path
        d="M 72 198 C 92 172, 114 156, 148 142 C 184 128, 196 62, 246 58"
        stroke="url(#cpBrand)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Left Person Node Card */}
      <G>
        <Rect
          x="52"
          y="78"
          width="50"
          height="58"
          rx="14"
          fill="#FFFFFF"
          stroke="#E8E6EA"
          strokeWidth="1.5"
        />
        <Circle cx="77" cy="100" r="10" fill="#FDF1F3" stroke="#323755" strokeWidth="1.8" />
        <Path
          d="M 63 124 C 66 116, 71 113, 77 113 C 83 113, 88 116, 91 124"
          stroke="#323755"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </G>

      {/* Right Person Node Card */}
      <G>
        <Rect
          x="178"
          y="88"
          width="50"
          height="58"
          rx="14"
          fill="#FFFFFF"
          stroke="#FAD4DA"
          strokeWidth="1.5"
        />
        <Circle cx="203" cy="110" r="10" fill="#FDF1F3" stroke="#E94057" strokeWidth="1.8" />
        <Path
          d="M 189 134 C 192 126, 197 123, 203 123 C 209 123, 214 126, 217 134"
          stroke="#E94057"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </G>

      {/* Central Proximity Spark Medallion */}
      <Circle cx="140" cy="112" r="24" fill="#FFFFFF" stroke="#FAD4DA" strokeWidth="1.5" />
      <Circle cx="140" cy="112" r="18" fill="#FDF1F3" />
      <Path
        d="M 140 99 C 140.9 107.6, 144.4 111.1, 153 112 C 144.4 112.9, 140.9 116.4, 140 125 C 139.1 116.4, 135.6 112.9, 127 112 C 135.6 111.1, 139.1 107.6, 140 99 Z"
        fill="url(#cpBrand)"
      />

      {/* Floating Micro Sparks */}
      <Circle cx="116" cy="56" r="3" fill="#E94057" fillOpacity="0.55" />
      <Circle cx="168" cy="168" r="3.5" fill="#F27121" fillOpacity="0.5" />
      <Path
        d="M 218 42 V 50 M 214 46 H 222"
        stroke="#E94057"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </Svg>
  </View>
);

export const AiIcebreakerIllustration: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = 280, height = 224 }) => (
  <View style={styles.center}>
    <Svg width={width} height={height} viewBox="0 0 280 224" fill="none">
      <Defs>
        <RadialGradient id="aiGlow" cx="140" cy="112" r="98" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#E94057" stopOpacity="0.15" />
          <Stop offset="0.7" stopColor="#FDF1F3" stopOpacity="0.5" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="aiGrad" x1="60" y1="170" x2="220" y2="54" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#8A2387" />
          <Stop offset="0.52" stopColor="#E94057" />
          <Stop offset="1" stopColor="#F27121" />
        </LinearGradient>
      </Defs>

      <Circle cx="140" cy="112" r="98" fill="url(#aiGlow)" />

      {/* Connecting Dotted Orbit */}
      <Path
        d="M 64 152 C 94 188, 186 188, 216 152"
        stroke="#FAD4DA"
        strokeWidth="1.6"
        strokeDasharray="4 5"
      />

      {/* Incoming Blush Bubble (Top Left) */}
      <G>
        <Rect
          x="44"
          y="42"
          width="148"
          height="46"
          rx="15"
          fill="#FFFFFF"
          stroke="#FAD4DA"
          strokeWidth="1.5"
        />
        <Rect x="50" y="48" width="136" height="34" rx="11" fill="#FDF1F3" />
        <Circle cx="68" cy="65" r="7" fill="#E94057" fillOpacity="0.2" />
        <Circle cx="68" cy="65" r="3.2" fill="#E94057" />
        <Line x1="84" y1="60" x2="156" y2="60" stroke="#323755" strokeWidth="2.6" strokeLinecap="round" />
        <Line x1="84" y1="70" x2="132" y2="70" stroke="#E94057" strokeWidth="2.4" strokeLinecap="round" />
      </G>

      {/* Outgoing Cool Bubble (Middle Right) */}
      <G>
        <Rect
          x="88"
          y="98"
          width="150"
          height="46"
          rx="15"
          fill="#FFFFFF"
          stroke="#E8E6EA"
          strokeWidth="1.5"
        />
        <Rect x="94" y="104" width="138" height="34" rx="11" fill="#F3F3F3" />
        <Line x1="110" y1="116" x2="196" y2="116" stroke="#000000" strokeWidth="2.6" strokeLinecap="round" />
        <Line x1="110" y1="126" x2="164" y2="126" stroke="#ADAFBB" strokeWidth="2.4" strokeLinecap="round" />
        {/* Double Check */}
        <Path
          d="M 206 125 L 210 129 L 218 120"
          stroke="#E94057"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>

      {/* Bottom Match Chemistry Pill */}
      <G>
        <Rect
          x="86"
          y="158"
          width="108"
          height="34"
          rx="17"
          fill="url(#aiGrad)"
        />
        <Path
          d="M 110 169 C 110.5 173, 112 174.5, 116 175 C 112 175.5, 110.5 177, 110 181 C 109.5 177, 108 175.5, 104 175 C 108 174.5, 109.5 173, 110 169 Z"
          fill="#FFFFFF"
        />
        <Line x1="124" y1="175" x2="174" y2="175" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
      </G>

      {/* Floating Music & Book Micro Badges */}
      <Circle cx="216" cy="60" r="15" fill="#FFFFFF" stroke="#E8E6EA" strokeWidth="1.3" />
      <Path
        d="M 213 65 V 55 L 221 53.5 V 63.5"
        stroke="#E94057"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="211.5" cy="65" r="2" fill="#E94057" />
      <Circle cx="219.5" cy="63.5" r="2" fill="#E94057" />

      <Circle cx="62" cy="122" r="15" fill="#FFFFFF" stroke="#E8E6EA" strokeWidth="1.3" />
      <Path
        d="M 62 117 C 60 115.8, 57.5 115.6, 55.5 116.2 V 126.5 C 57.5 126, 60 126.2, 62 127.3 M 62 117 C 64 115.8, 66.5 115.6, 68.5 116.2 V 126.5 C 66.5 126, 64 126.2, 62 127.3"
        stroke="#323755"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </Svg>
  </View>
);

export const MutualUnblurIllustration: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = 260, height = 200 }) => (
  <View style={styles.center}>
    <Svg width={width} height={height} viewBox="0 0 260 200" fill="none">
      <Defs>
        <RadialGradient id="muGlow" cx="130" cy="100" r="92" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#E94057" stopOpacity="0.18" />
          <Stop offset="0.7" stopColor="#FDF1F3" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="muGrad" x1="80" y1="160" x2="195" y2="42" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#8A2387" />
          <Stop offset="0.52" stopColor="#E94057" />
          <Stop offset="1" stopColor="#F27121" />
        </LinearGradient>
      </Defs>

      <Circle cx="130" cy="100" r="92" fill="url(#muGlow)" />

      {/* Left Frosted Card (<100%) */}
      <G transform="rotate(-7 94 102)">
        <Rect
          x="52"
          y="46"
          width="84"
          height="112"
          rx="16"
          fill="#F8F6F8"
          stroke="#E8E6EA"
          strokeWidth="1.5"
        />
        <Circle cx="94" cy="88" r="18" fill="#E8E6EA" />
        <Rect x="70" y="116" width="48" height="8" rx="4" fill="#E8E6EA" />
        <Rect x="78" y="130" width="32" height="6" rx="3" fill="#E8E6EA" />
      </G>

      {/* Right Crisp Revealed Card (100%) */}
      <G transform="rotate(6 162 98)">
        <Rect
          x="118"
          y="40"
          width="88"
          height="116"
          rx="16"
          fill="#FFFFFF"
          stroke="url(#muGrad)"
          strokeWidth="2"
        />
        <Rect x="126" y="48" width="72" height="72" rx="12" fill="#FDF1F3" />
        {/* Stylized Portrait Silhouette */}
        <Circle cx="162" cy="76" r="13" fill="#E94057" fillOpacity="0.22" stroke="#E94057" strokeWidth="1.8" />
        <Path
          d="M 142 112 C 146 99, 153 95, 162 95 C 171 95, 178 99, 182 112"
          stroke="#E94057"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <Line x1="138" y1="133" x2="186" y2="133" stroke="#323755" strokeWidth="2.6" strokeLinecap="round" />
        <Line x1="148" y1="143" x2="176" y2="143" stroke="#E94057" strokeWidth="2.2" strokeLinecap="round" />
      </G>

      {/* Central Heart-Spark 100% Seal */}
      <Circle cx="130" cy="106" r="22" fill="url(#muGrad)" />
      <Path
        d="M 130 115.5 C 130 115.5, 119.5 108.8, 119.5 101.5 C 119.5 98.2, 122.1 95.6, 125.3 95.6 C 127.3 95.6, 129.1 96.6, 130 98.2 C 130.9 96.6, 132.7 95.6, 134.7 95.6 C 137.9 95.6, 140.5 98.2, 140.5 101.5 C 140.5 108.8, 130 115.5, 130 115.5 Z"
        fill="#FFFFFF"
      />
    </Svg>
  </View>
);

export const SoundwaveVinylIllustration: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = 250, height = 104 }) => (
  <View style={styles.center}>
    <Svg width={width} height={height} viewBox="0 0 250 104" fill="none">
      <Defs>
        <LinearGradient id="svGrad" x1="20" y1="90" x2="220" y2="14" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#8A2387" />
          <Stop offset="0.5" stopColor="#E94057" />
          <Stop offset="1" stopColor="#F27121" />
        </LinearGradient>
      </Defs>

      {/* Album Sleeve */}
      <Rect
        x="42"
        y="16"
        width="72"
        height="72"
        rx="15"
        fill="#FDF1F3"
        stroke="#FAD4DA"
        strokeWidth="1.5"
      />
      <Path
        d="M 78 36 C 78.7 45, 82 48.3, 91 49 C 82 49.7, 78.7 53, 78 62 C 77.3 53, 74 49.7, 65 49 C 74 48.3, 77.3 45, 78 36 Z"
        fill="#E94057"
      />

      {/* Vinyl Disc Peeking Out */}
      <Circle cx="122" cy="52" r="32" fill="#323755" />
      <Circle cx="122" cy="52" r="24" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
      <Circle cx="122" cy="52" r="17" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
      <Circle cx="122" cy="52" r="10" fill="url(#svGrad)" />
      <Circle cx="122" cy="52" r="3" fill="#FFFFFF" />

      {/* Expressive Equalizer Waveform */}
      {[
        { x: 168, h: 20 },
        { x: 177, h: 36 },
        { x: 186, h: 50 },
        { x: 195, h: 28 },
        { x: 204, h: 42 },
        { x: 213, h: 18 },
      ].map((bar) => (
        <Line
          key={bar.x}
          x1={bar.x}
          y1={52 - bar.h / 2}
          x2={bar.x}
          y2={52 + bar.h / 2}
          stroke="url(#svGrad)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      ))}
    </Svg>
  </View>
);

export const CultureAtlasIllustration: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = 250, height = 104 }) => (
  <View style={styles.center}>
    <Svg width={width} height={height} viewBox="0 0 250 104" fill="none">
      {/* Dashed Travel Arc */}
      <Path
        d="M 32 76 C 78 20, 172 20, 218 76"
        stroke="#FAD4DA"
        strokeWidth="1.6"
        strokeDasharray="4 5"
      />

      {/* Cinema Frame Card (Left) */}
      <G transform="rotate(-8 76 54)">
        <Rect
          x="48"
          y="26"
          width="56"
          height="56"
          rx="13"
          fill="#FFFFFF"
          stroke="#E8E6EA"
          strokeWidth="1.5"
        />
        <Rect x="56" y="36" width="40" height="36" rx="7" fill="#FDF1F3" />
        <Path d="M 72 47 L 83 54 L 72 61 Z" fill="#E94057" />
      </G>

      {/* Open Hardcover Book (Center) */}
      <G>
        <Rect
          x="96"
          y="22"
          width="58"
          height="60"
          rx="14"
          fill="#E94057"
        />
        <Path
          d="M 125 36 C 120 33, 113 32.5, 107 34 V 66 C 113 64.5, 120 65, 125 68 M 125 36 C 130 33, 137 32.5, 143 34 V 66 C 137 64.5, 130 65, 125 68 M 125 36 V 68"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>

      {/* Compass / City Pin Card (Right) */}
      <G transform="rotate(8 174 54)">
        <Rect
          x="146"
          y="26"
          width="56"
          height="56"
          rx="13"
          fill="#FFFFFF"
          stroke="#E8E6EA"
          strokeWidth="1.5"
        />
        <Circle cx="174" cy="54" r="15" fill="#FDF1F3" stroke="#323755" strokeWidth="1.6" />
        <Path d="M 174 44 L 177.5 54 L 174 64 L 170.5 54 Z" fill="#E94057" />
      </G>
    </Svg>
  </View>
);

export const VoicePersonaIllustration: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = 250, height = 104 }) => (
  <View style={styles.center}>
    <Svg width={width} height={height} viewBox="0 0 250 104" fill="none">
      {/* Left Bubble */}
      <Rect
        x="38"
        y="20"
        width="112"
        height="42"
        rx="14"
        fill="#FDF1F3"
        stroke="#FAD4DA"
        strokeWidth="1.5"
      />
      <Line x1="56" y1="36" x2="124" y2="36" stroke="#E94057" strokeWidth="2.6" strokeLinecap="round" />
      <Line x1="56" y1="47" x2="98" y2="47" stroke="#323755" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />

      {/* Overlapping Right Voice Bubble */}
      <Rect
        x="104"
        y="44"
        width="108"
        height="44"
        rx="14"
        fill="#FFFFFF"
        stroke="#E94057"
        strokeWidth="1.6"
      />
      {[
        { x: 126, h: 10 },
        { x: 135, h: 20 },
        { x: 144, h: 14 },
        { x: 153, h: 24 },
        { x: 162, h: 16 },
        { x: 171, h: 10 },
      ].map((b) => (
        <Line
          key={b.x}
          x1={b.x}
          y1={66 - b.h / 2}
          x2={b.x}
          y2={66 + b.h / 2}
          stroke="#E94057"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ))}
      <Path
        d="M 190 58 C 190.5 63, 192.5 65, 197.5 65.5 C 192.5 66, 190.5 68, 190 73 C 189.5 68, 187.5 66, 182.5 65.5 C 187.5 65, 189.5 63, 190 58 Z"
        fill="#E94057"
      />
    </Svg>
  </View>
);

export const EmptySparksIllustration: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = 220, height = 164 }) => (
  <View style={styles.center}>
    <Svg width={width} height={height} viewBox="0 0 220 164" fill="none">
      <Defs>
        <RadialGradient id="esGlow" cx="110" cy="84" r="76" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#E94057" stopOpacity="0.14" />
          <Stop offset="0.7" stopColor="#FDF1F3" stopOpacity="0.6" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
      </Defs>

      <Circle cx="110" cy="84" r="74" fill="url(#esGlow)" />
      <Ellipse
        cx="110"
        cy="126"
        rx="74"
        ry="16"
        stroke="#FAD4DA"
        strokeWidth="1.4"
        strokeDasharray="4 5"
      />
      <Ellipse cx="110" cy="126" rx="46" ry="9" stroke="#E8E6EA" strokeWidth="1.3" />

      {/* Left Coffee Cup Card */}
      <G>
        <Rect
          x="56"
          y="74"
          width="42"
          height="46"
          rx="12"
          fill="#FFFFFF"
          stroke="#E8E6EA"
          strokeWidth="1.5"
        />
        <Path
          d="M 67 92 H 85 V 102 C 85 107, 81 111, 76 111 C 71 111, 67 107, 67 102 V 92 Z"
          fill="#FDF1F3"
          stroke="#323755"
          strokeWidth="1.6"
        />
        <Path d="M 85 95 H 88 C 90 95, 91.5 96.5, 91.5 98.5 C 91.5 100.5, 90 102, 88 102 H 85" stroke="#323755" strokeWidth="1.6" />
      </G>

      {/* Right Coffee Cup Card */}
      <G>
        <Rect
          x="122"
          y="74"
          width="42"
          height="46"
          rx="12"
          fill="#FFFFFF"
          stroke="#FAD4DA"
          strokeWidth="1.5"
        />
        <Path
          d="M 133 92 H 151 V 102 C 151 107, 147 111, 142 111 C 137 111, 133 107, 133 102 V 92 Z"
          fill="#FDF1F3"
          stroke="#E94057"
          strokeWidth="1.6"
        />
        <Path d="M 151 95 H 154 C 156 95, 157.5 96.5, 157.5 98.5 C 157.5 100.5, 156 102, 154 102 H 151" stroke="#E94057" strokeWidth="1.6" />
      </G>

      {/* Central Floating Spark */}
      <Circle cx="110" cy="54" r="18" fill="#FFFFFF" stroke="#FAD4DA" strokeWidth="1.4" />
      <Path
        d="M 110 43 C 110.7 50, 113 52.3, 120 53 C 113 53.7, 110.7 56, 110 63 C 109.3 56, 107 53.7, 100 53 C 107 52.3, 109.3 50, 110 43 Z"
        fill={palette.primary}
      />
    </Svg>
  </View>
);

export const ProRangeIllustration: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = 260, height = 166 }) => (
  <View style={styles.center}>
    <Svg width={width} height={height} viewBox="0 0 260 166" fill="none">
      <Defs>
        <RadialGradient
          id="proAura"
          cx="130"
          cy="94"
          r="96"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#E94057" stopOpacity="0.22" />
          <Stop offset="0.58" stopColor="#FDF1F3" stopOpacity="0.65" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient
          id="proBrandGrad"
          x1="44"
          y1="146"
          x2="216"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#8A2387" />
          <Stop offset="0.5" stopColor="#E94057" />
          <Stop offset="1" stopColor="#F27121" />
        </LinearGradient>
      </Defs>

      <Circle cx="130" cy="94" r="92" fill="url(#proAura)" />

      {/* 500m Outer Pro Arc */}
      <Path
        d="M 28 134 C 38 64, 92 24, 130 24 C 168 24, 222 64, 232 134"
        stroke="url(#proBrandGrad)"
        strokeWidth="2"
        strokeDasharray="6 6"
        strokeLinecap="round"
      />

      {/* 300m Mid Pro Arc */}
      <Path
        d="M 56 134 C 64 82, 98 52, 130 52 C 162 52, 196 82, 204 134"
        stroke="#E94057"
        strokeOpacity="0.4"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* 100m Inner Arc */}
      <Path
        d="M 86 134 C 92 102, 110 82, 130 82 C 150 82, 168 102, 174 134"
        stroke="#E8E6EA"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Orbiting Distant Match Nodes Unlocked by Pro */}
      <Circle cx="56" cy="68" r="12" fill="#FFFFFF" stroke="#FAD4DA" strokeWidth="1.5" />
      <Circle cx="56" cy="68" r="4.5" fill="#8A2387" />

      <Circle cx="204" cy="64" r="13" fill="#FFFFFF" stroke="#FAD4DA" strokeWidth="1.5" />
      <Path
        d="M 204 58 C 204.5 62, 206 63.5, 210 64 C 206 64.5, 204.5 66, 204 70 C 203.5 66, 202 64.5, 198 64 C 202 63.5, 203.5 62, 204 58 Z"
        fill="#F27121"
      />

      {/* Central Pro Crown Medallion */}
      <Circle cx="130" cy="112" r="28" fill="url(#proBrandGrad)" />
      <Path
        d="M 118 119 L 116.5 105.5 L 124 111 L 130 102 L 136 111 L 143.5 105.5 L 142 119 H 118 Z"
        fill="#FFFFFF"
      />
      <Line
        x1="120"
        y1="123"
        x2="140"
        y2="123"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </Svg>
  </View>
);

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
