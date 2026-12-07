import { useMemo, useState } from 'react';
import { FlatList, Linking, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { RoundButton, Row, T, Tile, go } from '@/components/ui';
import { COUNT, CUR_HAY, DATA, HAY, YEAR, mapUrl, walk, won } from '@/data/baths';
import { colors, fonts } from '@/theme';

const REGIONS = ['전국', '서울', '경기', '부산', '경남', '인천', '대구', '경북', '전남광주', '전북', '강원', '충남', '충북', '울산', '대전', '제주', '세종'];
const TYPE_CHIPS = [{ name: '동네 목욕탕', t: 0 }, { name: '사우나', t: 1 }, { name: '찜질방', t: 2 }, { name: '한증막', t: 4 }, { name: '호텔 사우나', t: 5 }, { name: '헬스장 사우나', t: 3 }];
const TINT = ['#BFE9DD', '#BFE0F5', '#D7F0C8', '#FFF0B8', '#FCD9EA', '#E7DDF7', '#FFE6D6', '#E3F2DC'];
const SUGGEST = ['온천', '해수탕', '을지로3가역', '서면역', '불가마', '전주'];

type Sel = { kind: 'pub' | 'cur'; i: number } | null;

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
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('전국');
  const [type, setType] = useState<number | null>(null);
  const [old, setOld] = useState(false);
  const [sweat, setSweat] = useState(false);
  const [near, setNear] = useState(false);
  const [byName, setByName] = useState(false);
  const [sel, setSel] = useState<Sel>(null);

  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const browsing = !words.length && region === '전국' && type === null && !old && !sweat && !near;

  const results = useMemo(() => {
    let idx: number[] = [];
    DATA.baths.forEach((b, i) => {
      if (region !== '전국' && b[1] !== region) return;
      if (type !== null && b[3] !== type) return;
      if (old && YEAR - b[4] < 30) return;
      if (sweat && !b[7]) return;
      if (near && !(b[8] && b[8][2] <= 540)) return;
      if (words.length && !words.every((w) => HAY[i].includes(w))) return;
      idx.push(i);
    });
    idx.sort(byName ? (a, c) => DATA.baths[a][0].localeCompare(DATA.baths[c][0], 'ko') : (a, c) => DATA.baths[a][4] - DATA.baths[c][4]);
    if (words.length) {
      const w0 = words[0];
      idx = idx.filter((i) => DATA.baths[i][0].toLowerCase().includes(w0)).concat(idx.filter((i) => !DATA.baths[i][0].toLowerCase().includes(w0)));
    }
    return idx;
  }, [q, region, type, old, sweat, near, byName]);

  const curHits = useMemo(() => {
    if (!words.length && region === '전국') return [];
    return DATA.curated.map((c, i) => ({ c, i })).filter(({ c, i }) =>
      (region === '전국' || c.area.startsWith(region.replace('전남광주', '광주'))) && (!words.length || words.every((w) => CUR_HAY[i].includes(w))));
  }, [q, region]);

  const oldCount = useMemo(() => DATA.baths.filter((b) => YEAR - b[4] >= 30).length, []);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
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
            <T size={12} color="#C9C9C9">지금 영업 중인 전국 목욕탕</T>
            <Row gap={6} style={{ alignItems: 'flex-end' }}><T w="x" size={30} color={colors.white} style={{ lineHeight: 38 }}>{DATA.baths.length.toLocaleString('ko-KR')}</T><T w="b" size={14} color={colors.white} style={{ marginBottom: 6 }}>곳</T></Row>
            <T size={12} color="#E5E5E5">그중 30년 넘게 문을 연 노포 {oldCount.toLocaleString('ko-KR')}곳</T>
          </View>

          <T w="b" size={14} style={{ paddingHorizontal: 16, marginTop: 20 }}>에디터가 직접 조사한 곳</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 8 }}>
            {DATA.curated.map((c, i) => (
              <Pressable key={c.id} onPress={() => setSel({ kind: 'cur', i })} style={{ width: 168, borderRadius: 20, backgroundColor: colors.white, overflow: 'hidden' }}>
                <Tile color={TINT[i % TINT.length]} cell={12} style={{ height: 72 }}>
                  <View style={{ position: 'absolute', left: 10, top: 10, height: 22, paddingHorizontal: 8, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}>
                    <T w="b" size={11} color={colors.white}>{c.type.replace(/\s*\(.*\)/, '')}</T>
                  </View>
                </Tile>
                <View style={{ padding: 12, paddingTop: 10 }}>
                  <T w="b" size={14} lines={1}>{c.name}</T>
                  <T size={11} color={colors.sub}>{c.area}</T>
                  <T w="b" size={12} color={colors.mintInk} style={{ marginTop: 6 }}>{won(c.min)}</T>
                </View>
              </Pressable>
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
                  <T size={12} color={colors.body}>영업 중 {(COUNT[r] || 0).toLocaleString('ko-KR')}곳</T>
                </Tile>
              </Pressable>
            ))}
          </View>
          <T size={11} color={colors.sub} style={{ paddingHorizontal: 16, marginTop: 16, lineHeight: 17 }}>
            영업 중 목록은 {DATA.source} 기준이에요. 냉탕·세신·요금처럼 공공데이터에 없는 정보는 사장님과 진심러 제보로 채워갈 거예요.
          </T>
        </ScrollView>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(i) => String(i)}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={15}
          contentContainerStyle={{ padding: 16, paddingTop: 14, paddingBottom: 40, gap: 8 }}
          ListHeaderComponent={
            <View style={{ gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T w="b" size={14}>{region} {results.length.toLocaleString('ko-KR')}곳</T>
                <Pressable onPress={() => setByName(!byName)}><T size={12} color="#3A3A3A" style={{ textDecorationLine: 'underline' }}>{byName ? '이름순' : '오래된 순'}</T></Pressable>
              </Row>
              {curHits.map(({ c, i }) => (
                <Pressable key={c.id} onPress={() => setSel({ kind: 'cur', i })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 20, backgroundColor: colors.ink }}>
                  <View style={{ flex: 1 }}>
                    <T w="b" size={11} color="#7EE2C4">에디터 조사</T>
                    <T w="b" size={15} color={colors.white}>{c.name}</T>
                    <T size={12} color="#D0D0D0">{c.area} · {won(c.min)}</T>
                  </View>
                  <Feather name="chevron-right" size={18} color={colors.white} />
                </Pressable>
              ))}
            </View>
          }
          ListEmptyComponent={curHits.length ? undefined : (
            <View style={{ padding: 28, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center' }}>
              <T w="b" size={15}>찾는 목욕탕이 없어요</T>
              <T size={12} color={colors.sub} style={{ textAlign: 'center', marginTop: 4 }}>{'검색어나 지역을 바꿔 보세요.\n새로 생긴 곳이라면 제보할 수 있어요.'}</T>
            </View>
          )}
          renderItem={({ item: i }) => {
            const b = DATA.baths[i];
            return (
              <Pressable onPress={() => setSel({ kind: 'pub', i })} style={{ flexDirection: 'row', gap: 12, padding: 12, borderRadius: 20, backgroundColor: colors.white }}>
                <Tile color={TINT[b[3] % TINT.length]} cell={10} radius={14} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
                  <T w="b" size={10} color="#1F2A27" style={{ textAlign: 'center', lineHeight: 12 }}>{`${b[4]}\n개업`}</T>
                </Tile>
                <View style={{ flex: 1 }}>
                  <T w="b" size={15} lines={1}>{b[0]}</T>
                  <T size={12} color={colors.sub}>{b[1]} {b[2]} · {DATA.types[b[3]]}</T>
                  <T size={11} color={colors.sub} lines={1} style={{ marginTop: 2 }}>{b[8] ? `${walk(b[8])} · ${b[8][1]}` : b[5]}</T>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      <Modal visible={!!sel} transparent animationType="slide" onRequestClose={() => setSel(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(17,17,17,0.45)', justifyContent: 'flex-end' }}>
          <Pressable style={{ flex: 1 }} onPress={() => setSel(null)} accessibilityLabel="닫기" />
          <SafeAreaView edges={['bottom']} style={{ maxHeight: '85%', backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 12 }}>
              {sel ? <SheetBody sel={sel} onClose={() => setSel(null)} /> : null}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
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

function SheetBody({ sel, onClose }: { sel: NonNullable<Sel>; onClose: () => void }) {
  const actions = (url: string) => (
    <Row gap={8} style={{ marginTop: 14 }}>
      <Pressable onPress={() => Linking.openURL(url)} style={{ flex: 1, height: 52, borderRadius: 999, borderWidth: 1.5, borderColor: colors.ink, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
        <T w="b" size={14}>지도에서 보기</T>
      </Pressable>
      <Pressable onPress={() => { onClose(); go('/record-start'); }} style={{ flex: 1, height: 52, borderRadius: 999, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
        <T w="b" size={14} color={colors.white}>다녀왔어요</T>
      </Pressable>
    </Row>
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
      <RoundButton icon="x" label="닫기" onPress={onClose} />
    </Row>
  );

  if (sel.kind === 'pub') {
    const b = DATA.baths[sel.i];
    return (
      <View>
        {head('영업 중', false, DATA.types[b[3]], b[0], `${b[1]} ${b[2]}`)}
        <InfoRows rows={[
          ['주소', b[5] || '주소 정보 없음'],
          ['가까운 역', b[8] ? `${walk(b[8])} · ${b[8][1]}` : '1km 안에 지하철역 없음'],
          ['전화', b[6] || '번호 정보 없음'],
          ['문 연 해', `${b[4]}년 · ${YEAR - b[4]}년째`],
          ['발한실', b[7] ? '있음' : '없음 (신고 기준)'],
        ]} />
        <View style={{ marginTop: 12, padding: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.warnBg }}>
          <T w="b" size={13} color={colors.warnInk}>아직 확인 전이에요</T>
          <T size={12} color={colors.warnInk} style={{ marginTop: 4 }}>냉탕 · 세신 · 수건 · 새벽 영업 · 휴무 · 요금은 공공데이터에 없어서, 사장님과 다녀간 진심러의 제보로 채워요.</T>
          <View style={{ alignSelf: 'flex-start', marginTop: 10, height: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}>
            <T w="b" size={12} color={colors.white}>이 목욕탕 정보 제보하기</T>
          </View>
        </View>
        {actions(mapUrl(`${b[0]} ${b[2] || b[1]}`))}
        <T size={11} color={colors.sub} style={{ marginTop: 12 }}>출처: {DATA.source}</T>
      </View>
    );
  }
  const c = DATA.curated[sel.i];
  const rows: [string, string][] = [['최저가', c.min ? `${c.min.toLocaleString('ko-KR')}원 (대인 1인)` : '요금 확인 중']];
  if (c.price) rows.push(['요금', c.price]);
  rows.push(['영업시간', c.hours || '확인 중'], ['휴무', c.off || '확인 중'], ['주소', c.addr]);
  return (
    <View>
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
      {actions(mapUrl(c.name))}
      <T size={11} color={colors.sub} style={{ marginTop: 12 }}>조사일 {c.date} · 신뢰도 {c.trust} · 방문 전 전화로 확인을 권해요</T>
    </View>
  );
}
