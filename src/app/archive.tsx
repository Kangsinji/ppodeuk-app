import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Blob } from '@/components/Blob';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { Row, Screen, T, go } from '@/components/ui';
import { colors, moods } from '@/theme';
import { CAT_INFO } from '@/data/records';
import { fetchYear, useRecords } from '@/lib/records';

const VIS = (pub: boolean) => (pub ? '후기 공개' : '나만 보기');

// 11 아카이브 목록
export default function Archive() {
  const year = new Date().getFullYear();
  const { rows, loading, error } = useRecords(() => fetchYear(year), [year]);
  const stats = [
    [String(rows.length), '번의 목욕'],
    [String(rows.filter((r) => r.category === 'half').length), '번 반신욕'],
    [String(new Set(rows.filter((r) => r.bath_name).map((r) => r.bath_name)).size), '곳의 목욕탕'],
  ];
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12 }}>
          <T w="x" size={24}>나의 아카이브</T>
          <Row gap={4} style={{ padding: 4, borderRadius: 999, backgroundColor: colors.chip }}>
            <View style={{ height: 30, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', backgroundColor: colors.white }}><T w="b" size={12}>목록</T></View>
            <Pressable onPress={() => go('/calendar')} style={{ height: 30, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center' }}><T size={12} color={colors.sub}>캘린더</T></Pressable>
          </Row>
        </Row>

        <View style={{ marginHorizontal: 24, marginTop: 16, padding: 18, borderRadius: 24, backgroundColor: colors.ink, overflow: 'hidden' }}>
          <T size={12} color="#B8B8B8">{year}년 나의 목욕</T>
          <T w="x" size={20} color={colors.white} style={{ marginTop: 4 }}>새벽 냉탕파</T>
          <Row gap={18} style={{ marginTop: 14 }}>
            {stats.map(([n, l]) => (
              <View key={l}><T w="x" size={22} color={colors.white}>{n}</T><T size={11} color="#B8B8B8">{l}</T></View>
            ))}
          </Row>
          <Blob size={96} color="blue" rotate={-8} style={{ position: 'absolute', right: -10, top: 14 }} />
        </View>

        <Pressable onPress={() => go('/coupon')} style={{ marginHorizontal: 24, marginTop: 10, padding: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.mintBg, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Row gap={3}>{[0, 1, 2, 3, 4].map((i) => <View key={i} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.ink }} />)}</Row>
          <View style={{ flex: 1 }}>
            <T w="b" size={13}>청수탕 입장권 5/5</T>
            <T size={13}>바나나우유 쿠폰이 열렸어요</T>
          </View>
          <Feather name="chevron-right" size={18} color={colors.ink} />
        </Pressable>

        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, marginTop: 18, marginBottom: 10 }}>
          <T w="b" size={16}>최근 기록</T>
          <T size={12} color={colors.sub}>최신순</T>
        </Row>
        <View style={{ paddingHorizontal: 24, gap: 10 }}>
          {loading && rows.length === 0 ? <T size={13} color={colors.sub}>불러오는 중…</T> : null}
          {error ? <T size={12} color="#B8412A">불러오지 못했어요: {error}</T> : null}
          {!loading && !error && rows.length === 0 ? (
            <Pressable onPress={() => go('/record-start')} style={{ padding: 16, borderRadius: 18, backgroundColor: colors.white, alignItems: 'center' }}>
              <T size={13} color={colors.sub}>아직 기록이 없어요</T>
              <T w="b" size={14} style={{ marginTop: 4 }}>첫 목욕 기록하기 →</T>
            </Pressable>
          ) : null}
          {rows.slice(0, 30).map((t) => (
            <View key={t.id} style={{ flexDirection: 'row', borderRadius: 18, overflow: 'hidden', backgroundColor: colors.white }}>
              <View style={{ width: 68, backgroundColor: CAT_INFO[t.category].tile, alignItems: 'center', justifyContent: 'center' }}>
                <T w="b" size={11} color="#1F2A27">{Number(t.recorded_on.slice(5, 7))}월</T>
                <T w="x" size={24} style={{ lineHeight: 28 }}>{t.recorded_on.slice(8, 10)}</T>
              </View>
              <View style={{ width: 0, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: colors.line }} />
              <View style={{ flex: 1, padding: 12, paddingHorizontal: 14 }}>
                <T w="b" size={15}>{t.title}</T>
                <T size={12} color={colors.sub} lines={1}>{t.memo || [...t.keywords, ...t.items].join(', ') || '메모 없음'}</T>
                <Row gap={6} style={{ marginTop: 8 }}>
                  {[moods[t.mood]?.label ?? '', VIS(t.is_public)].map((x) => <View key={x} style={{ height: 22, paddingHorizontal: 8, borderRadius: 999, backgroundColor: colors.soft, justifyContent: 'center' }}><T size={11}>{x}</T></View>)}
                </Row>
              </View>
              {t.category === 'bath' ? (
                <Pressable onPress={() => go('/detail')} style={{ alignSelf: 'center', marginRight: 12, height: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}>
                  <T w="b" size={12} color={colors.white}>다시 가기</T>
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      </Screen>
      <BottomNav active="calendar" />
    </View>
  );
}
