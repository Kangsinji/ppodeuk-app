import { ComponentRef, ReactNode, Ref, useId } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Href } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';
import { colors, fonts, radius } from '@/theme';

type W = 'r' | 'm' | 'b' | 'x';

export function T({ children, w = 'r', size = 14, color = colors.ink, style, lines }: {
  children: ReactNode; w?: W; size?: number; color?: string; style?: StyleProp<TextStyle>; lines?: number;
}) {
  return (
    <Text numberOfLines={lines} style={[{ fontFamily: fonts[w], fontSize: size, color, lineHeight: Math.round(size * 1.45), letterSpacing: w === 'x' ? -0.5 : 0 }, style]}>
      {children}
    </Text>
  );
}

export function Screen({ children, scroll = true, bottomPad = 32, style }: {
  children: ReactNode; scroll?: boolean; bottomPad?: number; style?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView edges={['top']} style={[styles.screen, style]}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingBottom: bottomPad }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : children}
    </SafeAreaView>
  );
}

// 내용이 짧으면 아래 버튼이 바닥에 붙고, 길면 스크롤되는 화면
export function Page({ children, keyboardInsets = false, scrollRef }: {
  children: ReactNode; keyboardInsets?: boolean;
  /** 화면 안의 특정 위치로 스크롤해야 할 때만 넘겨요. */
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView ref={scrollRef} contentContainerStyle={{ flexGrow: 1, paddingBottom: 12 }} automaticallyAdjustKeyboardInsets={keyboardInsets}
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function go(href: Href) {
  router.navigate(href);
}

export function RoundButton({ icon, onPress, label, bg = colors.white, color = colors.ink }: {
  icon: keyof typeof Feather.glyphMap; onPress?: () => void; label: string; bg?: string; color?: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress ?? (() => router.back())}
      style={({ pressed }) => [styles.round, { backgroundColor: bg, opacity: pressed ? 0.7 : 1 }]}>
      <Feather name={icon} size={20} color={color} />
    </Pressable>
  );
}

export function TopBar({ title, sub, icon = 'chevron-left', onBack }: {
  title?: string; sub?: string; icon?: keyof typeof Feather.glyphMap; onBack?: () => void;
}) {
  return (
    <View style={styles.topbar}>
      <RoundButton icon={icon} label={icon === 'x' ? '닫기' : '뒤로'} onPress={onBack} />
      {title ? (
        <View style={{ flex: 1 }}>
          <T w="b" size={16}>{title}</T>
          {sub ? <T size={12} color={colors.sub}>{sub}</T> : null}
        </View>
      ) : null}
    </View>
  );
}

export function Chip({ label, on, onPress, size = 'm', tone = 'dark' }: {
  label: string; on?: boolean; onPress?: () => void; size?: 's' | 'm'; tone?: 'dark' | 'mint';
}) {
  const h = size === 's' ? 32 : 36;
  const onStyle = tone === 'mint'
    ? { backgroundColor: colors.mintBg, borderColor: colors.ink }
    : { backgroundColor: colors.ink, borderColor: colors.ink };
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress}
      style={[styles.chip, { height: h }, on ? onStyle : null]}>
      <T w={on ? 'b' : 'm'} size={size === 's' ? 12 : 13} color={on && tone === 'dark' ? colors.white : colors.body}>
        {on && tone === 'mint' ? '✓ ' : ''}{label}
      </T>
    </Pressable>
  );
}

export function SoftChip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      style={[styles.softChip, on && { backgroundColor: colors.ink }]}>
      <T w={on ? 'b' : 'm'} size={13} color={on ? colors.white : colors.body}>{label}</T>
    </Pressable>
  );
}

export function Tag({ label, bg = colors.mintBg, color = colors.ink }: { label: string; bg?: string; color?: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: bg }]}>
      <T w="m" size={12} color={color}>{label}</T>
    </View>
  );
}

export function PillButton({ label, onPress, disabled = false, kind = 'primary', style, icon, emoji }: {
  label: string; onPress?: () => void; disabled?: boolean; kind?: 'primary' | 'outline' | 'ghost'; style?: StyleProp<ViewStyle>; icon?: keyof typeof Feather.glyphMap;
  /** 글자 앞에 붙는 꾸밈 이모지. 화면 읽기 기능은 이모지 없이 label만 읽어요. */
  emoji?: string;
}) {
  const primary = kind === 'primary';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={emoji ? label : undefined} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.pill,
        primary ? { backgroundColor: colors.ink } : kind === 'outline' ? { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.ink } : { height: 48 },
        { opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}>
      {icon ? <Feather name={icon} size={18} color={primary ? colors.white : colors.ink} style={{ marginRight: 8 }} /> : null}
      {emoji ? <T size={18} style={{ marginRight: 8 }}>{emoji}</T> : null}
      <T w={kind === 'ghost' ? 'r' : 'b'} size={kind === 'ghost' ? 14 : 16} color={primary ? colors.white : kind === 'ghost' ? colors.sub : colors.ink}>{label}</T>
    </Pressable>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style, { opacity: pressed ? 0.85 : 1 }]}>{children}</Pressable>;
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Row({ children, gap = 8, style, wrap }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

// 목욕탕 타일 무늬 배경
export function Tile({ color, cell = 22, style, children, radius: r = 0, lineColor }: {
  color: string; cell?: number; lineColor?: string; style?: StyleProp<ViewStyle>; children?: ReactNode; radius?: number;
}) {
  const id = 'tile' + useId().replace(/:/g, '');
  return (
    <View style={[{ backgroundColor: color, overflow: 'hidden', borderRadius: r }, style]}>
      <Svg style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern id={id} width={cell} height={cell} patternUnits="userSpaceOnUse">
            <Path d={`M0 0H${cell}M0 0V${cell}`} stroke={lineColor ?? "#FFFFFF"} strokeOpacity={lineColor ? 1 : 0.55} strokeWidth={2} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {children}
    </View>
  );
}

export function SectionTitle({ title, right, style }: { title: string; right?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 24, marginTop: 22, marginBottom: 10 }, style]}>
      <T w="b" size={16}>{title}</T>
      {right ? <T size={12} color={colors.sub}>{right}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  topbar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 8 },
  chip: { paddingHorizontal: 13, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  softChip: { height: 34, paddingHorizontal: 13, borderRadius: radius.pill, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' },
  tag: { height: 30, paddingHorizontal: 12, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  pill: { height: 56, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  card: { backgroundColor: colors.white, borderRadius: radius.card, padding: 16 },
});
