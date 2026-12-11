import { useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';

export type SheetStep = 0 | 1 | 2;

export function sheetHeights(available: number): [number, number, number] {
  const expanded = available * 0.9;
  const compact = Math.min(expanded, Math.max(available * 0.25, 138));
  return [compact, Math.min(expanded, Math.max(compact, available * 0.5)), expanded];
}

export function nearestSheetStep(height: number, stops: [number, number, number]): SheetStep {
  return ([0, 1, 2] as const).reduce((nearest, step) =>
    Math.abs(height - stops[step]) < Math.abs(height - stops[nearest]) ? step : nearest, 0);
}

export function MapBottomSheet({ children, height, step, onStep }: PropsWithChildren<{
  height: number; step: SheetStep; onStep: (step: SheetStep) => void;
}>) {
  const stops = useMemo(() => sheetHeights(height), [height]);
  const [animatedHeight] = useState(() => new Animated.Value(0));
  const displayedHeight = useRef(0);
  const dragStart = useRef({ height: 0, y: 0 });

  const spring = useCallback((target: number) => {
    Animated.spring(animatedHeight, {
      toValue: target, useNativeDriver: false,
      stiffness: 230, damping: 27, mass: 0.85, overshootClamping: true,
    }).start();
  }, [animatedHeight]);

  useEffect(() => {
    const listener = animatedHeight.addListener(({ value }) => { displayedHeight.current = value; });
    return () => {
      animatedHeight.stopAnimation();
      animatedHeight.removeListener(listener);
    };
  }, [animatedHeight]);

  useEffect(() => {
    spring(stops[step]);
  }, [spring, step, stops]);

  function draggedHeight(y: number) {
    return dragStart.current.height + dragStart.current.y - y;
  }

  function adjust(action: string) {
    const next = action === 'increment' ? (step === 0 ? 1 : 2) : (step === 2 ? 1 : 0);
    onStep(next);
    spring(stops[next]);
  }

  if (!height) return null;
  return (
    <Animated.View style={[styles.sheet, { height: animatedHeight }]}>
      <View accessible accessibilityRole="adjustable"
        onStartShouldSetResponder={() => true}
        onResponderGrant={({ nativeEvent }) => {
          animatedHeight.stopAnimation();
          dragStart.current = { height: displayedHeight.current, y: nativeEvent.pageY };
        }}
        onResponderMove={({ nativeEvent }) => {
          animatedHeight.setValue(Math.max(stops[0], Math.min(stops[2], draggedHeight(nativeEvent.pageY))));
        }}
        onResponderRelease={({ nativeEvent }) => {
          const next = nearestSheetStep(draggedHeight(nativeEvent.pageY), stops);
          onStep(next);
          spring(stops[next]);
        }}
        onResponderTerminate={() => spring(stops[step])}
        accessibilityLabel="목욕탕 목록 높이"
        accessibilityValue={{ text: ['축소', '기본', '확대'][step] }}
        accessibilityActions={[{ name: 'increment', label: '목록 확대' }, { name: 'decrement', label: '목록 축소' }]}
        onAccessibilityAction={({ nativeEvent }) => adjust(nativeEvent.actionName)}
        style={styles.handleArea}>
        <View style={styles.handle} />
      </View>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 2,
    backgroundColor: colors.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22,
    overflow: 'hidden', borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
  },
  handleArea: { height: 32, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 34, height: 4, borderRadius: 2, backgroundColor: colors.line },
});
