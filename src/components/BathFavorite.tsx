import { Alert, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme';
import { favoriteKey, type FavoritePlace } from '@/lib/favoriteBaths';
import { useBathFavorites } from './BathFavoritesProvider';

export function BathFavorite({ place, style }: { place: FavoritePlace; style?: StyleProp<ViewStyle> }) {
  const { keys, loading, loadError, busy, retry, toggle } = useBathFavorites();
  const saved = keys.has(favoriteKey(place));
  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityLabel={`${place.name} ${loadError ? '즐겨찾기 다시 불러오기' : saved ? '즐겨찾기 해제' : '즐겨찾기 저장'}`}
      accessibilityState={{ checked: saved, disabled: busy || loading }}
      disabled={busy || loading}
      style={({ pressed }) => [styles.button, style, pressed && styles.pressed]}
      onPress={async () => {
        if (loadError) retry();
        else if (!await toggle(place)) Alert.alert('즐겨찾기를 저장하지 못했어요', '연결을 확인한 뒤 다시 시도해 주세요.');
      }}
    >
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path d="M6 3h12v18l-6-4-6 4V3Z" fill={saved ? colors.ink : 'none'} stroke={colors.ink}
          strokeWidth={1.8} strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
}

export function BathFavoriteCard({ place, onPress, children, style, contentStyle, overlay = false }: {
  place: FavoritePlace; onPress: () => void; children: React.ReactNode; style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>; overlay?: boolean;
}) {
  return (
    <View style={[!overlay && styles.row, style]}>
      <Pressable accessibilityRole="button" onPress={onPress} style={[!overlay && styles.content, contentStyle]}>
        {children}
      </Pressable>
      <BathFavorite place={place} style={overlay && styles.overlay} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  pressed: { opacity: 0.7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  content: { flex: 1, minWidth: 0 },
  overlay: { position: 'absolute', top: 8, right: 8 },
});
