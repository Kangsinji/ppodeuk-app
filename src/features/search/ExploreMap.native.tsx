import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import MapView, { Marker, type Region } from 'react-native-maps';
import { PillButton, RoundButton, Row, T } from '@/components/ui';
import { useAsyncData } from '@/hooks/use-async-data';
import { favoriteKey, favoritePlace, type FavoritePlace } from '@/lib/favoriteBaths';
import { getBathAreaBounds, searchBaths } from '@/services/bathService';
import { getCuratedVisitPoint, isVisitPoint } from '@/services/visitProximity';
import { colors } from '@/theme';
import { colors as tokens } from '@/theme/tokens';
import type { BathDetail, BathMapBounds, CuratedBath } from '@/types/bath';
import { CuratedBathResultCard, PublicBathResultCard } from './BathResultCard';
import type { ExploreMapProps } from './ExploreMap';
import { MapBottomSheet, sheetHeights, type SheetStep } from './MapBottomSheet';
import { googleMapStyle, groupMapPins, mapPinForCategory, mapPins } from './mapPresentation';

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
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const availableHeight = viewport.height;
  const [sheetStep, setSheetStep] = useState<SheetStep>(1);
  const sheetHeight = sheetHeights(availableHeight)[sheetStep];
  const [selection, setSelection] = useState<{ entry: MapPlace; filters: ExploreMapProps['filters'] }>();
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [userPosition, setUserPosition] = useState<MapPlace['coordinate']>();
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
  const selectedKey = selectedEntry && favoriteKey(selectedEntry.place);
  const selectionIndex = places.findIndex((entry) => favoriteKey(entry.place) === selectedKey);
  if (selectionIndex > 0) places.unshift(...places.splice(selectionIndex, 1));
  if (selectedEntry && selectionIndex < 0) places.unshift(selectedEntry);
  const total = (data?.total ?? 0) + visibleCurated.length;
  const groups = groupMapPins(places.filter((entry) => favoriteKey(entry.place) !== selectedKey), camera, viewport);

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

  function openGroup(group: ReturnType<typeof groupMapPins<MapPlace>>[number]) {
    const [first] = group.entries;
    if (camera.latitudeDelta <= 0.002 || group.entries.every(({ coordinate }) =>
      coordinate.latitude === first.coordinate.latitude && coordinate.longitude === first.coordinate.longitude)) {
      select(first);
      return;
    }
    manualFocus.current = focusLoad;
    const latitudeDelta = Math.max(0.002, camera.latitudeDelta * 0.5);
    map.current?.animateToRegion({
      ...group.coordinate,
      latitude: group.coordinate.latitude - latitudeDelta * sheetHeight / Math.max(1, availableHeight) / 2,
      latitudeDelta,
      longitudeDelta: Math.max(0.002, camera.longitudeDelta * 0.5),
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
    <View style={styles.container} onLayout={({ nativeEvent: { layout } }) => {
      setViewport((current) => current.width === layout.width && current.height === layout.height
        ? current : { width: layout.width, height: layout.height });
    }}>
      <View style={StyleSheet.absoluteFill}>
        <MapView ref={map} style={StyleSheet.absoluteFill} initialRegion={toRegion(nationwideBounds)}
          onMapReady={() => setReady(true)} onRegionChangeComplete={setCamera}
          onPanDrag={() => { manualFocus.current = focusLoad; }}
          mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
          customMapStyle={Platform.OS === 'android' ? googleMapStyle : undefined}
          showsPointsOfInterests={false} showsBuildings={false}
          toolbarEnabled={false} showsMyLocationButton={false} accessibilityLabel="목욕탕 지도">
          {groups.map((group) => {
            const [entry] = group.entries;
            const key = favoriteKey(entry.place);
            if (group.entries.length === 1) {
              const pin = mapPinForCategory(entry.bath.category);
              const usesAppleMaps = Platform.OS === 'ios';
              return (
                <Marker key={key} identifier={key} coordinate={entry.coordinate}
                  accessibilityLabel={entry.place.name} image={usesAppleMaps ? undefined : pin.image}
                  anchor={{ x: 0.5, y: 58 / 62 }} centerOffset={{ x: 0, y: -25 }}
                  stopPropagation onPress={() => select(entry)}>
                  {usesAppleMaps ? (
                    <View collapsable={false} style={styles.regularPin}>
                      <Image source={pin.image} style={styles.regularPin} />
                    </View>
                  ) : null}
                </Marker>
              );
            }
            const groupKey = group.entries.map(({ place }) => favoriteKey(place)).join('_');
            return (
              <Marker key={groupKey} identifier={groupKey} coordinate={group.coordinate}
                accessibilityLabel={`목욕탕 ${group.entries.length}곳, 지도 확대`} zIndex={1} tracksViewChanges={false}
                stopPropagation onPress={() => openGroup(group)}>
                <View collapsable={false} style={styles.cluster}>
                  <T w="x" size={11} color={colors.mintDeep}>{group.entries.length}</T>
                </View>
              </Marker>
            );
          })}
          {selectedEntry ? (
            <Marker key={'selected-' + selectedKey} coordinate={selectedEntry.coordinate}
              accessibilityLabel={selectedEntry.place.name + ', 선택됨'} accessibilityState={{ selected: true }} zIndex={3}
              centerOffset={{ x: 0, y: -46 }} anchor={{ x: 0.5, y: 0.96 }} stopPropagation>
              <View collapsable={false} style={styles.selectedPin}>
                <View style={styles.pinLabel}><T w="b" size={12} color={colors.white} lines={1}>{selectedEntry.place.name}</T></View>
                <Image source={mapPinForCategory(selectedEntry.bath.category).selected} style={styles.selectedPinImage} />
              </View>
            </Marker>
          ) : null}
          {userPosition ? (
            <Marker coordinate={userPosition} accessibilityLabel="현재 위치" zIndex={2}>
              <View collapsable={false} style={styles.locationPin}>
                <Image source={require('@/assets/map/map-my-location.png')} style={styles.locationPin} />
              </View>
            </Marker>
          ) : null}
        </MapView>
        <View pointerEvents="none" style={styles.legend}>
          {Object.values(mapPins).map(({ label, color }) => (
            <Row key={label} gap={5}>
              <View style={[styles.legendDot, { backgroundColor: color }]} />
              <T size={11} w="b">{label}</T>
            </Row>
          ))}
        </View>
        <View style={styles.mapControls}>
          <View style={styles.zoomControls}>
            <Pressable accessibilityRole="button" accessibilityLabel="지도 확대" style={styles.zoomButton} onPress={() => zoom(0.5)}>
              <Feather name="plus" size={20} color={colors.ink} />
            </Pressable>
            <View style={styles.controlDivider} />
            <Pressable accessibilityRole="button" accessibilityLabel="지도 축소" style={styles.zoomButton} onPress={() => zoom(2)}>
              <Feather name="minus" size={20} color={colors.ink} />
            </Pressable>
          </View>
          <View style={styles.locationControl}>
            <RoundButton icon="navigation" color={colors.mintInk} label="현재 위치" onPress={() => void locate()} />
          </View>
          {locating ? <ActivityIndicator color={colors.ink} /> : null}
        </View>
      </View>
      <MapBottomSheet height={availableHeight} step={sheetStep} onStep={setSheetStep}>
        <Row gap={5} style={styles.heading}>
          <T w="x" size={16}>지도 안 목욕탕</T>
          {data ? <T w="x" size={16} color={colors.mintInk}>{total.toLocaleString('ko-KR')}곳</T>
            : loading ? <ActivityIndicator size="small" color={colors.mintInk} /> : null}
        </Row>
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
          renderItem={({ item }) => {
            const mapMarker = { color: mapPinForCategory(item.bath.category).color, selected: favoriteKey(item.place) === selectedKey };
            const open = () => onOpen(item.source, item.bath);
            return item.source === 'public'
              ? <PublicBathResultCard mapMarker={mapMarker} bath={item.bath} onPress={open} />
              : <CuratedBathResultCard mapMarker={mapMarker} bath={item.bath} onPress={open} />;
          }} />
      </MapBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, marginTop: 8, backgroundColor: colors.soft },
  mapControls: { position: 'absolute', right: 10, top: 10, gap: 8 },
  zoomControls: { borderRadius: 24, backgroundColor: colors.white, boxShadow: '0 2px 8px #11111122' },
  zoomButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  controlDivider: { marginHorizontal: 8, height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  locationControl: { borderRadius: 22, boxShadow: '0 2px 8px #11111122' },
  legend: { position: 'absolute', top: 10, left: 10, maxWidth: '78%', flexDirection: 'row', flexWrap: 'wrap',
    gap: 8, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 18, backgroundColor: colors.white },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  regularPin: { width: 44, height: 57, resizeMode: 'contain' },
  selectedPin: { alignItems: 'center', gap: 3 },
  selectedPinImage: { width: 52, height: 67, resizeMode: 'contain' },
  pinLabel: { maxWidth: 170, height: 27, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 20, backgroundColor: colors.ink },
  locationPin: { width: 54, height: 54 },
  cluster: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: colors.white,
    backgroundColor: tokens.mint, alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 3px #11111126' },
  heading: { paddingHorizontal: 16 },
  categories: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
  notices: { gap: 6, paddingBottom: 6 },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
});
