import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, FlatList, Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { PillButton, RoundButton, Row, T, Tile, go } from '@/components/ui';
import { BathFavoriteCard } from '@/components/BathFavorite';
import { favoritePlace } from '@/lib/favoriteBaths';
import { getBathCount, getCuratedBaths, getCuratedMapCoordinates, searchBaths } from '@/services/bathService';
import { bathSelectionHref, won } from '@/services/bathDisplay';
import { useAsyncData } from '@/hooks/use-async-data';
import type { BathDetail, BathSearchOptions } from '@/types/bath';
import { addressMatchesRegion, districtsOf, REGION_NAMES, wardsOf, type SearchRegion } from '@/data/searchRegions';
import ExploreMap from '@/features/search/ExploreMap';
import { CuratedBathResultCard, PublicBathResultCard } from './BathResultCard';
import { SearchSuggestions } from './SearchSuggestions';
import { colors, fonts } from '@/theme';

const TYPE_CHIPS = [{ name: '동네 목욕탕', t: 0 }, { name: '사우나', t: 1 }, { name: '찜질방', t: 2 }, { name: '한증막', t: 4 }, { name: '호텔 사우나', t: 5 }, { name: '헬스장 사우나', t: 3 }];
const TINT = ['#BFE9DD', '#BFE0F5', '#D7F0C8', '#FFF0B8', '#FCD9EA', '#E7DDF7', '#FFE6D6', '#E3F2DC'];
const SUGGEST = ['온천', '해수탕', '을지로3가역', '서면역', '불가마', '전주'];
const NATIONWIDE_BOUNDS = { south: 32.8, north: 39, west: 124, east: 132.5 };
const VIEWS = [{ key: 'map', label: '지도로 보기' }, { key: 'list', label: '목록으로 보기' }] as const;

function Pill({ label, on, onPress, mint, regional, map }: { label: string; on: boolean; onPress: () => void; mint?: boolean; regional?: boolean; map?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityState={{ selected: on }}
      style={{ height: mint ? 32 : 36, paddingHorizontal: mint ? 12 : 13, borderRadius: 999, justifyContent: 'center',
        backgroundColor: on ? (mint && !regional ? colors.mintBg : colors.ink) : map ? '#ECEAE5' : mint || regional ? colors.white : colors.chip,
        borderWidth: !map && (mint || regional) ? 1.5 : 0, borderColor: on ? colors.ink : colors.line }}>
      <T w={on ? 'b' : 'r'} size={mint || regional ? 12 : 13} color={on && (!mint || regional) ? colors.white : colors.body}>{on && mint && !regional ? '✓ ' : ''}{label}</T>
    </Pressable>
  );
}

function AreaChips({ label, names, selected, onSelect }: {
  label: string; names: string[]; selected: string; onSelect: (name: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  if (!names.length) return null;
  const chips = ['', ...names].map((name) => <Pill key={name} label={name || '전체'} on={name === selected}
    onPress={() => { onSelect(name); setExpanded(false); }} />);
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 6 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T w="b" size={12}>{label}{selected ? ` · ${selected}` : ''}</T>
        {names.length > 6 ? (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded }} hitSlop={8} onPress={() => setExpanded(!expanded)}>
            <T size={12} color={colors.sub}>{expanded ? '접기' : '전체 보기'}</T>
          </Pressable>
        ) : null}
      </Row>
      <ScrollView horizontal={!expanded} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        style={expanded ? { maxHeight: 126 } : undefined}
        contentContainerStyle={{ gap: 6, ...(expanded ? { flexDirection: 'row', flexWrap: 'wrap' } : {}) }}>
        {chips}
      </ScrollView>
    </View>
  );
}

export default function SearchScreen({ areaRegion }: { areaRegion?: SearchRegion }) {
  const { mode, date } = useLocalSearchParams<{ mode?: string; date?: string }>();
  const [q, setQ] = useState('');
  const [searchActive, setSearchActive] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [type, setType] = useState<number | null>(null);
  const [old, setOld] = useState(false);
  const [sweat, setSweat] = useState(false);
  const [near, setNear] = useState(false);
  const [clean, setClean] = useState(false);
  const [byName, setByName] = useState(false);
  const [view, setView] = useState<'map' | 'list'>('list');
  const [mapOpened, setMapOpened] = useState(false);
  const [district, setDistrict] = useState('');
  const [ward, setWard] = useState('');
  const [showAllRegions, setShowAllRegions] = useState(false);

  const words = useMemo(() => q.trim().toLowerCase().split(/\s+/).filter(Boolean), [q]);
  const browsing = !areaRegion && !words.length;
  const showSuggestions = !areaRegion && searchActive && !words.length;

  const closeSearch = useCallback(() => {
    input.current?.blur();
    Keyboard.dismiss();
    setSearchActive(false);
  }, []);

  useFocusEffect(useCallback(() => {
    if (!areaRegion) return closeSearch;
  }, [areaRegion, closeSearch]));

  useFocusEffect(useCallback(() => {
    if (areaRegion || !searchActive || Platform.OS !== 'android') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSearch();
      return true;
    });
    const keyboard = Keyboard.addListener('keyboardDidHide', closeSearch);
    return () => {
      keyboard.remove();
      back.remove();
    };
  }, [areaRegion, closeSearch, searchActive]));

  const [keyword, setKeyword] = useState('');
  const [extras, setExtras] = useState<{ firstPage: NonNullable<Awaited<ReturnType<typeof searchBaths>>>; rows: BathDetail[]; nextPage: number; busy: boolean; error: boolean }>();
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(q), 250);
    return () => clearTimeout(timer);
  }, [q]);

  const loadCurated = useCallback(() => getCuratedBaths(), []);
  const curated = useAsyncData(loadCurated);
  const loadLinks = useCallback(() => areaRegion ? getCuratedMapCoordinates() : Promise.resolve(null), [areaRegion]);
  const links = useAsyncData(loadLinks);
  const curHits = useMemo(() => {
    if (type !== null || old || sweat || near || clean || (!areaRegion && !words.length)) return [];
    return (curated.data ?? []).filter((c) =>
      (!areaRegion || addressMatchesRegion(c.address ?? '', areaRegion, district, ward)) &&
      words.every((word) => [c.name, c.category, c.area, c.mood, c.address, c.note].join(' ').toLowerCase().includes(word)));
  }, [areaRegion, clean, curated.data, district, near, old, sweat, type, ward, words]);
  const excluded = useMemo(() => curHits.flatMap((item) => {
    const linked = links.data?.get(item.id);
    return linked ? [linked.bathId] : [];
  }), [curHits, links.data]);
  const area = useMemo(() => areaRegion ? { region: areaRegion, district, ward } : undefined, [areaRegion, district, ward]);
  const searchOptions = useMemo<BathSearchOptions>(() => ({
    keyword, area, excludeIds: excluded,
    category: type === null ? undefined : ['동네 목욕탕', '사우나', '사우나·찜질방', '헬스장 사우나', '한증막', '호텔 사우나'][type],
    oldOnly: old, saunaOnly: sweat, nearStation: near, hygieneGood: clean, sort: !area && byName ? 'name' : 'old',
  }), [keyword, area, excluded, type, old, sweat, near, clean, byName]);
  const filters = useCallback((page: number) => searchBaths({ ...searchOptions, page }), [searchOptions]);
  const firstPage = useCallback(() => browsing ? Promise.resolve(null) : filters(0), [browsing, filters]);
  const result = useAsyncData(firstPage);
  const regionCards = useMemo(() => showAllRegions ? REGION_NAMES : REGION_NAMES.slice(0, 8), [showAllRegions]);
  const loadSummary = useCallback(async () => {
    if (!browsing) return null;
    const [total, oldCount, ...counts] = await Promise.all([
      getBathCount(), getBathCount({ oldOnly: true }),
      ...regionCards.map((region) => getBathCount({ area: { region } })),
    ]);
    return { total, oldCount, counts };
  }, [browsing, regionCards]);
  const summary = useAsyncData(loadSummary);
  const current = extras?.firstPage === result.data ? extras : undefined;
  const results = [...(result.data?.baths ?? []), ...(current?.rows ?? [])];
  const total = result.data?.total ?? 0;
  const pending = result.loading || q !== keyword || Boolean(areaRegion && (links.loading || curated.loading));

  const openBath = (source: 'public' | 'curated', bath: { id: string; name: string }) => {
    if (!areaRegion) closeSearch();
    go(bathSelectionHref(source, bath, mode, date));
  };

  async function more() {
    if (!result.data || pending || current?.busy || results.length >= total) return;
    const rows = current?.rows ?? [];
    const nextPage = current?.nextPage ?? 1;
    const request = { firstPage: result.data, rows, nextPage, busy: true, error: false };
    setExtras(request);
    try {
      const next = await filters(nextPage);
      const existingIds = new Set([...request.firstPage.baths, ...rows].map((bath) => bath.id));
      const newRows = next.baths.filter((bath) => !existingIds.has(bath.id));
      setExtras((value) => value === request ? { ...request, rows: [...rows, ...newRows], nextPage: nextPage + 1, busy: false } : value);
    } catch {
      setExtras((value) => value === request ? { ...request, busy: false, error: true } : value);
    }
  }

  const placeLabel = [areaRegion, district, ward].filter(Boolean).join(' ');
  const showingMap = Boolean(areaRegion && view === 'map');
  const regional = Boolean(areaRegion);
  const featureChips = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      style={regional ? { flexGrow: 0 } : undefined}
      contentContainerStyle={{ gap: 6, paddingHorizontal: regional ? 0 : 16, paddingTop: regional ? 0 : 8 }}>
      {regional ? <Pill map={showingMap} regional label="전체" on={!near && !old && !sweat && !clean && type === null}
        onPress={() => { setNear(false); setOld(false); setSweat(false); setClean(false); setType(null); }} /> : null}
      <Pill map={showingMap} mint regional={regional} label="역 도보 10분" on={near} onPress={() => setNear(!near)} />
      <Pill map={showingMap} mint regional={regional} label="30년 넘은 노포" on={old} onPress={() => setOld(!old)} />
      <Pill map={showingMap} mint regional={regional} label="발한실 있음" on={sweat} onPress={() => setSweat(!sweat)} />
      <Pill map={showingMap} mint regional={regional} label="위생 우수 이상" on={clean} onPress={() => setClean(!clean)} />
      {TYPE_CHIPS.map((x) => <Pill map={showingMap} mint regional={regional} key={x.t} label={x.name} on={type === x.t}
        onPress={() => setType(type === x.t ? null : x.t)} />)}
    </ScrollView>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {areaRegion ? <>
        <Row gap={8} style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          <RoundButton icon="chevron-left" label="뒤로" />
          <T w="x" size={18} style={{ flex: 1, textAlign: 'center' }}>{areaRegion}</T>
          <RoundButton icon="heart" label="즐겨찾기"
            onPress={() => router.push({ pathname: '/member-places', params: { mode, date } })} />
        </Row>
        <Row gap={4} style={{ marginHorizontal: 16, marginTop: 8, padding: 4, borderRadius: 999, backgroundColor: colors.chip }}>
        {VIEWS.map(({ key, label }) => (
          <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: view === key }}
            onPress={() => { if (key === 'map') setMapOpened(true); setView(key); }} style={{
              flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 999,
              backgroundColor: view === key ? colors.white : 'transparent',
            }}>
            <T w={view === key ? 'b' : 'm'} size={13}>{label}</T>
          </Pressable>
        ))}
        </Row>
      </> : null}
      {!areaRegion ? <Row gap={8} style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <RoundButton icon="chevron-left" label="뒤로" onPress={searchActive ? closeSearch : undefined} />
        <Row gap={8} style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.ink, paddingLeft: 16, paddingRight: 8 }}>
          <Feather name="search" size={18} color={colors.ink} />
          <TextInput ref={input} value={q} onChangeText={setQ} onFocus={() => setSearchActive(true)}
            onSubmitEditing={closeSearch}
            placeholder="이름, 동네, 역 이름…" placeholderTextColor="#8A8A8A" returnKeyType="search" accessibilityLabel="목욕탕 검색"
            style={{ flex: 1, fontSize: 16, color: colors.ink, fontFamily: fonts.r, paddingVertical: 0 }} />
          {q ? (
            <Pressable onPress={() => { setQ(''); input.current?.focus(); }} accessibilityLabel="검색어 지우기" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="x" size={14} color="#3A3A3A" />
            </Pressable>
          ) : null}
        </Row>
        <RoundButton icon="heart" label="즐겨찾기"
          onPress={() => { closeSearch(); router.push({ pathname: '/member-places', params: { mode, date } }); }} />
      </Row> : null}

      {areaRegion ? <View>
          <AreaChips label="시·군·구" names={districtsOf(areaRegion)} selected={district}
            onSelect={(value) => { setDistrict(value); setWard(''); }} />
          <AreaChips key={district} label="시 내부 행정구" names={wardsOf(areaRegion, district)} selected={ward} onSelect={setWard} />
      </View> : null}

      <View style={{ flex: 1 }}>
      {areaRegion && mapOpened ? (
        <View pointerEvents={showingMap ? 'auto' : 'none'} importantForAccessibility={showingMap ? 'auto' : 'no-hide-descendants'}
          accessibilityElementsHidden={!showingMap} style={[StyleSheet.absoluteFill, { opacity: showingMap ? 1 : 0 }]}>
          <ExploreMap active={showingMap} filters={searchOptions} curated={curHits} curatedLinks={links.data ?? undefined}
            nationwideBounds={NATIONWIDE_BOUNDS} categories={featureChips} onOpen={openBath} onList={() => setView('list')} />
        </View>
      ) : null}
      {showingMap ? null : browsing ? (
        <ScrollView keyboardShouldPersistTaps="handled" accessibilityElementsHidden={showSuggestions}
          importantForAccessibility={showSuggestions ? 'no-hide-descendants' : 'auto'}
          contentContainerStyle={{ paddingVertical: 16, paddingBottom: 40 }}>
          <View style={{ marginHorizontal: 16, padding: 16, borderRadius: 20, backgroundColor: colors.ink }}>
            <T size={12} color="#C9C9C9">전국 목욕탕 인허가 목록</T>
            <Row gap={6} style={{ alignItems: 'flex-end' }}><T w="x" size={30} color={colors.white} style={{ lineHeight: 38 }}>{summary.data?.total.toLocaleString('ko-KR') ?? '—'}</T><T w="b" size={14} color={colors.white} style={{ marginBottom: 6 }}>곳</T></Row>
            <T size={12} color="#E5E5E5">그중 30년 넘게 문을 연 노포 {summary.data?.oldCount.toLocaleString('ko-KR') ?? '—'}곳</T>
          </View>

          {summary.error || curated.error ? (
            <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
              <PillButton label="시설 정보 다시 불러오기" kind="outline" onPress={() => { summary.retry(); curated.retry(); }} />
            </View>
          ) : null}
          <T w="b" size={14} style={{ paddingHorizontal: 16, marginTop: 20 }}>에디터가 직접 조사한 곳</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 8 }}>
            {(curated.data ?? []).map((c, i) => (
              <BathFavoriteCard overlay key={c.id} place={favoritePlace(c)} onPress={() => openBath('curated', c)} style={{ width: 168, borderRadius: 20, backgroundColor: colors.white, overflow: 'hidden' }}>
                <Tile color={TINT[i % TINT.length]} cell={12} style={{ height: 72 }}>
                  <View style={{ position: 'absolute', left: 10, top: 10, maxWidth: 96, height: 22, paddingHorizontal: 8, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}>
                    <T w="b" size={11} color={colors.white} lines={1}>{(c.category ?? '목욕탕').replace(/\s*\(.*\)/, '')}</T>
                  </View>
                </Tile>
                <View style={{ padding: 12, paddingTop: 10 }}>
                  <T w="b" size={14} lines={1}>{c.name}</T>
                  <T size={11} color={colors.sub}>{c.area}</T>
                  {c.min_price !== null ? <T w="b" size={12} color={colors.mintInk} style={{ marginTop: 6 }}>{won(c.min_price)}</T> : null}
                </View>
              </BathFavoriteCard>
            ))}
          </ScrollView>

          <Row style={{ paddingHorizontal: 16, marginTop: 20, justifyContent: 'space-between' }}>
            <T w="b" size={14}>지역별로 둘러보기</T>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAllRegions }} hitSlop={8}
              onPress={() => setShowAllRegions(!showAllRegions)}>
              <T size={13} color={colors.sub}>{showAllRegions ? '접기' : '전체 보기'}</T>
            </Pressable>
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, marginTop: 4 }}>
            {regionCards.map((r, i) => (
              <Pressable key={r} accessibilityRole="button" onPress={() => router.push({ pathname: '/search-region', params: { region: r, mode, date } })} style={{ width: '50%', padding: 4 }}>
                <Tile color={TINT[i % TINT.length]} cell={14} radius={18} style={{ height: 72, padding: 12, paddingHorizontal: 14 }}>
                  <T w="x" size={16}>{r}</T>
                  <T size={12} color={colors.body}>등록 시설 {summary.data?.counts[i]?.toLocaleString('ko-KR') ?? '—'}곳</T>
                </Tile>
              </Pressable>
            ))}
          </View>
          <T size={11} color={colors.sub} style={{ paddingHorizontal: 16, marginTop: 16, lineHeight: 17 }}>
            시설 목록은 목욕장업 인허가 공공데이터 기준이에요. 냉탕·세신·요금처럼 공공데이터에 없는 정보는 사장님과 진심러 제보로 채워갈 거예요.
          </T>
        </ScrollView>
      ) : (
        <FlatList
          data={pending || result.error ? [] : results}
          keyExtractor={(bath) => bath.id}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={15}
          contentContainerStyle={{ padding: 16, paddingTop: 14, paddingBottom: 40, gap: 8 }}
          ListHeaderComponent={
            <View style={{ gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T w="b" size={14}>{placeLabel || '전국'} {pending || result.error ? '—' : (total + (areaRegion ? curHits.length : 0)).toLocaleString('ko-KR')}곳</T>
                {!areaRegion ? <Pressable onPress={() => setByName(!byName)}><T size={12} color="#3A3A3A" style={{ textDecorationLine: 'underline' }}>{byName ? '이름순' : '오래된 순'}</T></Pressable> : null}
              </Row>
              {areaRegion ? featureChips : null}
              {areaRegion && (links.error || curated.error)
                ? <PillButton kind="outline" label="에디터 조사 정보 다시 불러오기" onPress={() => { links.retry(); curated.retry(); }} /> : null}
              {!pending && curHits.map((c) => (
                <CuratedBathResultCard key={c.id} bath={c} regional={regional} onPress={() => openBath('curated', c)} />
              ))}
            </View>
          }
          ListFooterComponent={!pending && !result.error && results.length < total ? (
            <PillButton label={current?.busy ? '불러오는 중…' : current?.error ? '다시 시도' : '더 보기'} disabled={current?.busy}
              kind="outline" onPress={() => void more()} />
          ) : undefined}
          ListEmptyComponent={pending ? <T>검색 중이에요…</T> : result.error ? (
            <PillButton label="검색 결과 다시 불러오기" kind="outline" onPress={result.retry} />
          ) : curHits.length ? undefined : (
            <View style={{ padding: 28, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center' }}>
              <T w="b" size={15}>{areaRegion ? `${placeLabel}에 조건에 맞는 목욕탕이 없어요` : '찾는 목욕탕이 없어요'}</T>
              <T size={12} color={colors.sub} style={{ textAlign: 'center', marginTop: 4 }}>{areaRegion ? '세부 지역이나 특징 필터를 바꿔 보세요.' : '검색어나 지역, 필터를 바꿔 보세요.'}</T>
            </View>
          )}
          renderItem={({ item }) => (
            <PublicBathResultCard bath={item} regional={regional} onPress={() => openBath('public', item)} />
          )}
        />
      )}
      {!areaRegion ? <SearchSuggestions visible={showSuggestions} suggestions={SUGGEST} onClose={closeSearch}
        onSelect={(value) => { setQ(value); closeSearch(); }} /> : null}
      </View>

    </SafeAreaView>
  );
}
