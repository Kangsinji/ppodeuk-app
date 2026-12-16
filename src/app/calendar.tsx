import { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { MoodFace } from '@/components/Blob';
import { ArchiveMoodFilters } from '@/components/records/ArchiveMoodFilters';
import BathCharacter from '@/components/graphics/BathCharacter';
import { PillButton, RoundButton, Row, Screen, T, Tile, go } from '@/components/ui';
import { fetchMonth, parseRecordDate, recordDateError, RecordRow, useRecordQuery } from '@/lib/records';
import { colors, moods } from '@/theme';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const SUNDAY = '#C24A3A';
const SATURDAY = '#2F6DA3';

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
  const [filter, setFilter] = useState<number | null>(null);
  const load = useCallback(() => fetchMonth(ym.y, ym.m), [ym.y, ym.m]);
  const { data, loading, error, retry } = useRecordQuery(load);
  const prefix = `${ym.y}-${String(ym.m).padStart(2, '0')}-`;
  const rows = data?.filter((row) => row.recorded_on.startsWith(prefix)) ?? [];
  const byDay = new Map<number, RecordRow[]>();
  for (const row of rows) {
    if (filter !== null && row.mood !== filter) continue;
    const day = Number(row.recorded_on.slice(8, 10));
    const records = byDay.get(day) ?? [];
    records.push(row);
    byDay.set(day, records);
  }
  const today = ym.y === now.getFullYear() && ym.m === now.getMonth() + 1 ? now.getDate() : null;
  const days = [...byDay.keys()];
  const previewDay = sel ?? (days.length ? Math.max(...days) : today);
  const selected = previewDay === null ? [] : byDay.get(previewDay) ?? [];
  const selectedDate = previewDay === null ? undefined : `${prefix}${String(previewDay).padStart(2, '0')}`;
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
  const weeks = Array.from(
    { length: Math.ceil((firstDow + lastDay) / WEEK.length) },
    (_, index) => 1 - firstDow + index * WEEK.length,
  );
  const shift = (n: number) => { selectDay(null); setYm(({ y, m }) => { const d = new Date(y, m - 1 + n, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; }); };

  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <Row style={styles.header}>
          <T w="x" size={22}>나의 아카이브</T>
          <Row gap={4} style={styles.toggle}>
            <Pressable accessibilityRole="button" onPress={() => go('/archive')} style={styles.tab}>
              <T size={12} color={colors.sub}>목록</T>
            </Pressable>
            <View style={[styles.tab, styles.currentTab]}><T w="b" size={12}>캘린더</T></View>
          </Row>
        </Row>

        <Row style={styles.month}>
          <RoundButton icon="chevron-left" label="이전 달" onPress={() => shift(-1)} />
          <T w="x" size={22}>{ym.y}년 {ym.m}월</T>
          <RoundButton icon="chevron-right" label="다음 달" onPress={() => shift(1)} />
        </Row>

        <View style={styles.summary}>
          {loading ? <ActivityIndicator size="small" color={colors.sub} /> : error ? (
            <>
              <T size={13}>기록을 불러오지 못했어요.</T>
              <PillButton label="다시 시도" kind="outline" onPress={retry} />
            </>
          ) : (
            <T w="b" size={15}>이번 달 <T w="b" size={15} color={colors.mintInk}>목욕 {rows.length}번</T> 했어요</T>
          )}
        </View>

        <ArchiveMoodFilters value={filter} onChange={setFilter} />

        <View style={styles.calendar}>
          <View style={[styles.week, styles.weekHeader]}>
            {WEEK.map((day, index) => (
              <T key={day} w="b" size={12} color={index === 0 ? SUNDAY : index === 6 ? SATURDAY : colors.sub}
                style={styles.weekDay}>{day}</T>
            ))}
          </View>
          {weeks.map((firstDay) => (
            <View key={firstDay} style={styles.week}>
              {WEEK.map((_, weekday) => {
                const day = firstDay + weekday;
                if (day < 1 || day > lastDay) return <View key={weekday} style={styles.column} />;
                const records = byDay.get(day);
                const latestMood = records?.find((record) => moods[record.mood])?.mood;
                const total = records?.length ?? 0;
                const active = previewDay === day;
                const isToday = day === today;
                const dayColor = isToday ? colors.white : weekday === 0 ? SUNDAY : weekday === 6 ? SATURDAY : colors.body;
                return (
                  <View key={weekday} style={styles.column}>
                    <Pressable onPress={() => selectDay(day)} accessibilityRole="button" accessibilityState={{ selected: active }}
                      accessibilityLabel={`${ym.m}월 ${day}일${isToday ? ', 오늘' : ''}, 기록 ${total}개${latestMood === undefined ? '' : ', 기분 ' + moods[latestMood].label}`}
                      style={[styles.day, active && styles.selectedDay]}>
                      <T size={12} w={active || isToday ? 'b' : 'r'} color={dayColor}
                        style={[styles.dayNumber, isToday && styles.today]}>{day}</T>
                      {latestMood !== undefined ? <MoodFace mood={latestMood} size={34} /> : null}
                      {total > 1 ? (
                        <View style={styles.dayBadge}><T w="b" color={colors.white} size={8} style={styles.badgeText}>
                          {total > 99 ? '99+' : total}
                        </T></View>
                      ) : null}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {previewDay !== null ? (
          <View style={styles.dayPreview}>
            <Row style={styles.dayHeading}>
              <T w="x" size={16}>{ym.m}월 {previewDay}일 {WEEK[new Date(ym.y, ym.m - 1, previewDay).getDay()]}요일</T>
              {!loading && !error ? <T size={13} color={colors.sub}>기록 {selected.length}개</T> : null}
            </Row>
            {selected.map((record) => <DailyRecord key={record.id} record={record} />)}
            {!loading && !error && selected.length === 0 ? (
              <View style={styles.empty}>
                <Image source={require('@/assets/record-ui/calendar-empty.png')} contentFit="contain" style={styles.emptyArt} />
                <T color={colors.sub}>{filter === null ? '아직 기록이 없어요.' : '이 기분으로 남긴 기록이 없어요.'}</T>
                {filter !== null && rows.length > 0 ? <PillButton label="전체 기록 보기" kind="ghost" onPress={() => setFilter(null)} /> : null}
              </View>
            ) : null}
            <PillButton label="이 날짜에 기록하기" onPress={startRecord} />
          </View>
        ) : !loading && !error ? (
          <View style={styles.dayPreview}>
            <T size={13} color={colors.sub}>{filter !== null && rows.length ? '이 기분으로 남긴 기록이 없어요.' : '날짜를 선택해 목욕 기록을 남겨보세요.'}</T>
            {filter !== null && rows.length ? <PillButton label="전체 기록 보기" kind="outline" onPress={() => setFilter(null)} /> : null}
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


function DailyRecord({ record }: { record: RecordRow }) {
  const details = [
    record.water_temp != null ? `${record.water_temp}℃` : undefined,
    record.minutes != null ? `${record.minutes}분` : undefined,
  ].filter(Boolean).join(' · ');
  const moodLabel = moods[record.mood]?.label;
  return (
    <Pressable accessibilityRole="button" onPress={() => go({ pathname: '/record-detail', params: { id: record.id } })}
      style={styles.record}>
      {moodLabel ? (
        <View style={styles.recordTile}>
          <MoodFace mood={record.mood} size={36} />
        </View>
      ) : null}
      <View style={styles.grow}>
        {moodLabel ? <T w="b" size={12} color={colors.sub}>{moodLabel}</T> : null}
        <T w="b" size={15} lines={1}>{record.title}</T>
        {details ? <T size={12} color={colors.sub} lines={1}>{details}</T> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  header: { justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12 },
  toggle: { padding: 4, borderRadius: 999, backgroundColor: colors.chip },
  tab: { height: 32, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center' },
  currentTab: { backgroundColor: colors.white },
  month: { justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 18 },
  summary: { marginHorizontal: 20, marginTop: 14, backgroundColor: colors.white, borderRadius: 24, padding: 14, gap: 10 },
  calendar: { marginHorizontal: 20, marginTop: 12, paddingHorizontal: 8, paddingVertical: 9, borderRadius: 24, backgroundColor: colors.white },
  week: { flexDirection: 'row' },
  weekHeader: { paddingBottom: 4 },
  weekDay: { flex: 1, minWidth: 0, textAlign: 'center' },
  column: { flex: 1, minWidth: 0, padding: 1 },
  day: { height: 60, alignItems: 'center', paddingTop: 2, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  selectedDay: { borderColor: colors.ink },
  dayNumber: { lineHeight: 17, minWidth: 20, textAlign: 'center' },
  today: { borderRadius: 999, backgroundColor: colors.ink, overflow: 'hidden', paddingHorizontal: 3 },
  dayBadge: { position: 'absolute', right: 0, bottom: 2, minWidth: 14, borderRadius: 999, paddingHorizontal: 2, backgroundColor: colors.ink },
  badgeText: { lineHeight: 13, textAlign: 'center' },
  dayPreview: { marginHorizontal: 20, marginTop: 16, gap: 10 },
  dayHeading: { justifyContent: 'space-between', paddingHorizontal: 4 },
  record: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, backgroundColor: colors.white, padding: 12 },
  recordTile: { backgroundColor: colors.bg, width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 4, padding: 10, borderRadius: 20, backgroundColor: colors.white },
  emptyArt: { width: 64, height: 52 },
});
