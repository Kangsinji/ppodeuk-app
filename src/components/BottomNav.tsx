import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { colors } from '@/theme';
import { T, go } from './ui';

type Tab = 'home' | 'calendar' | 'magazine' | 'profile';
type TabHref = '/home' | '/calendar' | '/magazine' | '/profile';

const TABS: { key: Tab; label: string; icon: keyof typeof Feather.glyphMap; href: TabHref }[] = [
  { key: 'home', label: '탐색', icon: 'compass', href: '/home' },
  { key: 'calendar', label: '아카이브', icon: 'calendar', href: '/calendar' },
  { key: 'magazine', label: '매거진', icon: 'book-open', href: '/magazine' },
  { key: 'profile', label: '마이', icon: 'user', href: '/profile' },
];

// 탭끼리 오갈 때 화면이 계속 쌓이지 않게 해요. (밀려 들어오는 효과는 _layout.tsx에서 꺼 둠)
// 홈 위에는 탭 화면을 한 장만 올려요. 그래서 뒤로 가기를 누르면 홈으로 돌아와요.
function openTab(href: TabHref, pathname: string) {
  if (pathname === href) return; // 지금 보고 있는 탭이면 그대로 둬요
  if (pathname === '/home') router.push(href);
  else router.dismissTo(href); // 아래에 이미 있으면 그 화면으로 돌아가고, 없으면 지금 화면과 바꿔요
}

// 떠 있는 알약 모양 하단 메뉴. 가운데 ＋는 어디서든 기록 시작
export function BottomNav({ active }: { active: Tab }) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const item = (t: (typeof TABS)[number]) => {
    const on = t.key === active;
    return (
      <Pressable key={t.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => openTab(t.href, pathname)}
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
