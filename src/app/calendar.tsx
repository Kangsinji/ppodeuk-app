import { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { MoodFace } from '@/components/Blob';
import BathCharacter from '@/components/graphics/BathCharacter';
import { Card, PillButton, RoundButton, Row, Screen, T, Tile, go } from '@/components/ui';
import { CAT_INFO, Cat } from '@/data/records';
import { fetchMonth, parseRecordDate, recordDateError, RecordRow, useRecordQuery } from '@/lib/records';
import { colors, moods } from '@/theme';

const FILTERS: { name: string; key: Cat | null }[] = [
  { name: '전체', key: null }, { name: '목욕탕', key: 'bath' }, { name: '반신욕', key: 'half' }, { name: '집 목욕', key: 'home' },
];
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

// 10 아카이브 캘린더
export default function Calendar() {
  const { date, entry } = useLocalSearchParams<{ date?: string; entry?: string }>();
  return <CalendarMonth key={`${date ?? ''}-${entry ?? ''}`} date={date} />;
}

function CalendarMonth({ date }: { date?: string }) {
  const now = new Date();
  const initialDate = parseRecordDate(date);
  const initialMonth = initialDate ?? now;
  const [ym, setYm] = useState({ y: initialMonth.getFullYear(), m: initialMonth.getMonth() + 1 });
  const [sel, setSel] = useState(initialDate?.getDate() ?? null);
  const [showDateNotice, setShowDateNotice] = useState(false);
  const [filter, setFilter] = useState<Cat | null>(null);
  const load = useCallback(() => fetchMonth(ym.y, ym.m), [ym.y, ym.m]);
  const { data, loading, error, retry } = useRecordQuery(load);
  const prefix = `${ym.y}-${String(ym.m).padStart(2, '0')}-`;
  const rows = data?.filter((row) => row.recorded_on.startsWith(prefix)) ?? [];
  const byDay = new Map<number, RecordRow[]>();
  for (const row of rows) {
    if (filter && row.category !== filter) continue;
    const day = Number(row.recorded_on.slice(8, 10));
    const records = byDay.get(day) ?? [];
    records.push(row);
    byDay.set(day, records);
  }
  const days = [...byDay.keys()];
  const previewDay = sel ?? (days.length ? Math.max(...days) : null);
  const selected = previewDay === null ? [] : byDay.get(previewDay) ?? [];
  const selectedDate = sel === null ? undefined : `${prefix}${String(sel).padStart(2, '0')}`;
  const selectDay = (day: number | null) => {
    setSel(day);
    setShowDateNotice(false);
  };
  const startRecord = () => {
    if (!selectedDate) return;
    if (recordDateError(selectedDate)) {
      setShowDateNotice(true);
      return;
    }
    go({ pathname: '/record-start', params: { date: selectedDate } });
  };

  const firstDow = new Date(ym.y, ym.m - 1, 1).getDay();
  const lastDay = new Date(ym.y, ym.m, 0).getDate();
  const cells = Array.from({ length: Math.ceil((firstDow + lastDay) / 7) * 7 }, (_, i) => i - firstDow + 1);
  const count = (c: Cat) => rows.filter((r) => r.category === c).length;
  const shift = (n: number) => { selectDay(null); setYm(({ y, m }) => { const d = new Date(y, m - 1 + n, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; }); };
  const lab = (n: number) => { const d = new Date(ym.y, ym.m - 1 + n, 1); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`; };

  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12 }}>
          <T w="x" size={22}>나의 아카이브</T>
          <Row gap={4} style={{ padding: 4, borderRadius: 999, backgroundColor: colors.chip }}>
            <Pressable onPress={() => go('/archive')} style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center' }}><T size={12} color={colors.sub}>목록</T></Pressable>
            <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', backgroundColor: colors.white }}><T w="b" size={12}>캘린더</T></View>
          </Row>
        </Row>

        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12 }}>
          <Pressable onPress={() => shift(-1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="이전 달"><T size={13} color={colors.sub}>{lab(-1)}</T></Pressable>
          <T w="x" size={22}>{lab(0)}</T>
          <Pressable onPress={() => shift(1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="다음 달"><T size={13} color={colors.sub}>{lab(1)}</T></Pressable>
        </Row>
        <Row gap={6} style={{ paddingHorizontal: 20, marginTop: 6 }}>
          <T size={13} color={colors.body}>이번 달 <T w="b" size={13}>목욕 {rows.length}번</T> · 목욕탕 {count('bath')} · 반신욕 {count('half')} · 집 목욕 {count('home')}</T>
          {loading ? <ActivityIndicator size="small" color={colors.sub} /> : null}
        </Row>
        {error ? (
          <View style={{ paddingHorizontal: 20, marginTop: 10, gap: 6 }}>
            <T size={13}>기록을 불러오지 못했어요.</T>
            <PillButton label="다시 시도" kind="outline" onPress={retry} />
          </View>
        ) : null}

        <Row wrap gap={4} style={{ paddingHorizontal: 20, marginTop: 10 }}>
          {FILTERS.map((f) => {
            const on = filter === f.key;
            return (
              <Pressable key={f.name} onPress={() => setFilter(f.key)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ height: 32, paddingHorizontal: 9, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: on ? colors.ink : colors.chip }}>
                {f.key ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: CAT_INFO[f.key].dot }} /> : null}
                <T w={on ? 'b' : 'r'} size={12} color={on ? colors.white : colors.body}>{f.name}</T>
              </Pressable>
            );
          })}
        </Row>

        <View style={{ flexDirection: 'row', paddingHorizontal: 16, marginTop: 14 }}>
          {WEEK.map((w, i) => (
            <T key={w} w="b" size={12} color={i === 0 ? '#B8412A' : i === 6 ? '#2F6FAE' : colors.sub} style={{ width: `${100 / 7}%`, textAlign: 'center' }}>{w}</T>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, marginTop: 6 }}>
          {cells.map((d, i) => {
            if (d < 1 || d > lastDay) return <View key={i} style={{ width: `${100 / 7}%`, height: 62 }} />;
            const dayRecords = byDay.get(d);
            const r = dayRecords?.[0];
            const dow = i % 7;
            const active = sel === d;
            const dateLabel = `${ym.m}월 ${d}일 ${dayRecords?.length ?? 0}개 기록`;
            const selectionStyle = { height: 58, borderRadius: 12, borderWidth: active ? 2.5 : 0, borderColor: colors.ink };
            return (
              <View key={i} style={{ width: `${100 / 7}%`, padding: 2 }}>
                {!r ? (
                  <Pressable onPress={() => selectDay(d)} accessibilityRole="button"
                    accessibilityState={{ selected: active }} accessibilityLabel={dateLabel}
                    style={[selectionStyle, { alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.white : undefined }]}>
                    <T size={14} color={dow === 0 ? '#B8412A' : dow === 6 ? '#2F6FAE' : '#3A3A3A'}>{d}</T>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => selectDay(d)} accessibilityRole="button" accessibilityState={{ selected: active }}
                    accessibilityLabel={dateLabel} style={selectionStyle}>
                    {r.category === 'bath' ? (
                      <Tile color={CAT_INFO.bath.tile} cell={10} radius={10} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><MoodFace mood={r.mood} size={30} /></Tile>
                    ) : (
                      <View style={{ flex: 1, borderRadius: 10, overflow: 'hidden', backgroundColor: CAT_INFO[r.category].tile, alignItems: 'center', justifyContent: 'center' }}>
                        <MoodFace mood={r.mood} size={30} />
                      </View>
                    )}
                    <T w="b" size={10} color="rgba(17,17,17,0.65)" style={{ position: 'absolute', left: 5, top: 2, lineHeight: 13 }}>{d}</T>
                    <View style={{ position: 'absolute', right: 5, bottom: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: CAT_INFO[r.category].dot, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)' }} />
                    {r.category === 'bath' ? (
                      <>
                        <View style={{ position: 'absolute', left: -5, top: 24, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.bg }} />
                        <View style={{ position: 'absolute', right: -5, top: 24, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.bg }} />
                      </>
                    ) : null}
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>

        {previewDay !== null ? (
          <View style={{ marginHorizontal: 16, marginTop: 12, gap: 8 }}>
            <T w="b" size={13}>{ym.m}월 {previewDay}일{!loading && !error ? ` · ${selected.length}개 기록` : ''}</T>
            {selectedDate ? (
              <PillButton label="이 날짜에 기록하기" kind="outline" onPress={startRecord} />
            ) : null}
            {selected.map((record) => (
              <Card key={record.id} onPress={() => go({ pathname: '/record-detail', params: { id: record.id } })}>
                <T size={11} color={colors.sub}>{CAT_INFO[record.category].name} · {moods[record.mood]?.label}</T>
                <T w="b" size={15}>{record.title} →</T>
                <T size={12} color={colors.sub} lines={1}>{record.memo || [...record.keywords, ...record.items].join(', ') || '메모 없음'}</T>
              </Card>
            ))}
          </View>
        ) : !loading && !error ? (
          <View style={{ marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 20, backgroundColor: colors.white, gap: 6 }}>
            <T size={13} color={colors.sub}>{filter && rows.length ? '이 유형의 기록이 없어요' : '날짜를 선택해 목욕 기록을 남겨보세요.'}</T>
            {filter && rows.length ? <PillButton label="전체 기록 보기" kind="outline" onPress={() => setFilter(null)} /> : null}
          </View>
        ) : null}
      </Screen>
      <BottomNav active="calendar" />
      <Modal visible={showDateNotice} transparent animationType="fade" onRequestClose={() => setShowDateNotice(false)}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'rgba(17,17,17,0.42)' }}>
          <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 340, borderRadius: 26, padding: 18, backgroundColor: colors.white, gap: 16 }}>
            <Tile color="#BFE9DD" cell={18} radius={18} style={{ minHeight: 128, alignItems: 'center', justifyContent: 'center' }}>
              <BathCharacter color="mint" size={108} towel />
            </Tile>
            <View style={{ position: 'absolute', top: 24, right: 24 }}>
              <RoundButton icon="x" label="안내 닫기" onPress={() => setShowDateNotice(false)} />
            </View>
            <View accessibilityRole="alert" style={{ alignItems: 'center', gap: 4 }}>
              <T w="x" size={18} style={{ textAlign: 'center' }}>아직은 기록할 수 없어요</T>
              <T color={colors.sub} style={{ textAlign: 'center' }}>목욕하고 만나요!</T>
            </View>
            <PillButton label="확인" onPress={() => setShowDateNotice(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
