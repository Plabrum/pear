// Centralized SVG icon set — the single source, avoiding re-declaration across
// callsites. Colors come from design tokens via @/constants/theme (escape-hatch
// use: SVG stroke/fill props can't take className).
import Svg, { Path } from 'react-native-svg';
import Feather from 'react-native-vector-icons/Feather';

import { colors } from '@/constants/theme';

export type IconProps = { color?: string; size?: number };

// ── Navigation / chat icons ───────────────────────────────────────────────────

export function BackIcon({ color = colors.ink, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 18l-6-6 6-6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SendIcon({ color = colors.ink, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12h14M13 6l6 6-6 6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SettingsIcon({ color = colors.inkMid, size = 16 }: IconProps) {
  return <Feather name="settings" size={size} color={color} />;
}

// ── Photo-edit icons ──────────────────────────────────────────────────────────

export function PlusIcon({ color = colors.leaf, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function ArrowUpIcon({ color = colors.white, size = 12 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 19V5M5 12l7-7 7 7"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function XIcon({ color = colors.white, size = 12 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}
