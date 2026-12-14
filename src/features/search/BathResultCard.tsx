import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BathFavoriteCard } from '@/components/BathFavorite';
import { T, Tile } from '@/components/ui';
import { favoritePlace, type FavoritePlace } from '@/lib/favoriteBaths';
import { formatStation, won } from '@/services/bathDisplay';
import { colors } from '@/theme';
import { colors as tileColors } from '@/theme/tokens';
import type { BathDetail, CuratedBath } from '@/types/bath';
import { curatedBathSummary, publicBathSummary } from './regionalBathSummary';

type CardProps = { regional?: boolean; mapMarker?: { color: string; selected: boolean }; onPress: () => void };

type BathSummary = ReturnType<typeof publicBathSummary>;

function MapBathCard({ place, category, summary, curated, marker, onPress }: {
  place: FavoritePlace;
  category: string | null;
  summary: BathSummary;
  curated?: boolean;
  marker: NonNullable<CardProps['mapMarker']>;
  onPress: () => void;
}) {
  const details = [summary.location, category, summary.hours.replace(' ~ ', '~'), summary.price ?? '가격 정보 없음']
    .filter(Boolean);
  return (
    <BathFavoriteCard place={place} onPress={onPress}
      style={[styles.mapCard, marker.selected && styles.selectedMapCard]}
      contentStyle={styles.mapContent} favoriteStyle={styles.mapFavorite}>
      {curated ? <T size={12} w="b" color={colors.mintInk}>에디터 조사</T> : null}
      <T size={18} w="x">{place.name}</T>
      <View style={styles.mapDetails}>
        <View style={[styles.mapDot, { backgroundColor: marker.color }]} />
        <View style={styles.mapMeta}>
          {details.map((detail, index) => (
            <T key={index} size={12} color={colors.sub}>{index ? `· ${detail}` : detail}</T>
          ))}
        </View>
      </View>
      {summary.features.length ? (
        <T size={12} color={colors.mintInk}># {summary.features.join(' · ')}</T>
      ) : null}
    </BathFavoriteCard>
  );
}

function RegionalBathCard({ place, category, summary, onPress, year, curated }: {
  place: FavoritePlace;
  category: string | null;
  summary: BathSummary;
  onPress: () => void;
  year?: number | null;
  curated?: boolean;
}) {
  const location = [summary.location, category].filter(Boolean).join(' ·\u00a0');
  const tileLabel = curated ? '에디터\n조사' : year ? `${year}\n개업` : category || '목욕탕';
  return (
    <BathFavoriteCard place={place} onPress={onPress}
      style={{ paddingRight: 10, borderRadius: 20, backgroundColor: colors.white }}
      contentStyle={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 12 }}>
      <Tile color={tileColors.mintTile} cell={10} radius={14}
        style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
        <T w="b" size={10} color="#1F2A27" style={{ textAlign: 'center', lineHeight: 12 }}>{tileLabel}</T>
      </Tile>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T w="b" size={15}>{place.name}</T>
        {location ? <T size={12} color={colors.sub}>{location}</T> : null}
        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
          <Feather name="clock" size={12} color={colors.sub} />
          <T size={11} color={colors.sub} style={{ flexShrink: 1 }}>
            {summary.hours}
            <T size={11} color={summary.price ? colors.mintDeep : colors.sub}>
              {` ·\u00a0${summary.price ?? '가격 정보 없음'}`}
            </T>
          </T>
        </View>
        {summary.features.length ? (
          <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
            <Feather name="hash" size={12} color={colors.mintDeep} />
            <T size={11} color={colors.mintDeep} style={{ flexShrink: 1 }}>
              {summary.features.join(' ·\u00a0')}
            </T>
          </View>
        ) : null}
      </View>
    </BathFavoriteCard>
  );
}

export function PublicBathResultCard({ bath, regional, mapMarker, onPress }: CardProps & { bath: BathDetail }) {
  const place = favoritePlace(bath);
  if (mapMarker) return <MapBathCard place={place} category={bath.category}
    summary={publicBathSummary(bath)} marker={mapMarker} onPress={onPress} />;
  if (regional) return <RegionalBathCard place={place} category={bath.category}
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
  if (mapMarker) return <MapBathCard place={place} category={bath.category}
    summary={curatedBathSummary(bath)} curated marker={mapMarker} onPress={onPress} />;
  if (regional) return <RegionalBathCard place={place} category={bath.category}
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

const styles = StyleSheet.create({
  mapCard: { backgroundColor: colors.white, borderRadius: 28, borderWidth: 2, borderColor: 'transparent', paddingRight: 12 },
  selectedMapCard: { borderColor: colors.ink },
  mapContent: { gap: 2, paddingVertical: 12, paddingLeft: 16 },
  mapDetails: { flexDirection: 'row', alignItems: 'flex-start', gap: 5 },
  mapDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  mapMeta: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: 4 },
  mapFavorite: { backgroundColor: '#F5F4F1', borderWidth: 0 },
});
