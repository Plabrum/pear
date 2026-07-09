import { useRef, useState } from 'react';
import { Animated, Image, StyleSheet } from 'react-native';
import type { ImageProps, ImageResizeMode, ImageStyle, StyleProp } from 'react-native';

type Props = {
  uri: string;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  blurRadius?: number;
  /** Crossfade duration in ms. Matches expo-image's default `transition` feel. */
  duration?: number;
  onError?: ImageProps['onError'];
};

/**
 * Hand-rolled replacement for expo-image's `transition` (crossfade-on-load).
 * Stacks the previous source (still visible) under the incoming one, then
 * fades the incoming source in once its `onLoad` fires.
 */
export function CrossfadeImage({
  uri,
  style,
  resizeMode = 'cover',
  blurRadius,
  duration = 200,
  onError,
}: Props) {
  const [prevUri, setPrevUri] = useState<string | null>(null);
  const [currentUri, setCurrentUri] = useState(uri);
  const opacity = useRef(new Animated.Value(0)).current;

  if (uri !== currentUri && uri !== prevUri) {
    // Source changed mid-lifetime: keep the old one visible underneath while
    // the new one loads and fades in. (Render-phase state derivation is an
    // accepted React pattern for "reset state when a prop changes".)
    setPrevUri(currentUri);
    setCurrentUri(uri);
    opacity.setValue(0);
  }

  function handleLoad() {
    Animated.timing(opacity, {
      toValue: 1,
      duration,
      useNativeDriver: true,
    }).start(() => setPrevUri(null));
  }

  return (
    <>
      {prevUri ? (
        <Image
          source={{ uri: prevUri }}
          style={[StyleSheet.absoluteFill, style]}
          resizeMode={resizeMode}
          blurRadius={blurRadius}
        />
      ) : null}
      <Animated.Image
        source={{ uri: currentUri }}
        style={[StyleSheet.absoluteFill, style, { opacity }]}
        resizeMode={resizeMode}
        blurRadius={blurRadius}
        onLoad={handleLoad}
        onError={onError}
      />
    </>
  );
}
