import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { MoodFace } from '@/components/Blob';
import { Row, Screen, T, Tile, go } from '@/components/ui';
import { CAT_INFO, Cat } from '@/data/records';
import { fetchMonth, RecordRow, useRecords } from '@/lib/records';
import { colors, moods } from '@/theme';

const FILTERS: { name: string; key: Cat | null }[] = [
  { name: '전체', key: null }, { name: '목욕탕', key: 'bath' }, { name: '반신욕', key: 'half' }, { name: '집 목욕', key: 'home' },
];
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

function PhotoCover({ cat }: { cat: Cat }) {
  const [a, b] = CAT_INFO[cat].photo;
  return (
    <Svg style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      <Defs><LinearGradient id={`p${cat}`} x1="0" y1="0" x2="0.4" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient></Defs>
      <Rect width="100%" height="100%" fill={`url(#p${cat})`} />
    </Svg>
  );
}

// 10 아카이브 캘린더
export default function Calendar() {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 });
  const [sel, setSel] = useState<number | null>(null);
  const [filter, setFilter] = useState<Cat | null>(null);
  const [photo, setPhoto] = useState(false);
  const { rows, loading, error } = useRecords(() => fetchMonth(ym.y, ym.m), [ym.y, ym.m]);

  // 하루에 여러 번 기록했으면 가장 최근 기록을 칸에 보여줘요 (rows는 최신순)
  const byDay = new Map<number, RecordRow>();
  rows.forEach((r) => { const d = Number(r.recorded_on.slice(8, 10)); if (!byDay.has(d)) byDay.set(d, r); });
  const days = [...byDay.keys()];
  const selDay = sel != null && byDay.has(sel) ? sel : days.length ? Math.max(...days) : null;
  const s = selDay != null ? byDay.get(selDay)! : null;

  const firstDow = new Date(ym.y, ym.m - 1, 1).getDay();
  const lastDay = new Date(ym.y, ym.m, 0).getDate();
  const cells = Array.from({ length: Math.ceil((firstDow + lastDay) / 7) * 7 }, (_, i) => i - firstDow + 1);
  const count = (c: Cat) => rows.filter((r) => r.category === c).length;
  const shift = (n: number) => { setSel(null); setYm(({ y, m }) => { const d = new Date(y, m - 1 + n, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; }); };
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
          <Pressable onPress={() => shift(-1)} hitSlop={10} accessibilityLabel="이전 달"><T size={13} color={colors.sub}>{lab(-1)}</T></Pressable>
          <T w="x" size={22}>{lab(0)}</T>
          <Pressable onPress={() => shift(1)} hitSlop={10} accessibilityLabel="다음 달"><T size={13} color={colors.sub}>{lab(1)}</T></Pressable>
        </Row>
        <Row gap={6} style={{ paddingHorizontal: 20, marginTop: 6 }}>
          <T size={13} color={colors.body}>이번 달 <T w="b" size={13}>목욕 {rows.length}번</T> · 목욕탕 {count('bath')} · 반신욕 {count('half')} · 집 목욕 {count('home')}</T>
          {loading ? <ActivityIndicator size="small" color={colors.sub} /> : null}
        </Row>
        {error ? <T size={12} color="#B8412A" style={{ paddingHorizontal: 20, marginTop: 4 }}>불러오지 못했어요: {error}</T> : null}

        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 10 }}>
          <Row gap={4}>
            {FILTERS.map((f) => {
              const on = filter === f.key;
              return (
                <Pressable key={f.name} onPress={() => setFilter(f.key)} style={{ height: 32, paddingHorizontal: 9, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: on ? colors.ink : colors.chip }}>
                  {f.key ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: CAT_INFO[f.key].dot }} /> : null}
                  <T w={on ? 'b' : 'r'} size={12} color={on ? colors.white : colors.body}>{f.name}</T>
                </Pressable>
              );
            })}
          </Row>
          <Row style={{ padding: 3, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: '#E7E4DE' }}>
            {['기분', '사진'].map((n) => {
              const on = (n === '사진') === photo;
              return (
                <Pressable key={n} onPress={() => setPhoto(n === '사진')} style={{ height: 28, paddingHorizontal: 8, borderRadius: 999, justifyContent: 'center', backgroundColor: on ? colors.ink : 'transparent' }}>
                  <T w={on ? 'b' : 'r'} size={11} color={on ? colors.white : colors.sub}>{n}</T>
                </Pressable>
              );
            })}
          </Row>
        </Row>

        <View style={{ flexDirection: 'row', paddingHorizontal: 16, marginTop: 14 }}>
          {WEEK.map((w, i) => (
            <T key={w} w="b" size={12} color={i === 0 ? '#B8412A' : i === 6 ? '#2F6FAE' : colors.sub} style={{ width: `${100 / 7}%`, textAlign: 'center' }}>{w}</T>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, marginTop: 6 }}>
          {cells.map((d, i) => {
            const r = byDay.get(d);
            const show = r && (!filter || filter === r.category);
            const dow = i % 7;
            return (
              <View key={i} style={{ width: `${100 / 7}%`, padding: 2 }}>
                {!show ? (
                  <View style={{ height: 58, alignItems: 'center', justifyContent: 'center' }}>
                    <T size={14} color={dow === 0 ? '#B8412A' : dow === 6 ? '#2F6FAE' : '#3A3A3A'}>{d >= 1 && d <= lastDay ? d : ''}</T>
                  </View>
                ) : (
                  <Pressable onPress={() => setSel(d)} accessibilityLabel={`${ym.m}월 ${d}일 ${CAT_INFO[r!.category].name}`}
                    style={{ height: 58, borderRadius: 12, borderWidth: selDay === d ? 2.5 : 0, borderColor: colors.ink }}>
                    {r!.category === 'bath' && !photo ? (
                      <Tile color={CAT_INFO.bath.tile} cell={10} radius={10} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><MoodFace mood={r!.mood} size={30} /></Tile>
                    ) : (
                      <View style={{ flex: 1, borderRadius: 10, overflow: 'hidden', backgroundColor: CAT_INFO[r!.category].tile, alignItems: 'center', justifyContent: 'center' }}>
                        {photo ? <PhotoCover cat={r!.category} /> : <MoodFace mood={r!.mood} size={30} />}
                      </View>
                    )}
                    <T w="b" size={10} color={photo ? colors.white : 'rgba(17,17,17,0.65)'} style={{ position: 'absolute', left: 5, top: 2, lineHeight: 13 }}>{d}</T>
                    <View style={{ position: 'absolute', right: 5, bottom: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: CAT_INFO[r!.category].dot, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)' }} />
                    {r!.category === 'bath' ? (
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

        {s ? (
        <Row gap={12} style={{ marginHorizontal: 16, marginTop: 12, padding: 12, paddingHorizontal: 14, borderRadius: 20, backgroundColor: colors.white }}>
          {s.category === 'bath' ? <Tile color={CAT_INFO.bath.tile} cell={10} radius={12} style={{ width: 52, height: 60 }} /> : <View style={{ width: 52, height: 60, borderRadius: 12, backgroundColor: CAT_INFO[s.category].tile }} />}
          <View style={{ flex: 1 }}>
            <Row gap={6}>
              <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: CAT_INFO[s.category].tag }}><T w="b" size={11}>{CAT_INFO[s.category].name}</T></View>
              <T size={11} color={colors.sub}>{ym.m}월 {selDay}일 · {moods[s.mood].label}</T>
            </Row>
            <T w="b" size={15} style={{ marginTop: 4 }}>{s.title}</T>
            <T size={12} color={colors.sub} lines={1}>{s.memo || [...s.keywords, ...s.items].join(', ') || '메모 없음'}</T>
          </View>
        </Row>
        ) : !loading ? (
          <Pressable onPress={() => go('/record-start')} style={{ marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center' }}>
            <T size={13} color={colors.sub}>아직 이 달의 기록이 없어요</T>
            <T w="b" size={14} style={{ marginTop: 4 }}>오늘 목욕 기록하기 →</T>
          </Pressable>
        ) : null}
      </Screen>
      <BottomNav active="calendar" />
    </View>
  );
}
