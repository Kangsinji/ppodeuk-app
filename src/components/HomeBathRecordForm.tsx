import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { MoodPicker, Segmented } from '@/components/MoodPicker';
import { Chip, Page, PillButton, Row, T, TopBar } from '@/components/ui';
import { colors } from '@/theme';
import { recordsAreLocal, type RecordRow } from '@/lib/records';
import { useRecordForm } from '@/lib/useRecordForm';

function Stepper({ label, value, unit, onMinus, onPlus }: { label: string; value: number | null; unit: string; onMinus: () => void; onPlus: () => void }) {
  const btn = (icon: 'minus' | 'plus', fn: () => void, a: string) => (
    <Pressable onPress={fn} accessibilityLabel={a} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name={icon} size={16} color={colors.ink} />
    </Pressable>
  );
  return (
    <View style={{ flex: 1, padding: 12, borderRadius: 16, backgroundColor: colors.white }}>
      <T size={11} color={colors.sub}>{label}</T>
      <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
        {btn('minus', onMinus, `${label} 줄이기`)}
        <T w="x" size={20}>{value == null ? '—' : `${value}${unit}`}</T>
        {btn('plus', onPlus, `${label} 늘리기`)}
      </Row>
    </View>
  );
}

type HomeBath = '반신욕' | '집 목욕';

function bathTitle(category: HomeBath, items: string[], minutes: number | null, temp: number | null) {
  if (category === '집 목욕') return items[0] ? `${items[0]} 데이` : category;
  const details = [minutes === null ? null : `${minutes}분`, temp === null ? null : `${temp}℃`].filter(Boolean).join(' · ');
  return details ? `${category} ${details}` : category;
}

export function HomeBathRecordForm({ initialCategory, record, from }: { initialCategory: HomeBath; record?: RecordRow; from?: string }) {
  const { saving, error, submit } = useRecordForm(record ? { id: record.id, from } : undefined);
  const [cat, setCat] = useState(initialCategory);
  const [mood, setMood] = useState(record?.mood ?? 3);
  const [temp, setTemp] = useState<number | null>(record ? record.water_temp : 40);
  const [min, setMin] = useState<number | null>(record ? record.minutes : 20);
  const [items, setItems] = useState<string[]>(record?.items ?? []);
  const [memo, setMemo] = useState(record?.memo ?? '');
  const [includeWater, setIncludeWater] = useState(record?.water_temp != null || record?.minutes != null);
  const defaultItems = cat === '반신욕' ? ['라벤더 입욕제', '유자 입욕제', '마사지바', '바디오일', '간이 욕조'] : ['바디 스크럽', '바디오일', '헤어팩', '샤워 필터'];
  const names = Array.from(new Set([...defaultItems, ...(record?.items ?? [])]));
  const toggle = (n: string) => setItems((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]));
  const now = new Date();
  const sub = `${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} (${'일월화수목금토'[now.getDay()]}) ${now.getHours() < 12 ? '오전' : '오후'} ${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;

  const onSave = () => {
    const half = cat === '반신욕';
    // Preserve old detail values on home records that already have them.
    const waterTemp = half ? (includeWater ? temp : null) : (record?.water_temp ?? null);
    const minutes = half ? (includeWater ? min : null) : (record?.minutes ?? null);
    const selectedItems = items.filter((n) => names.includes(n));
    const previousTitle = record && bathTitle(cat, record.items, record.minutes, record.water_temp);
    const title = record && previousTitle !== record.title ? record.title : bathTitle(cat, selectedItems, minutes, waterTemp);
    return submit({
      category: half ? 'half' : 'home', mood, title, bath_name: record?.bath_name ?? null, memo: memo.trim() || null,
      keywords: record?.keywords ?? [], items: selectedItems, water_temp: waterTemp, minutes, is_public: record?.is_public ?? false,
    });
  };
  return (
    <Page>
      <TopBar icon="x" title={record ? `${cat} 기록 수정` : '오늘의 목욕 기록'} sub={record?.recorded_on ?? sub} />
      {!record ? (
        <View style={{ paddingHorizontal: 24, marginTop: 14 }}>
          <Segmented options={['반신욕', '집 목욕'] as const} value={cat} onChange={setCat} />
        </View>
      ) : null}
      <View style={{ paddingHorizontal: 24, marginTop: 16 }}>
        <T w="b" size={14}>기분은 어땠나요? <T w="b" size={11} color={colors.mintInk}>필수</T></T>
        <MoodPicker value={mood} onChange={setMood} />
      </View>

      <Row gap={8} style={{ paddingHorizontal: 24, marginTop: 16 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
        <T size={12} color={colors.sub}>여기부터는 선택</T>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
      </Row>

      {cat === '반신욕' ? (
        <Row style={{ paddingHorizontal: 24, marginTop: 8 }}>
          <Chip label="온도와 시간 남기기" on={includeWater} onPress={() => {
            if (!includeWater && temp === null && min === null) {
              setTemp(40);
              setMin(20);
            }
            setIncludeWater(!includeWater);
          }} />
        </Row>
      ) : null}
      {cat === '반신욕' && includeWater ? (
        <Row gap={8} style={{ paddingHorizontal: 24, marginTop: 12 }}>
          <Stepper label="물 온도" value={temp} unit="℃" onMinus={() => setTemp((t) => t === null ? 40 : Math.max(36, t - 1))} onPlus={() => setTemp((t) => t === null ? 40 : Math.min(42, t + 1))} />
          <Stepper label="시간" value={min} unit="분" onMinus={() => setMin((t) => t === null ? 20 : Math.max(5, t - 5))} onPlus={() => setMin((t) => t === null ? 20 : Math.min(40, t + 5))} />
        </Row>
      ) : null}

      <View style={{ paddingHorizontal: 24, marginTop: 12 }}>
        <T w="b" size={13}>오늘 쓴 템</T>
        <Row gap={6} wrap style={{ marginTop: 8 }}>
          {names.map((n) => <Chip key={n} label={n} size="s" on={items.includes(n)} onPress={() => toggle(n)} />)}
        </Row>
      </View>

      <Row gap={8} style={{ paddingHorizontal: 24, marginTop: 12, alignItems: 'stretch' }}>
        <TextInput accessibilityLabel="메모" multiline value={memo} onChangeText={setMemo} placeholder="한 줄 메모"
          style={{ flex: 1, height: 72, borderRadius: 16, backgroundColor: colors.white, padding: 12, fontSize: 14, textAlignVertical: 'top', color: colors.ink, fontFamily: 'NotoSansKR_400Regular' }} />
      </Row>

      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 20, alignItems: 'center', gap: 10 }}>
        <T size={12} color={colors.sub}>{recordsAreLocal ? '이 기기에 나만 볼 수 있게 저장해요.' : '내 아카이브에 나만 볼 수 있게 저장해요.'}</T>
        {error ? <View accessibilityRole="alert"><T size={13} color={colors.warnInk}>{error}</T></View> : null}
        <PillButton disabled={saving} label={saving ? '저장하는 중…' : record ? '변경사항 저장' : '아카이브에 저장'} onPress={() => void onSave()} style={{ alignSelf: 'stretch' }} />
      </View>
    </Page>
  );
}
