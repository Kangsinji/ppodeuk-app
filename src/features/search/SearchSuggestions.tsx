import { useEffect, useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Row, T } from '@/components/ui';
import { colors } from '@/theme';

export function SearchSuggestions({ visible, suggestions, onClose, onSelect }: {
  visible: boolean; suggestions: readonly string[]; onClose: () => void; onSelect: (value: string) => void;
}) {
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const fade = Animated.timing(opacity, { toValue: Number(visible), duration: 160, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [opacity, visible]);

  return (
    <Animated.View style={[styles.overlay, { opacity }]} pointerEvents={visible ? 'auto' : 'none'}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!visible}>
      <Pressable accessibilityRole="button" accessibilityLabel="검색 닫기" onPress={onClose} style={styles.scrim} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none" style={styles.keyboard}>
        <ScrollView keyboardShouldPersistTaps="always" bounces={false} style={styles.panel} contentContainerStyle={styles.panelContent}>
          <T w="b" size={14}>이렇게 찾아보세요</T>
          <Row gap={6} wrap>
            {suggestions.map((value) => (
              <Pressable key={value} accessibilityRole="button" onPress={() => onSelect(value)} style={styles.suggestion}>
                <T size={13} color={colors.body}>{value}</T>
              </Pressable>
            ))}
          </Row>
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, zIndex: 2 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(85, 85, 85, 0.25)' },
  keyboard: { flex: 1, paddingTop: 8, paddingHorizontal: 16, paddingBottom: 8 },
  panel: { flexGrow: 0, flexShrink: 1, borderRadius: 20, backgroundColor: colors.bg, overflow: 'hidden' },
  panelContent: { padding: 16, gap: 10 },
  suggestion: {
    minHeight: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.white,
    borderWidth: 1, borderColor: colors.line, justifyContent: 'center',
  },
});
