import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { MoodPicker, Segmented } from '@/components/MoodPicker';
import { Chip, Page, PillButton, Row, T, TopBar } from '@/components/ui';
import { colors } from '@/theme';
import { parseRecordDate, recordDateError, saveRecord, todayLabel, updateRecord, type RecordRow } from '@/lib/records';

type HomeCategory = '반신욕' | '집 목욕';

function homeRecordTitle(half: boolean, items: string[], temp: number | null, minutes: number | null) {
  if (!half) return items[0] ? `${items[0]} 데이` : '집 목욕';
  const details = [minutes === null ? '' : `${minutes}분`, temp === null ? '' : `${temp}℃`].filter(Boolean).join(' · ');
  return details ? `반신욕 ${details}` : '반신욕';
}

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
        <T w="x" size={20}>{value === null ? '—' : `${value}${unit}`}</T>
        {btn('plus', onPlus, `${label} 늘리기`)}
      </Row>
    </View>
  );
}

export function HomeRecordForm({ initialCategory = '반신욕', date, edit }: {
  initialCategory?: HomeCategory;
  date?: string;
  edit?: { record: RecordRow; onFinish: (updated: boolean) => void };
}) {
  const record = edit?.record;
  const selectedDate = parseRecordDate(date);
  const dateError = edit ? undefined : recordDateError(date);
  const [cat, setCat] = useState<HomeCategory>(record ? (record.category === 'home' ? '집 목욕' : '반신욕') : initialCategory);
  const hasWater = !!record && (record.water_temp !== null || record.minutes !== null);
  const [mood, setMood] = useState(record?.mood ?? 3);
  const [temp, setTemp] = useState(hasWater ? record.water_temp : 40);
  const [min, setMin] = useState(hasWater ? record.minutes : 20);
  const [items, setItems] = useState(record?.items ?? []);
  const [memo, setMemo] = useState(record?.memo ?? '');
  const names = cat === '반신욕' ? ['라벤더 입욕제', '유자 입욕제', '마사지바', '바디오일', '간이 욕조'] : ['바디 스크럽', '바디오일', '헤어팩', '샤워 필터'];
  const itemChoices = [...new Set([...names, ...(record?.items ?? [])])];
  const toggle = (n: string) => setItems((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const savingRef = useRef(false);
  const [includeWater, setIncludeWater] = useState(hasWater);
  const now = new Date();
  const sub = `${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} (${'일월화수목금토'[now.getDay()]}) ${now.getHours() < 12 ? '오전' : '오후'} ${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  const onSave = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(undefined);
    const half = cat === '반신욕';
    const selectedItems = items.filter((item) => itemChoices.includes(item));
    const waterTemp = half && includeWater ? temp : null;
    const minutes = half && includeWater ? min : null;
    const title = homeRecordTitle(half, selectedItems, waterTemp, minutes);
    try {
      const changes = { mood, memo: memo.trim() || null, items: selectedItems };
      if (edit) {
        const previous = edit.record;
        const previousTitle = homeRecordTitle(half, previous.items, previous.water_temp, previous.minutes);
        await updateRecord(previous, {
          ...changes,
          ...(half ? { water_temp: waterTemp, minutes } : {}),
          ...(previous.title === previousTitle ? { title } : {}),
        });
        edit.onFinish(true);
      } else {
        const row = await saveRecord({
          ...changes, category: half ? 'half' : 'home', title, bath_name: null,
          keywords: [], water_temp: waterTemp, minutes, is_public: false, recorded_on: date,
        });
        router.replace({ pathname: '/record-detail', params: { id: row.id, saved: '1' } });
      }
    } catch {
      setSaveError(recordDateError(date) ?? '저장하지 못했어요. 입력한 내용은 그대로 있어요.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  return (
    <Page>
      <TopBar icon="x" title={record ? `${cat} 기록 수정` : selectedDate ? '목욕 기록' : '오늘의 목욕 기록'}
        sub={record?.recorded_on ?? (selectedDate ? todayLabel(selectedDate) : sub)}
        onBack={edit ? () => { if (!savingRef.current) edit.onFinish(false); } : undefined} />
      {!edit ? (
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
          <Chip label="온도와 시간 남기기" on={includeWater} onPress={() => setIncludeWater((on) => !on)} />
        </Row>
      ) : null}
      {cat === '반신욕' && includeWater ? (
        <Row gap={8} style={{ paddingHorizontal: 24, marginTop: 12 }}>
          <Stepper label="물 온도" value={temp} unit="℃" onMinus={() => setTemp((t) => Math.max(36, (t ?? 40) - 1))} onPlus={() => setTemp((t) => Math.min(42, (t ?? 40) + 1))} />
          <Stepper label="시간" value={min} unit="분" onMinus={() => setMin((t) => Math.max(5, (t ?? 20) - 5))} onPlus={() => setMin((t) => Math.min(40, (t ?? 20) + 5))} />
        </Row>
      ) : null}

      <View style={{ paddingHorizontal: 24, marginTop: 12 }}>
        <T w="b" size={13}>오늘 쓴 템</T>
        <Row gap={6} wrap style={{ marginTop: 8 }}>
          {itemChoices.map((n) => <Chip key={n} label={n} size="s" on={items.includes(n)} onPress={() => toggle(n)} />)}
        </Row>
      </View>

      <Row gap={8} style={{ paddingHorizontal: 24, marginTop: 12, alignItems: 'stretch' }}>
        <TextInput accessibilityLabel="메모" multiline value={memo} onChangeText={setMemo} placeholder="한 줄 메모"
          style={{ flex: 1, height: 72, borderRadius: 16, backgroundColor: colors.white, padding: 12, fontSize: 14, textAlignVertical: 'top', color: colors.ink, fontFamily: 'NotoSansKR_400Regular' }} />
      </Row>

      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 20, alignItems: 'center', gap: 10 }}>
        <T size={12} color={colors.sub}>내 아카이브에 저장해요.</T>
        {dateError || saveError ? <T color={colors.warnInk}>{dateError ?? saveError}</T> : null}
        <PillButton disabled={saving || !!dateError} label={saving ? '저장하는 중…' : edit ? '변경사항 저장' : '아카이브에 저장'} onPress={onSave} style={{ alignSelf: 'stretch' }} />
      </View>
    </Page>
  );
}
