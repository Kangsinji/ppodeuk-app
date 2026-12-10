import { useCallback } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { BathReviews } from '@/components/reviews/BathReviews';
import { BathFavorite } from '@/components/BathFavorite';
import { favoritePlace, type FavoritePlace } from '@/lib/favoriteBaths';
import { getBathById, getBathMapUrl, getCuratedBathById } from '@/services/bathService';
import { formatStation } from '@/services/bathDisplay';
import { isVisitPoint } from '@/services/visitProximity';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { useAsyncData } from '@/hooks/use-async-data';
import legacyIds from '@/data/legacy-bath-ids.json';
import publicBathDetails from '@/data/public-bath-visit-details.json';
import { colors } from '@/theme';

import type { BathVisitInfoSource, PublicBathVisitInfo } from '@/types/bath';

const publicBathVisitInfo: Readonly<Partial<Record<string, PublicBathVisitInfo>>> = publicBathDetails;

function publishedValue(value?: string | null) {
  const text = value?.trim();
  return text && !['미확인', '확인 중'].includes(text) ? text : undefined;
}

function InfoRows({ rows }: { rows: [string, string][] }) {
  return (
    <View style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 4, borderRadius: 18, backgroundColor: colors.white }}>
      {rows.map(([k, v], i) => (
        <Row key={k} gap={12} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.soft, alignItems: 'flex-start' }}>
          <T size={13} color={colors.sub} style={{ width: 64 }}>{k}</T>
          <T size={13} style={{ flex: 1 }}>{v}</T>
        </Row>
      ))}
    </View>
  );
}

function VisitInfoSources({ checkedOn, sources }: { checkedOn?: string | null; sources: BathVisitInfoSource[] }) {
  return (
    <View style={{ marginTop: 10, gap: 4 }}>
      {checkedOn ? <T size={12} color={colors.sub}>방문 정보 확인일 {checkedOn}</T> : null}
      {sources.map(({ label, url }) => (
        <Pressable key={url} accessibilityRole="link" style={{ alignSelf: 'flex-start', paddingVertical: 8 }}
          onPress={() => {
            void Linking.openURL(url)
              .catch(() => Alert.alert('출처를 열지 못했어요', '잠시 후 다시 시도해 주세요.'));
          }}>
          <T size={12} color={colors.mintDeep} style={{ textDecorationLine: 'underline' }}>{label}</T>
        </Pressable>
      ))}
    </View>
  );
}

export default function BathDetail() {
  const { source, place, id } = useLocalSearchParams<{ source?: string; place?: string; id?: string }>();
  const publicId = id || (source === 'public' && /^\d+$/.test(place ?? '') ? legacyIds[Number(place)] : undefined);
  const curatedId = source === 'curated' ? place : undefined;
  const load = useCallback(async () => ({
    bath: publicId ? await getBathById(publicId) : null,
    curated: curatedId ? await getCuratedBathById(curatedId) : null,
    loadedAt: Date.now(),
  }), [publicId, curatedId]);
  const { data, loading, error, retry } = useAsyncData(load);
  const bath = data?.bath;
  const curated = data?.curated;
  if (loading || error) {
    return (
      <Page>
        <TopBar title="목욕탕 상세" />
        <View style={{ padding: 24, gap: 12 }}>
          <T>{loading ? '목욕탕 정보를 불러오는 중이에요.' : '목욕탕 정보를 불러오지 못했어요.'}</T>
          {error ? <PillButton label="다시 시도" onPress={retry} /> : null}
        </View>
      </Page>
    );
  }
  if (!curated && !bath) {
    return (
      <Page>
        <TopBar title="목욕탕 상세" />
        <View style={{ padding: 24, gap: 16 }}>
          <T>이 목욕탕을 찾을 수 없어요.</T>
          <PillButton label="목욕탕 검색" onPress={() => go('/search')} />
        </View>
      </Page>
    );
  }
  const actions = (name: string, address: string) => (
    <View style={{ marginTop: 16, gap: 8 }}>
      <PillButton kind="outline" label="지도에서 보기" onPress={() => {
        void Linking.openURL(getBathMapUrl(name, address))
          .catch(() => Alert.alert('지도를 열지 못했어요', '잠시 후 다시 시도해 주세요.'));
      }} />
      <PillButton kind="ghost" label="바구니 챙기기" onPress={() => go({ pathname: '/checklist', params: { bath: name } })} />
      {!exhibitionMode && bath && isVisitPoint(bath) ? (
        <PillButton kind="outline" icon="map-pin" label="위치로 방문 인증"
          onPress={() => go({ pathname: '/verify-location', params: { id: bath.id } })} />
      ) : null}
    </View>
  );
  const head = (badge: string, badgeDark: boolean, place: FavoritePlace, area = place.location) => (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <Row gap={6}>
          <View style={{ height: 22, paddingHorizontal: 8, borderRadius: 999, justifyContent: 'center', backgroundColor: badgeDark ? colors.ink : colors.mintBg }}>
            <T w="b" size={11} color={badgeDark ? colors.white : colors.ink}>{badge}</T>
          </View>
          <T size={12} color={colors.sub} style={{ flexShrink: 1 }}>{[place.category, area].filter(Boolean).join(' · ')}</T>
        </Row>
        <Row gap={12} style={{ marginTop: 6, alignItems: 'center' }}>
          <T w="x" size={22} style={{ flex: 1, minWidth: 0 }}>{place.name}</T>
          <BathFavorite place={place} />
        </Row>
        {place.mood ? <T size={13} color="#3A3A3A">{place.mood}</T> : null}
      </View>
    </Row>
  );

  if (bath) {
    const b = bath;
    const station = formatStation(b.station);
    const candidate = b.visit_info ?? publicBathVisitInfo[b.id];
    const street = b.road_address || b.address || '';
    const info = candidate && candidate.name === b.name && street.includes(candidate.address)
      ? candidate
      : undefined;
    const currentInfo = info?.expiresAt && data.loadedAt >= Date.parse(info.expiresAt) ? undefined : info;
    const storedPrice = publishedValue(b.price);
    const price = storedPrice?.includes('행정안전부 착한가격업소 · 2026.09 기준')
      ? currentInfo?.price ?? storedPrice
      : storedPrice ?? currentInfo?.price;
    const hours = currentInfo?.hours;
    const sauna = publishedValue(b.sauna_status);
    const holiday = publishedValue(b.regular_holiday) ?? info?.holiday;
    const missing = [!hours && '영업시간', !holiday && !hours?.includes('휴무') && '휴무', !price && '요금'].filter(Boolean);
    const rows: [string, string][] = [['주소', b.address || b.road_address || '주소 정보 없음']];
    if (station) rows.push(['가까운 역', station]);
    if (b.phone) rows.push(['전화', b.phone]);
    if (b.licensed_year) rows.push(['인허가 연도', `${b.licensed_year}년`]);
    if (sauna) rows.push(['발한실', sauna]);
    if (price) rows.push(['요금', price]);
    if (hours) rows.push(['영업시간', hours]);
    if (holiday) rows.push(['휴무', holiday]);
    return (
      <Page>
        <TopBar title="목욕탕 상세" />
        <View style={{ padding: 20 }}>
          {head('인허가 데이터', false, favoritePlace(b), [b.province, b.district].filter(Boolean).join(' '))}
          <InfoRows rows={rows} />
          {missing.length ? (
            <T size={12} color={colors.sub} style={{ marginTop: 10 }}>
              {`${missing.join('·')} 정보는 방문 전에 시설에 확인해 주세요.`}
            </T>
          ) : null}
          {info ? <VisitInfoSources checkedOn={info.checkedOn} sources={info.sources} /> : null}
          {actions(b.name, b.address || b.road_address || [b.province, b.district].filter(Boolean).join(' '))}
          <T size={11} color={colors.sub} style={{ marginTop: 12 }}>출처: {b.source || '목욕장업 인허가 공공데이터'}</T>
          <BathReviews key={b.id} bathId={b.id} />
        </View>
      </Page>
    );
  }
  const c = curated!;
  const rows: [string, string][] = [];
  if (c.min_price !== null) rows.push(['최저가', `${c.min_price.toLocaleString('ko-KR')}원 (대인 1인)`]);
  const price = publishedValue(c.price);
  const hours = publishedValue(c.hours);
  const offDays = publishedValue(c.off_days);
  if (price) rows.push(['요금', price]);
  if (hours) rows.push(['영업시간', hours]);
  if (offDays) rows.push(['휴무', offDays]);
  if (c.address) rows.push(['주소', c.address]);
  return (
    <Page>
      <TopBar title="목욕탕 상세" />
      <View style={{ padding: 20 }}>
        {head('에디터 조사', true, favoritePlace(c))}
        <InfoRows rows={rows} />
        {c.facilities?.length ? (
          <>
            <T w="b" size={13} style={{ marginTop: 14 }}>있는 시설</T>
            <Row gap={6} wrap style={{ marginTop: 8 }}>
              {c.facilities.map((facility) => (
                <View key={facility} style={{ height: 30, paddingHorizontal: 11, borderRadius: 999, backgroundColor: colors.mintBg, justifyContent: 'center' }}>
                  <T size={12} color={colors.mintDeep}>{facility}</T>
                </View>
              ))}
            </Row>
          </>
        ) : null}
        {c.note ? <View style={{ marginTop: 14, padding: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.white }}>
          <T w="b" size={13}>에디터 메모</T>
          <T size={13} color={colors.body} style={{ marginTop: 4, lineHeight: 21 }}>{c.note}</T>
        </View> : null}
        {c.visit_info_sources?.length ? (
          <VisitInfoSources checkedOn={c.survey_date} sources={c.visit_info_sources} />
        ) : null}
        {actions(c.name, c.address || '')}
        <T size={11} color={colors.sub} style={{ marginTop: 12 }}>조사일 {c.survey_date} · 신뢰도 {c.trust} · 방문 전 전화로 확인을 권해요</T>
        <BathReviews key={c.id} curatedId={c.id} />
      </View>
    </Page>
  );
}
