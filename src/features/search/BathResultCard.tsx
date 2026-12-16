import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BathFavoriteCard } from '@/components/BathFavorite';
import { T, Tile } from '@/components/ui';
import { favoritePlace, type FavoritePlace } from '@/lib/favoriteBaths';
import { formatStation, won } from '@/services/bathDisplay';
import { colors } from '@/theme';
import { colors as tileColors } from '@/theme/tokens';
import type { BathDetail, CuratedBath } from '@/types/bath';
import { curatedBathSummary, publicBathSummary } from './regionalBathSummary';

type MapMarker = { color: string; selected: boolean };

type CardProps = { regional?: boolean; mapMarker?: MapMarker; onPress: () => void };

function RegionalBathCard({ place, category, summary, onPress, year, curated, mapMarker }: {
  place: FavoritePlace;
  category: string | null;
  summary: ReturnType<typeof publicBathSummary>;
  onPress: () => void;
  year?: number | null;
  curated?: boolean;
  mapMarker?: MapMarker;
}) {
  const location = [summary.location, category].filter(Boolean).join(' ·\u00a0');
  const secondaryColor = curated ? colors.white : colors.sub;
  const priceColor = curated || !summary.price ? secondaryColor : colors.mintDeep;
  const featureColor = curated ? '#7EE2C4' : colors.mintDeep;
  return (
    <BathFavoriteCard place={place} onPress={onPress}
      style={[
        { paddingRight: 10, borderRadius: 20, backgroundColor: curated ? colors.ink : colors.white },
        mapMarker && { borderWidth: 2, borderColor: mapMarker.selected ? mapMarker.color : 'transparent' },
      ]}
      contentStyle={[
        { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 12 },
        curated && { minHeight: 112, alignItems: 'center', paddingVertical: 16, paddingLeft: 18 },
      ]}>
      {!curated ? (
        <Tile color={tileColors.mintTile} cell={10} radius={14}
          style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
          <T w="b" size={10} color="#1F2A27" style={{ textAlign: 'center', lineHeight: 12 }}>
            {year ? `${year}\n개업` : category || '목욕탕'}
          </T>
        </Tile>
      ) : null}
      <View style={[{ flex: 1, minWidth: 0 }, curated && { gap: 3 }]}>
        {curated ? <T w="b" size={11} color={featureColor}>에디터 조사</T> : null}
        <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
          {mapMarker ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: mapMarker.color }} /> : null}
          <T w="b" size={15} color={curated ? colors.white : colors.ink} style={{ flexShrink: 1 }}>{place.name}</T>
        </View>
        {location ? <T size={12} color={secondaryColor}>{location}</T> : null}
        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
          <Feather name="clock" size={12} color={secondaryColor} />
          <T size={11} color={secondaryColor} style={{ flexShrink: 1 }}>
            {summary.hours}
            <T size={11} color={priceColor}>
              {` ·\u00a0${summary.price ?? '가격 정보 없음'}`}
            </T>
          </T>
        </View>
        {summary.features.length ? (
          <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
            <Feather name="hash" size={12} color={featureColor} />
            <T size={11} color={featureColor} style={{ flexShrink: 1 }}>
              {summary.features.join(' ·\u00a0')}
            </T>
          </View>
        ) : null}
      </View>
      {curated ? <Feather name="chevron-right" size={18} color={colors.white} /> : null}
    </BathFavoriteCard>
  );
}

export function PublicBathResultCard({ bath, regional, mapMarker, onPress }: CardProps & { bath: BathDetail }) {
  const place = favoritePlace(bath);
  if (regional || mapMarker) return <RegionalBathCard place={place} category={bath.category} mapMarker={mapMarker}
    summary={publicBathSummary(bath)} year={bath.licensed_year} onPress={onPress} />;

  const category = [bath.province, bath.district, bath.category].filter(Boolean).join(' · ');
  const address = formatStation(bath.station) || bath.address || bath.road_address;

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
        <T w="b" size={15} lines={1}>{bath.name}</T>
        {category ? <T size={12} color={colors.sub}>{category}</T> : null}
        {address ? (
          <T size={11} color={colors.sub} lines={1} style={{ marginTop: 2 }}>{address}</T>
        ) : null}
      </View>
    </BathFavoriteCard>
  );
}

export function CuratedBathResultCard({ bath, regional, mapMarker, onPress }: CardProps & { bath: CuratedBath }) {
  const place = favoritePlace(bath);
  if (regional || mapMarker) return <RegionalBathCard place={place} category={bath.category} mapMarker={mapMarker}
    summary={curatedBathSummary(bath)} curated onPress={onPress} />;

  const summary = [bath.area, won(bath.min_price)].filter(Boolean).join(' · ');
  return (
    <BathFavoriteCard place={place} onPress={onPress}
      style={{ paddingRight: 10, borderRadius: 20, backgroundColor: colors.ink }}
      contentStyle={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T w="b" size={11} color="#7EE2C4">에디터 조사</T>
        <T w="b" size={15} color={colors.white}>{bath.name}</T>
        {summary ? <T size={12} color="#D0D0D0">{summary}</T> : null}
      </View>
      <Feather name="chevron-right" size={18} color={colors.white} />
    </BathFavoriteCard>
  );
}
