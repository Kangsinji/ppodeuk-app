import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import type { Href } from 'expo-router';
import { colors } from '@/theme';
import { T, go } from './ui';

type Tab = 'home' | 'calendar' | 'magazine' | 'profile';

const TABS: { key: Tab; label: string; icon: keyof typeof Feather.glyphMap; href: Href }[] = [
  { key: 'home', label: '탐색', icon: 'compass', href: '/home' },
  { key: 'calendar', label: '아카이브', icon: 'calendar', href: '/calendar' },
  { key: 'magazine', label: '매거진', icon: 'book-open', href: '/magazine' },
  { key: 'profile', label: '마이', icon: 'user', href: '/profile' },
];

// 떠 있는 알약 모양 하단 메뉴. 가운데 ＋는 어디서든 기록 시작
export function BottomNav({ active }: { active: Tab }) {
  const insets = useSafeAreaInsets();
  const item = (t: (typeof TABS)[number]) => {
    const on = t.key === active;
    return (
      <Pressable key={t.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => go(t.href)}
        style={[styles.item, on && { backgroundColor: colors.chip }]}>
        <Feather name={t.icon} size={20} color={colors.ink} />
        <T w={on ? 'b' : 'm'} size={10} style={{ lineHeight: 13 }}>{t.label}</T>
      </Pressable>
    );
  };
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 6 }]}>
      <View style={styles.bar}>
        {item(TABS[0])}
        {item(TABS[1])}
        <Pressable accessibilityRole="button" accessibilityLabel="기록하기" onPress={() => go('/record-start')} style={styles.plus}>
          <Feather name="plus" size={24} color={colors.white} />
        </Pressable>
        {item(TABS[2])}
        {item(TABS[3])}
      </View>
    </View>
  );
}

export const NAV_SPACE = 120;

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.96)', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  item: { width: 58, height: 50, borderRadius: 999, alignItems: 'center', justifyContent: 'center', gap: 1 },
  plus: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', marginHorizontal: 2 },
});
