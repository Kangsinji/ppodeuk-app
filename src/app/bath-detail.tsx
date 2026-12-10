import { useCallback } from 'react';
import { Alert, Linking, View } from 'react-native';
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
import { colors } from '@/theme';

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

export default function BathDetail() {
  const { source, place, id } = useLocalSearchParams<{ source?: string; place?: string; id?: string }>();
  const publicId = id || (source === 'public' && /^\d+$/.test(place ?? '') ? legacyIds[Number(place)] : undefined);
  const curatedId = source === 'curated' ? place : undefined;
  const load = useCallback(async () => ({
    bath: publicId ? await getBathById(publicId) : null,
    curated: curatedId ? await getCuratedBathById(curatedId) : null,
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
    return (
      <Page>
        <TopBar title="목욕탕 상세" />
        <View style={{ padding: 20 }}>
          {head('인허가 데이터', false, favoritePlace(b), [b.province, b.district].filter(Boolean).join(' '))}
          <InfoRows rows={[
            ['주소', b.address || b.road_address || '주소 정보 없음'],
            ['가까운 역', formatStation(b.station) || '가까운 역 정보 없음'],
            ['전화', b.phone || '번호 정보 없음'],
            ['문 연 해', b.licensed_year ? `${b.licensed_year}년` : '확인 중'],
            ['발한실', b.sauna_status || '미확인'],
          ]} />
          <View style={{ marginTop: 12, padding: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.warnBg }}>
            <T w="b" size={13} color={colors.warnInk}>아직 확인 전이에요</T>
            <T size={12} color={colors.warnInk} style={{ marginTop: 4 }}>냉탕, 세신, 비치품, 운영 시간, 휴무, 요금은 방문 전에 확인해 주세요.</T>
          </View>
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
  if (c.price) rows.push(['요금', c.price]);
  rows.push(['영업시간', c.hours || '확인 중'], ['휴무', c.off_days || '확인 중'], ['주소', c.address || '']);
  return (
    <Page>
      <TopBar title="목욕탕 상세" />
      <View style={{ padding: 20 }}>
        {head('에디터 조사', true, favoritePlace(c))}
        <InfoRows rows={rows} />
        <T w="b" size={13} style={{ marginTop: 14 }}>있는 시설</T>
        <Row gap={6} wrap style={{ marginTop: 8 }}>
          {(c.facilities?.length ? c.facilities : ['확인 중']).map((f) => (
            <View key={f} style={{ height: 30, paddingHorizontal: 11, borderRadius: 999, backgroundColor: colors.mintBg, justifyContent: 'center' }}><T size={12} color={colors.mintDeep}>{f}</T></View>
          ))}
        </Row>
        <View style={{ marginTop: 14, padding: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.white }}>
          <T w="b" size={13}>에디터 메모</T>
          <T size={13} color={colors.body} style={{ marginTop: 4, lineHeight: 21 }}>{c.note || '메모 없음'}</T>
        </View>
        {actions(c.name, c.address || '')}
        <T size={11} color={colors.sub} style={{ marginTop: 12 }}>조사일 {c.survey_date} · 신뢰도 {c.trust} · 방문 전 전화로 확인을 권해요</T>
        <BathReviews key={c.id} curatedId={c.id} />
      </View>
    </Page>
  );
}
