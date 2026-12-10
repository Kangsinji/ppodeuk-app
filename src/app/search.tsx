import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { PillButton, RoundButton, Row, T, Tile, go } from '@/components/ui';
import { BathFavoriteCard } from '@/components/BathFavorite';
import { favoritePlace } from '@/lib/favoriteBaths';
import { getBathCount, getCuratedBaths, searchBaths } from '@/services/bathService';
import { bathDetailHref, formatStation, won } from '@/services/bathDisplay';
import { useAsyncData } from '@/hooks/use-async-data';
import type { BathDetail } from '@/types/bath';
import { colors, fonts } from '@/theme';

const REGIONS = ['전국', '서울', '경기', '부산', '경남', '인천', '대구', '경북', '전남광주', '전북', '강원', '충남', '충북', '울산', '대전', '제주', '세종'];
const TYPE_CHIPS = [{ name: '동네 목욕탕', t: 0 }, { name: '사우나', t: 1 }, { name: '찜질방', t: 2 }, { name: '한증막', t: 4 }, { name: '호텔 사우나', t: 5 }, { name: '헬스장 사우나', t: 3 }];
const TINT = ['#BFE9DD', '#BFE0F5', '#D7F0C8', '#FFF0B8', '#FCD9EA', '#E7DDF7', '#FFE6D6', '#E3F2DC'];
const SUGGEST = ['온천', '해수탕', '을지로3가역', '서면역', '불가마', '전주'];

function Pill({ label, on, onPress, mint }: { label: string; on: boolean; onPress: () => void; mint?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityState={{ selected: on }}
      style={{ height: mint ? 32 : 36, paddingHorizontal: mint ? 12 : 13, borderRadius: 999, justifyContent: 'center',
        backgroundColor: on ? (mint ? colors.mintBg : colors.ink) : mint ? colors.white : colors.chip,
        borderWidth: mint ? 1.5 : 0, borderColor: on ? colors.ink : colors.line }}>
      <T w={on ? 'b' : 'r'} size={mint ? 12 : 13} color={on && !mint ? colors.white : colors.body}>{on && mint ? '✓ ' : ''}{label}</T>
    </Pressable>
  );
}

// 02-B 전국 목욕탕 검색
export default function Search() {
  const { mode, date } = useLocalSearchParams<{ mode?: string; date?: string }>();
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('전국');
  const [type, setType] = useState<number | null>(null);
  const [old, setOld] = useState(false);
  const [sweat, setSweat] = useState(false);
  const [near, setNear] = useState(false);
  const [byName, setByName] = useState(false);

  const words = useMemo(() => q.trim().toLowerCase().split(/\s+/).filter(Boolean), [q]);
  const browsing = !words.length && region === '전국' && type === null && !old && !sweat && !near;

  const [keyword, setKeyword] = useState('');
  const [extras, setExtras] = useState<{ firstPage: NonNullable<Awaited<ReturnType<typeof searchBaths>>>; rows: BathDetail[]; nextPage: number; busy: boolean; error: boolean }>();
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(q), 250);
    return () => clearTimeout(timer);
  }, [q]);

  const filters = useCallback((page: number) => searchBaths({
    keyword, province: region, category: type === null ? undefined : ['동네 목욕탕', '사우나', '사우나·찜질방', '헬스장 사우나', '한증막', '호텔 사우나'][type],
    oldOnly: old, saunaOnly: sweat, nearStation: near, sort: byName ? 'name' : 'old', page,
  }), [keyword, region, type, old, sweat, near, byName]);
  const firstPage = useCallback(() => browsing ? Promise.resolve(null) : filters(0), [browsing, filters]);
  const result = useAsyncData(firstPage);
  const loadCurated = useCallback(() => getCuratedBaths(), []);
  const curated = useAsyncData(loadCurated);
  const loadSummary = useCallback(async () => {
    if (!browsing) return null;
    const [total, oldCount, ...counts] = await Promise.all([
      getBathCount(), getBathCount({ oldOnly: true }),
      ...REGIONS.slice(1, 9).map((province) => getBathCount({ province })),
    ]);
    return { total, oldCount, counts };
  }, [browsing]);
  const summary = useAsyncData(loadSummary);
  const current = extras?.firstPage === result.data ? extras : undefined;
  const results = [...(result.data?.baths ?? []), ...(current?.rows ?? [])];
  const total = result.data?.total ?? 0;
  const pending = result.loading || q !== keyword;

  const openBath = (source: 'public' | 'curated', bath: { id: string; name: string }) => {
    if (mode === 'record') {
      go({ pathname: '/record', params: { bath: bath.name, bathId: source === 'public' ? bath.id : undefined, date } });
    } else if (mode === 'verify-record') {
      go({ pathname: '/verify', params: { purpose: 'record', date, ...(source === 'public' ? { bathId: bath.id } : { curatedId: bath.id }) } });
    } else {
      go(bathDetailHref(source, bath.id));
    }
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

  const curHits = type !== null || old || sweat || near || (!words.length && region === '전국') ? [] :
    (curated.data ?? []).filter((c) =>
      (region === '전국' || c.area?.startsWith(region) || (region === '전남광주' && /^(광주|전남)/.test(c.area ?? ''))) &&
      words.every((word) => [c.name, c.category, c.area, c.mood, c.address, c.note].join(' ').toLowerCase().includes(word)));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Row gap={8} style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <RoundButton icon="chevron-left" label="뒤로" />
        <Row gap={8} style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.ink, paddingLeft: 16, paddingRight: 8 }}>
          <Feather name="search" size={18} color={colors.ink} />
          <TextInput value={q} onChangeText={setQ} placeholder="이름, 동네, 역 이름…" placeholderTextColor="#8A8A8A" returnKeyType="search" accessibilityLabel="목욕탕 검색"
            style={{ flex: 1, fontSize: 16, color: colors.ink, fontFamily: fonts.r, paddingVertical: 0 }} />
          {q ? (
            <Pressable onPress={() => setQ('')} accessibilityLabel="검색어 지우기" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="x" size={14} color="#3A3A3A" />
            </Pressable>
          ) : null}
        </Row>
        {!mode ? <RoundButton icon="bookmark" label="즐겨찾기" onPress={() => go('/member-places')} /> : null}
      </Row>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6, paddingHorizontal: 16, paddingTop: 12 }}>
          {REGIONS.map((r) => <Pill key={r} label={r} on={region === r} onPress={() => setRegion(r)} />)}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6, paddingHorizontal: 16, paddingTop: 8 }}>
          <Pill mint label="역 도보 10분" on={near} onPress={() => setNear(!near)} />
          <Pill mint label="30년 넘은 노포" on={old} onPress={() => setOld(!old)} />
          <Pill mint label="발한실 있음" on={sweat} onPress={() => setSweat(!sweat)} />
          {TYPE_CHIPS.map((x) => <Pill mint key={x.name} label={x.name} on={type === x.t} onPress={() => setType(type === x.t ? null : x.t)} />)}
        </ScrollView>
      </View>

      {browsing ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: 16, paddingBottom: 40 }}>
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

          <T w="b" size={14} style={{ paddingHorizontal: 16, marginTop: 20 }}>이렇게 찾아보세요</T>
          <Row gap={6} wrap style={{ paddingHorizontal: 16, marginTop: 8 }}>
            {SUGGEST.map((s) => (
              <Pressable key={s} onPress={() => setQ(s)} style={{ height: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' }}>
                <T size={13} color={colors.body}>{s}</T>
              </Pressable>
            ))}
          </Row>

          <T w="b" size={14} style={{ paddingHorizontal: 16, marginTop: 20 }}>지역별로 둘러보기</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, marginTop: 4 }}>
            {REGIONS.slice(1, 9).map((r, i) => (
              <Pressable key={r} onPress={() => setRegion(r)} style={{ width: '50%', padding: 4 }}>
                <Tile color={TINT[i]} cell={14} radius={18} style={{ height: 72, padding: 12, paddingHorizontal: 14 }}>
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
                <T w="b" size={14}>{region} {pending || result.error ? '—' : total.toLocaleString('ko-KR')}곳</T>
                <Pressable onPress={() => setByName(!byName)}><T size={12} color="#3A3A3A" style={{ textDecorationLine: 'underline' }}>{byName ? '이름순' : '오래된 순'}</T></Pressable>
              </Row>
              {curHits.map((c) => (
                <BathFavoriteCard key={c.id} place={favoritePlace(c)} onPress={() => openBath('curated', c)}
                  style={{ paddingRight: 10, borderRadius: 20, backgroundColor: colors.ink }}
                  contentStyle={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                  <View style={{ flex: 1 }}>
                    <T w="b" size={11} color="#7EE2C4">에디터 조사</T>
                    <T w="b" size={15} color={colors.white}>{c.name}</T>
                    <T size={12} color="#D0D0D0">{[c.area, won(c.min_price)].filter(Boolean).join(' · ')}</T>
                  </View>
                  <Feather name="chevron-right" size={18} color={colors.white} />
                </BathFavoriteCard>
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
              <T w="b" size={15}>찾는 목욕탕이 없어요</T>
              <T size={12} color={colors.sub} style={{ textAlign: 'center', marginTop: 4 }}>{'검색어나 지역, 필터를 바꿔 보세요.'}</T>
            </View>
          )}
          renderItem={({ item: b }) => {
            return (
              <BathFavoriteCard place={favoritePlace(b)} onPress={() => openBath('public', b)}
                style={{ paddingRight: 10, borderRadius: 20, backgroundColor: colors.white }}
                contentStyle={{ flexDirection: 'row', gap: 12, padding: 12 }}>
                <Tile color={TINT[0]} cell={10} radius={14} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
                  <T w="b" size={10} color="#1F2A27" style={{ textAlign: 'center', lineHeight: 12 }}>{b.licensed_year ? String(b.licensed_year) + '\n개업' : '연도 미확인'}</T>
                </Tile>
                <View style={{ flex: 1 }}>
                  <T w="b" size={15} lines={1}>{b.name}</T>
                  <T size={12} color={colors.sub}>{[b.province, b.district, b.category].filter(Boolean).join(' · ')}</T>
                  <T size={11} color={colors.sub} lines={1} style={{ marginTop: 2 }}>{formatStation(b.station) || b.address || b.road_address}</T>
                </View>
              </BathFavoriteCard>
            );
          }}
        />
      )}

    </SafeAreaView>
  );
}
