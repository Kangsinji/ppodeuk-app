import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Blob, MoodFace } from '@/components/Blob';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { PillButton, Row, Screen, T, go } from '@/components/ui';
import { colors, moods } from '@/theme';
import { ArchiveMoodFilters } from '@/components/records/ArchiveMoodFilters';
import { fetchYear, useRecordQuery } from '@/lib/records';

// 11 아카이브 목록
export default function Archive() {
  const year = new Date().getFullYear();
  const [limit, setLimit] = useState(30);
  const [filter, setFilter] = useState<number | null>(null);
  const load = useCallback(() => fetchYear(year), [year]);
  const { data, loading, error, retry } = useRecordQuery(load);
  const rows = data ?? [];
  const filteredRows = filter === null ? rows : rows.filter((record) => record.mood === filter);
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
          <T w="x" size={20} color={colors.white} style={{ marginTop: 4 }}>목욕 기록 모아보기</T>
          <T w="x" size={22} color={colors.white} style={{ marginTop: 12 }}>{rows.length}번의 목욕</T>
          <Blob size={96} color="blue" rotate={-8} style={{ position: 'absolute', right: -10, top: 14 }} />
        </View>

        <ArchiveMoodFilters value={filter} onChange={(mood) => { setFilter(mood); setLimit(30); }} />

        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, marginTop: 18, marginBottom: 10 }}>
          <T w="b" size={16}>최근 기록</T>
          <T size={12} color={colors.sub}>최신순</T>
        </Row>
        <View style={{ paddingHorizontal: 24, gap: 10 }}>
          {loading && rows.length === 0 ? <T size={13} color={colors.sub}>불러오는 중…</T> : null}
          {error ? <><T size={13}>기록을 불러오지 못했어요.</T><PillButton label="다시 시도" kind="outline" onPress={retry} /></> : null}
          {!loading && !error && rows.length === 0 ? (
            <Pressable onPress={() => go('/record-start')} style={{ padding: 16, borderRadius: 18, backgroundColor: colors.white, alignItems: 'center' }}>
              <T size={13} color={colors.sub}>아직 기록이 없어요</T>
              <T w="b" size={14} style={{ marginTop: 4 }}>첫 목욕 기록하기 →</T>
            </Pressable>
          ) : null}
          {!loading && !error && rows.length > 0 && filteredRows.length === 0
            ? <T size={13} color={colors.sub}>이 기분으로 남긴 기록이 없어요.</T> : null}
          {filteredRows.slice(0, limit).map((t) => (
            <Pressable key={t.id} accessibilityRole="button"
              onPress={() => go({ pathname: '/record-detail', params: { id: t.id, from: 'archive' } })} style={{ flexDirection: 'row', borderRadius: 18, overflow: 'hidden', backgroundColor: colors.white }}>
              <View style={{ width: 68, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' }}>
                <T w="b" size={11} color="#1F2A27">{Number(t.recorded_on.slice(5, 7))}월</T>
                <T w="x" size={24} style={{ lineHeight: 28 }}>{t.recorded_on.slice(8, 10)}</T>
              </View>
              <View style={{ width: 0, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: colors.line }} />
              <View style={{ flex: 1, padding: 12, paddingHorizontal: 14 }}>
                <T w="b" size={15}>{t.title}</T>
                <T size={12} color={colors.sub} lines={1}>{t.memo || [...t.keywords, ...t.items].join(', ') || '메모 없음'}</T>
                {moods[t.mood] ? (
                  <Row gap={6} style={{ marginTop: 6 }}>
                    <MoodFace mood={t.mood} size={22} />
                    <T size={11}>{moods[t.mood].label}</T>
                  </Row>
                ) : null}
              </View>
            </Pressable>
          ))}
          {filteredRows.length > limit ? <PillButton label="기록 더 보기" kind="outline" onPress={() => setLimit((count) => count + 30)} /> : null}
        </View>
      </Screen>
      <BottomNav active="calendar" />
    </View>
  );
}
