import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';

const CYCLE_MS = 2400;

export default function LocationRadar() {
  const [firstRing] = useState(() => new Animated.Value(0));
  const [secondRing] = useState(() => new Animated.Value(0));

  useFocusEffect(useCallback(() => {
    let active = true;
    let hasPreferenceEvent = false;
    let secondTimer: ReturnType<typeof setTimeout> | undefined;
    const loop = (value: Animated.Value) => Animated.loop(Animated.timing(value, {
      toValue: 1,
      duration: CYCLE_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    }));
    const first = loop(firstRing);
    const second = loop(secondRing);

    function stop() {
      clearTimeout(secondTimer);
      first.stop();
      second.stop();
      firstRing.setValue(0);
      secondRing.setValue(0);
    }

    function update(reduceMotion: boolean) {
      stop();
      if (reduceMotion || !active) return;
      first.start();
      secondTimer = setTimeout(() => second.start(), CYCLE_MS / 2);
    }

    let unsubscribe: () => void;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
      const listener = (event: MediaQueryListEvent) => update(event.matches);
      preference.addEventListener('change', listener);
      update(preference.matches);
      unsubscribe = () => preference.removeEventListener('change', listener);
    } else {
      const preference = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduceMotion) => {
        hasPreferenceEvent = true;
        update(reduceMotion);
      });
      void AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
        if (active && !hasPreferenceEvent) update(reduceMotion);
      }).catch(() => {});
      unsubscribe = () => preference.remove();
    }

    return () => {
      active = false;
      unsubscribe();
      stop();
    };
  }, [firstRing, secondRing]));

  return (
    <View style={styles.radar} pointerEvents="none" accessible={false}>
      <View style={[styles.circle, styles.outer]} />
      <View style={[styles.circle, styles.middle]} />
      <View style={[styles.circle, styles.inner]} />
      {[firstRing, secondRing].map((ring, index) => (
        <Animated.View key={index} style={[styles.circle, styles.ring, {
          opacity: ring.interpolate({ inputRange: [0, 0.14, 1], outputRange: [0, 0.75, 0] }),
          transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [146 / 260, 1] }) }],
        }]} />
      ))}
      <Image source={require('@/assets/record-ui/location-verify.png')} contentFit="contain" style={styles.image} />
    </View>
  );
}

const styles = StyleSheet.create({
  radar: { width: 260, height: 260, alignItems: 'center', justifyContent: 'center' },
  circle: { position: 'absolute', borderRadius: 999 },
  outer: { width: 260, height: 260, backgroundColor: '#E4F1EB' },
  middle: { width: 202, height: 202, backgroundColor: '#CFE9DE' },
  inner: { width: 146, height: 146, backgroundColor: '#B9E2D2' },
  ring: { width: 260, height: 260, borderWidth: 2, borderColor: '#9FD6C2' },
  image: { width: 170, height: 147, transform: [{ translateY: -7 }] },
});
