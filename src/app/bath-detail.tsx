import { Alert, Linking, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { DATA, YEAR, mapUrl, walk } from '@/data/baths';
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
  const { source, place } = useLocalSearchParams<{ source?: string; place?: string }>();
  const curated = source === 'curated' ? DATA.curated.find((entry) => entry.id === place) : undefined;
  const bath = source === 'public' && place && /^\d+$/.test(place) ? DATA.baths[Number(place)] : undefined;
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
      <PillButton label="다녀왔어요 · 기록하기" onPress={() => go({ pathname: '/record', params: { bath: name } })} />
      <PillButton kind="outline" label="지도에서 보기" onPress={() => {
        void Linking.openURL(mapUrl([name, address].filter(Boolean).join(' ')))
          .catch(() => Alert.alert('지도를 열지 못했어요', '잠시 후 다시 시도해 주세요.'));
      }} />
      <PillButton kind="ghost" label="바구니 챙기기" onPress={() => go({ pathname: '/checklist', params: { bath: name } })} />
    </View>
  );
  const head = (badge: string, badgeDark: boolean, type: string, name: string, sub: string) => (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <Row gap={6}>
          <View style={{ height: 22, paddingHorizontal: 8, borderRadius: 999, justifyContent: 'center', backgroundColor: badgeDark ? colors.ink : colors.mintBg }}>
            <T w="b" size={11} color={badgeDark ? colors.white : colors.ink}>{badge}</T>
          </View>
          <T size={12} color={colors.sub}>{type}</T>
        </Row>
        <T w="x" size={22} style={{ marginTop: 6 }}>{name}</T>
        <T size={13} color="#3A3A3A">{sub}</T>
      </View>
    </Row>
  );

  if (bath) {
    const b = bath;
    return (
      <Page>
        <TopBar title="목욕탕 상세" />
        <View style={{ padding: 20 }}>
          {head('인허가 데이터', false, DATA.types[b[3]], b[0], `${b[1]} ${b[2]}`)}
          <InfoRows rows={[
            ['주소', b[5] || '주소 정보 없음'],
            ['가까운 역', b[8] ? `${walk(b[8])} · ${b[8][1]}` : '1km 안에 지하철역 없음'],
            ['전화', b[6] || '번호 정보 없음'],
            ['문 연 해', `${b[4]}년 · ${YEAR - b[4]}년째`],
            ['발한실', b[7] ? '있음' : '없음 (신고 기준)'],
          ]} />
          <View style={{ marginTop: 12, padding: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.warnBg }}>
            <T w="b" size={13} color={colors.warnInk}>아직 확인 전이에요</T>
            <T size={12} color={colors.warnInk} style={{ marginTop: 4 }}>냉탕, 세신, 비치품, 운영 시간, 휴무, 요금은 방문 전에 확인해 주세요.</T>
          </View>
          {actions(b[0], b[5] || `${b[1]} ${b[2]}`)}
          <T size={11} color={colors.sub} style={{ marginTop: 12 }}>출처: {DATA.source}</T>
        </View>
      </Page>
    );
  }
  const c = curated!;
  const rows: [string, string][] = [['최저가', c.min ? `${c.min.toLocaleString('ko-KR')}원 (대인 1인)` : '요금 확인 중']];
  if (c.price) rows.push(['요금', c.price]);
  rows.push(['영업시간', c.hours || '확인 중'], ['휴무', c.off || '확인 중'], ['주소', c.addr]);
  return (
    <Page>
      <TopBar title="목욕탕 상세" />
      <View style={{ padding: 20 }}>
        {head('에디터 조사', true, c.type, c.name, `${c.area} · ${c.mood}`)}
        <InfoRows rows={rows} />
        <T w="b" size={13} style={{ marginTop: 14 }}>있는 시설</T>
        <Row gap={6} wrap style={{ marginTop: 8 }}>
          {(c.fac.length ? c.fac : ['확인 중']).map((f) => (
            <View key={f} style={{ height: 30, paddingHorizontal: 11, borderRadius: 999, backgroundColor: colors.mintBg, justifyContent: 'center' }}><T size={12} color={colors.mintDeep}>{f}</T></View>
          ))}
        </Row>
        <View style={{ marginTop: 14, padding: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.white }}>
          <T w="b" size={13}>에디터 메모</T>
          <T size={13} color={colors.body} style={{ marginTop: 4, lineHeight: 21 }}>{c.note || '메모 없음'}</T>
        </View>
        {actions(c.name, c.addr)}
        <T size={11} color={colors.sub} style={{ marginTop: 12 }}>조사일 {c.date} · 신뢰도 {c.trust} · 방문 전 전화로 확인을 권해요</T>
      </View>
    </Page>
  );
}
