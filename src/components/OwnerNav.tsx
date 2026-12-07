import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import type { Href } from 'expo-router';
import { colors } from '@/theme';
import { T, go } from './ui';

const ITEMS: { key: string; label: string; icon: keyof typeof Feather.glyphMap; href: Href }[] = [
  { key: 'home', label: '홈', icon: 'home', href: '/owner' },
  { key: 'edit', label: '가게 정보', icon: 'clock', href: '/owner/edit' },
  { key: 'coupon', label: '쿠폰', icon: 'tag', href: '/owner/coupon' },
  { key: 'reviews', label: '후기', icon: 'message-square', href: '/owner' },
];

// 사장님 모드 하단 탭
export function OwnerNav({ active }: { active: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingHorizontal: 12, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12), backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: '#ECEAE5' }}>
      {ITEMS.map((it) => {
        const on = it.key === active;
        return (
          <Pressable key={it.key} onPress={() => go(it.href)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
            <Feather name={it.icon} size={22} color={on ? colors.ink : colors.sub} />
            <T w={on ? 'b' : 'r'} size={11} color={on ? colors.ink : colors.sub} style={{ lineHeight: 14 }}>{it.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
