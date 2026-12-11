import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker, type Region } from 'react-native-maps';
import { useBathFavorites } from '@/components/BathFavoritesProvider';
import { PillButton, RoundButton, T } from '@/components/ui';
import { useAsyncData } from '@/hooks/use-async-data';
import { favoriteKey, favoritePlace, type FavoritePlace } from '@/lib/favoriteBaths';
import { getBathAreaBounds, searchBaths } from '@/services/bathService';
import { getCuratedVisitPoint, isVisitPoint } from '@/services/visitProximity';
import { colors } from '@/theme';
import type { BathDetail, BathMapBounds, CuratedBath } from '@/types/bath';
import { CuratedBathResultCard, PublicBathResultCard } from './BathResultCard';
import type { ExploreMapProps } from './ExploreMap';
import { MapBottomSheet, sheetHeights, type SheetStep } from './MapBottomSheet';

const MAX_MARKERS = 100;
const CACHE_TTL = 30_000;
const CACHE_LIMIT = 12;
type MapPlace = { place: FavoritePlace; coordinate: { latitude: number; longitude: number } } & (
  { source: 'public'; bath: BathDetail } | { source: 'curated'; bath: CuratedBath }
);

function toRegion(bounds: BathMapBounds): Region {
  return {
    latitude: (bounds.north + bounds.south) / 2, longitude: (bounds.west + bounds.east) / 2,
    latitudeDelta: bounds.north - bounds.south, longitudeDelta: bounds.east - bounds.west,
  };
}

function toBounds(region: Region): BathMapBounds {
  return {
    north: Math.min(90, region.latitude + region.latitudeDelta / 2),
    south: Math.max(-90, region.latitude - region.latitudeDelta / 2),
    east: Math.min(180, region.longitude + region.longitudeDelta / 2),
    west: Math.max(-180, region.longitude - region.longitudeDelta / 2),
  };
}

function inBounds({ latitude, longitude }: MapPlace['coordinate'], bounds: BathMapBounds) {
  return latitude >= bounds.south && latitude <= bounds.north && longitude >= bounds.west && longitude <= bounds.east;
}

export default function ExploreMap({ active, filters, curated, curatedLinks, nationwideBounds, onOpen, categories }: ExploreMapProps) {
  const map = useRef<MapView>(null);
  const panel = useRef<FlatList<MapPlace>>(null);
  const [camera, setCamera] = useState(() => toRegion(nationwideBounds));
  const [bounds, setBounds] = useState(nationwideBounds);
  const [ready, setReady] = useState(false);
  const [availableHeight, setAvailableHeight] = useState(0);
  const [sheetStep, setSheetStep] = useState<SheetStep>(1);
  const sheetHeight = sheetHeights(availableHeight)[sheetStep];
  const [selection, setSelection] = useState<{ entry: MapPlace; filters: ExploreMapProps['filters'] }>();
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [userPosition, setUserPosition] = useState<MapPlace['coordinate']>();
  const favorites = useBathFavorites();
  const cache = useRef(new Map<string, { time: number; value: Awaited<ReturnType<typeof searchBaths>> }>());

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => {
      const next = toBounds(camera);
      setBounds((previous) => (
        Math.abs(previous.north - next.north) < 0.0001 && Math.abs(previous.south - next.south) < 0.0001
        && Math.abs(previous.east - next.east) < 0.0001 && Math.abs(previous.west - next.west) < 0.0001
      ) ? previous : next);
    }, 250);
    return () => clearTimeout(timer);
  }, [active, camera]);

  const load = useCallback(async () => {
    if (!active) return null;
    const key = JSON.stringify({ filters, bounds });
    const saved = cache.current.get(key);
    if (saved && Date.now() - saved.time < CACHE_TTL) return saved.value;
    const value = await searchBaths({ ...filters, bounds, pageSize: MAX_MARKERS });
    cache.current.delete(key);
    cache.current.set(key, { time: Date.now(), value });
    if (cache.current.size > CACHE_LIMIT) {
      const oldest = cache.current.keys().next();
      if (!oldest.done) cache.current.delete(oldest.value);
    }
    return value;
  }, [active, filters, bounds]);
  const { data, loading, error, retry } = useAsyncData(load);
  const retryPlaces = () => { cache.current.clear(); retry(); };

  const curatedPins = useMemo(() => curated.flatMap((bath): MapPlace[] => {
    const saved = { latitude: bath.latitude ?? null, longitude: bath.longitude ?? null };
    const linked = curatedLinks?.get(bath.id);
    const point = isVisitPoint(saved) ? saved : linked && isVisitPoint(linked) ? linked : getCuratedVisitPoint(bath.id);
    return point ? [{ source: 'curated', bath, place: favoritePlace(bath), coordinate: point }] : [];
  }), [curated, curatedLinks]);
  const visibleCurated = curatedPins.filter((pin) => inBounds(pin.coordinate, bounds));
  const places: MapPlace[] = [
    ...visibleCurated,
    ...(data?.baths ?? []).flatMap((bath): MapPlace[] => isVisitPoint(bath)
      ? [{ source: 'public', bath, place: favoritePlace(bath), coordinate: { latitude: bath.latitude, longitude: bath.longitude } }] : []),
  ];
  const selectedEntry = selection?.filters === filters && inBounds(selection.entry.coordinate, bounds)
    ? selection.entry : undefined;
  const selected = selectedEntry && favoriteKey(selectedEntry.place);
  const selectionIndex = places.findIndex((entry) => favoriteKey(entry.place) === selected);
  if (selectionIndex > 0) places.unshift(...places.splice(selectionIndex, 1));
  if (!data && loading && selectedEntry && selectionIndex < 0) places.unshift(selectedEntry);
  const total = (data?.total ?? 0) + visibleCurated.length;

  const { area, keyword } = filters;
  const focusLoad = useCallback(async () => {
    if (!area) return null;
    if (keyword?.trim()) {
      const result = await searchBaths({ area, keyword, bounds: nationwideBounds, pageSize: 16 });
      const points = result.baths.flatMap((bath) => isVisitPoint(bath)
        ? [{ latitude: bath.latitude, longitude: bath.longitude }] : []);
      if (points.length) return { points };
    }
    const extent = await getBathAreaBounds(area, nationwideBounds)
      ?? ((area.district || area.ward) ? await getBathAreaBounds({ region: area.region }, nationwideBounds) : null);
    return { extent };
  }, [area, keyword, nationwideBounds]);
  const manualFocus = useRef<typeof focusLoad | null>(null);
  const { data: focusData } = useAsyncData(focusLoad);
  const appliedFocus = useRef<typeof focusData>(undefined);
  useEffect(() => {
    if (!active || !ready || !availableHeight || !focusData || appliedFocus.current === focusData
      || manualFocus.current === focusLoad) return;
    const extent = focusData.extent;
    const points = focusData.points?.length ? focusData.points : extent
      ? [{ latitude: extent.north, longitude: extent.west }, { latitude: extent.south, longitude: extent.east }]
      : curatedPins.map((pin) => pin.coordinate);
    if (!points.length) return;
    appliedFocus.current = focusData;
    if (points.every((point) => point.latitude === points[0].latitude && point.longitude === points[0].longitude)) {
      map.current?.animateToRegion({ ...points[0], latitude: points[0].latitude - 0.04 * sheetHeight / availableHeight,
        latitudeDelta: 0.08, longitudeDelta: 0.08 });
    } else {
      const padding = Math.min(24, (availableHeight - sheetHeight) * 0.15);
      map.current?.fitToCoordinates(points, {
        edgePadding: { top: padding, right: 52, bottom: sheetHeight + padding, left: 20 }, animated: true,
      });
    }
  }, [active, availableHeight, curatedPins, focusData, focusLoad, ready, sheetHeight]);

  function select(entry: MapPlace) {
    setSelection({ entry, filters });
    panel.current?.scrollToOffset({ offset: 0, animated: true });
  }

  function zoom(factor: number) {
    manualFocus.current = focusLoad;
    map.current?.animateToRegion({
      ...camera,
      latitudeDelta: Math.min(100, Math.max(0.002, camera.latitudeDelta * factor)),
      longitudeDelta: Math.min(100, Math.max(0.002, camera.longitudeDelta * factor)),
    });
  }

  async function locate() {
    if (locating) return;
    manualFocus.current = focusLoad;
    setLocating(true);
    setLocationMessage('');
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        setLocationMessage('휴대폰 설정에서 위치 권한을 허용해 주세요.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const point = { latitude: coords.latitude, longitude: coords.longitude };
      setUserPosition(point);
      const extent = focusData?.extent;
      if (extent && !inBounds(point, extent)) setLocationMessage('현재 위치로 이동했어요. 선택한 지역 필터는 유지돼요.');
      map.current?.animateToRegion({ ...point, latitude: point.latitude - 0.0275 * sheetHeight / Math.max(1, availableHeight),
        latitudeDelta: 0.055, longitudeDelta: 0.055 });
    } catch {
      setLocationMessage('현재 위치를 가져오지 못했어요. 위치 서비스를 확인해 주세요.');
    } finally {
      setLocating(false);
    }
  }

  return (
    <View style={styles.container} onLayout={({ nativeEvent }) => setAvailableHeight(nativeEvent.layout.height)}>
      <View style={StyleSheet.absoluteFill}>
        <MapView ref={map} style={StyleSheet.absoluteFill} initialRegion={toRegion(nationwideBounds)}
          onMapReady={() => setReady(true)} onRegionChangeComplete={setCamera}
          onPanDrag={() => { manualFocus.current = focusLoad; }}
          toolbarEnabled={false} showsMyLocationButton={false} accessibilityLabel="목욕탕 지도">
          {places.map((entry) => {
            const key = favoriteKey(entry.place);
            const active = selected === key;
            return (
              <Marker key={key} identifier={key} coordinate={entry.coordinate}
                accessibilityLabel={entry.place.name} zIndex={active ? 2 : 0}
                pinColor={active ? colors.ink : favorites.keys.has(key) ? colors.mintDeep : colors.mintInk}
                onPress={() => select(entry)} />
            );
          })}
          {userPosition ? <Marker coordinate={userPosition} title="현재 위치" pinColor="#286FDE" /> : null}
        </MapView>
        <View style={styles.mapControls}>
          <RoundButton icon="plus" label="지도 확대" onPress={() => zoom(0.5)} />
          <RoundButton icon="minus" label="지도 축소" onPress={() => zoom(2)} />
          <RoundButton icon="navigation" label="현재 위치" onPress={() => void locate()} />
          {locating ? <ActivityIndicator color={colors.ink} /> : null}
        </View>
      </View>
      <MapBottomSheet height={availableHeight} step={sheetStep} onStep={setSheetStep}>
        <T w="b" size={14} style={styles.heading}>지도 내 목욕탕 {loading || error ? '—' : total.toLocaleString('ko-KR')}곳</T>
        <View style={styles.categories}>{categories}</View>
        <FlatList ref={panel} data={places} keyExtractor={(item) => favoriteKey(item.place)}
          style={styles.list} contentContainerStyle={styles.listContent}
          ListEmptyComponent={loading ? <ActivityIndicator color={colors.ink} /> : error
            ? <PillButton kind="outline" label="지도 결과 다시 불러오기" onPress={retryPlaces} />
            : <T color={colors.sub}>이 영역에 위치가 확인된 장소가 없어요.</T>}
          ListHeaderComponent={locationMessage || (!loading && !error && total > places.length) || (error && places.length) ? (
            <View style={styles.notices}>
              {locationMessage ? <T size={12} color={colors.warnInk}>{locationMessage}</T> : null}
              {!loading && !error && total > places.length ? <T size={12} color={colors.sub}>지도를 확대하면 이 영역의 장소를 더 자세히 볼 수 있어요.</T> : null}
              {error && places.length ? <PillButton kind="outline" label="일반 목욕탕 다시 불러오기" onPress={retryPlaces} /> : null}
            </View>
          ) : undefined}
          renderItem={({ item }) => item.source === 'public'
            ? <PublicBathResultCard regional bath={item.bath} onPress={() => onOpen(item.source, item.bath)} />
            : <CuratedBathResultCard regional bath={item.bath} onPress={() => onOpen(item.source, item.bath)} />} />
      </MapBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, marginTop: 8, backgroundColor: colors.soft },
  mapControls: { position: 'absolute', right: 10, top: 10, gap: 8 },
  heading: { paddingHorizontal: 16 },
  categories: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
  notices: { gap: 6, paddingBottom: 6 },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
});
