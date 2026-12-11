import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BathFavoriteCard } from '@/components/BathFavorite';
import { T, Tile } from '@/components/ui';
import { favoritePlace } from '@/lib/favoriteBaths';
import { formatStation, won } from '@/services/bathDisplay';
import { colors } from '@/theme';
import { colors as tileColors } from '@/theme/tokens';
import type { BathDetail, CuratedBath } from '@/types/bath';

type CardProps = { regional?: boolean; onPress: () => void };

export function PublicBathResultCard({ bath, regional, onPress }: CardProps & { bath: BathDetail }) {
  const place = favoritePlace(bath);
  const category = [bath.province, bath.district, bath.category].filter(Boolean).join(' · ');
  const address = regional
    ? bath.road_address || bath.address || bath.lot_address || formatStation(bath.station)
    : formatStation(bath.station) || bath.address || bath.road_address;

  return (
    <BathFavoriteCard place={place} onPress={onPress}
      style={{ paddingRight: 10, borderRadius: 20, backgroundColor: colors.white }}
      contentStyle={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 12 }}>
      <Tile color={tileColors.mintTile} cell={10} radius={14}
        style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
        <T w="b" size={10} color="#1F2A27" style={{ textAlign: 'center', lineHeight: 12 }}>
          {bath.licensed_year ? `${bath.licensed_year}\n개업` : bath.category || '목욕탕'}
        </T>
      </Tile>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T w="b" size={15} lines={regional ? undefined : 1}>{bath.name}</T>
        {category ? <T size={12} color={colors.sub}>{category}</T> : null}
        {address ? (
          <T size={11} color={colors.sub} lines={regional ? undefined : 1} style={{ marginTop: 2 }}>{address}</T>
        ) : null}
        {regional && place.mood ? <T size={11} color={colors.sub}>{place.mood}</T> : null}
      </View>
    </BathFavoriteCard>
  );
}

export function CuratedBathResultCard({ bath, regional, onPress }: CardProps & { bath: CuratedBath }) {
  const summary = [bath.area, won(bath.min_price)].filter(Boolean).join(' · ');
  const details = [bath.address, bath.category, bath.mood].filter(Boolean).join(' · ');
  return (
    <BathFavoriteCard place={favoritePlace(bath)} onPress={onPress}
      style={{ paddingRight: 10, borderRadius: 20, backgroundColor: colors.ink }}
      contentStyle={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T w="b" size={11} color="#7EE2C4">에디터 조사</T>
        <T w="b" size={15} color={colors.white}>{bath.name}</T>
        {summary ? <T size={12} color="#D0D0D0">{summary}</T> : null}
        {regional && details ? <T size={12} color="#D0D0D0">{details}</T> : null}
      </View>
      <Feather name="chevron-right" size={18} color={colors.white} />
    </BathFavoriteCard>
  );
}
