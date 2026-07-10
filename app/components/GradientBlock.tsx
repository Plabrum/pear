import type { ReactNode } from 'react';
import LinearGradient from 'react-native-linear-gradient';
import type { ViewStyle } from 'react-native';
import { View, Text } from '@/lib/tw';
import { colors } from '@/constants/theme';

export function gradientFor(seed: string = 'A'): readonly [string, string] {
  const code = String(seed)
    .split('')
    .reduce((a, c) => a + c.charCodeAt(0), 0);
  return colors.gradientPalettes[code % colors.gradientPalettes.length];
}

type Props = {
  name?: string;
  size?: number;
  width?: number | string;
  height?: number | string;
  ratio?: number;
  radius?: number;
  showInitial?: boolean;
  className?: string;
  children?: ReactNode;
};

export function GradientBlock({
  name = 'A',
  size,
  width,
  height,
  ratio,
  radius = 12,
  showInitial = false,
  className,
  children,
}: Props) {
  const [c1, c2] = gradientFor(name);
  const initial = String(name).trim().charAt(0).toUpperCase();
  const w = size ?? width ?? '100%';
  const h = size ?? height ?? (ratio ? undefined : '100%');
  const initialFontSize = typeof w === 'number' ? Math.round(w * 0.42) : 64;

  const style: ViewStyle = {
    width: w as ViewStyle['width'],
    height: h as ViewStyle['height'],
    aspectRatio: ratio,
    borderRadius: radius,
    overflow: 'hidden',
  };

  return (
    <View className={className} style={style}>
      <LinearGradient
        colors={[c1, c2]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: colors.overlayWhite08,
        }}
      />
      {showInitial ? (
        <View className="absolute bottom-1 left-3">
          <Text
            className="font-serif text-white"
            style={{ fontSize: initialFontSize, lineHeight: initialFontSize, letterSpacing: -1 }}
          >
            {initial}
          </Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}
