import { useRef, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { MoodPicker, Segmented } from '@/components/MoodPicker';
import { Chip, Page, PillButton, Row, T, TopBar } from '@/components/ui';
import { colors } from '@/theme';
import { recordsAreLocal, saveRecord } from '@/lib/records';

function Stepper({ label, value, unit, onMinus, onPlus }: { label: string; value: number; unit: string; onMinus: () => void; onPlus: () => void }) {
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
        <T w="x" size={20}>{value}{unit}</T>
        {btn('plus', onPlus, `${label} 늘리기`)}
      </Row>
    </View>
  );
}

// 09 반신욕 · 집 목욕 기록
export default function HalfBath() {
  const params = useLocalSearchParams<{ cat?: string }>();
  const [cat, setCat] = useState<'반신욕' | '집 목욕'>(params.cat === 'home' ? '집 목욕' : '반신욕');
  const [mood, setMood] = useState(3);
  const [temp, setTemp] = useState(40);
  const [min, setMin] = useState(20);
  const [items, setItems] = useState<string[]>([]);
  const [memo, setMemo] = useState('');
  const names = cat === '반신욕' ? ['라벤더 입욕제', '유자 입욕제', '마사지바', '바디오일', '간이 욕조'] : ['바디 스크럽', '바디오일', '헤어팩', '샤워 필터'];
  const toggle = (n: string) => setItems((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]));
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [includeWater, setIncludeWater] = useState(false);
  const now = new Date();
  const sub = `${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} (${'일월화수목금토'[now.getDay()]}) ${now.getHours() < 12 ? '오전' : '오후'} ${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  const onSave = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    const half = cat === '반신욕';
    // 루틴 리포트는 만들지 않기로 했으니 제목은 간단히
    const title = half ? (includeWater ? `반신욕 ${min}분 · ${temp}℃` : '반신욕') : (items[0] ? `${items[0]} 데이` : '집 목욕');
    try {
      const row = await saveRecord({
        category: half ? 'half' : 'home', mood, title, bath_name: null, memo: memo.trim() || null,
        keywords: [], items: items.filter((n) => names.includes(n)), water_temp: half && includeWater ? temp : null, minutes: half && includeWater ? min : null, is_public: false,
      });
      router.replace({ pathname: '/record-detail', params: { id: row.id, saved: '1' } });
    } catch {
      Alert.alert('저장하지 못했어요', '입력한 내용은 그대로 있어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  return (
    <Page>
      <TopBar icon="x" title="오늘의 목욕 기록" sub={sub} />
      <View style={{ paddingHorizontal: 24, marginTop: 14 }}>
        <Segmented options={['반신욕', '집 목욕'] as const} value={cat} onChange={setCat} />
      </View>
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
          <Stepper label="물 온도" value={temp} unit="℃" onMinus={() => setTemp((t) => Math.max(36, t - 1))} onPlus={() => setTemp((t) => Math.min(42, t + 1))} />
          <Stepper label="시간" value={min} unit="분" onMinus={() => setMin((t) => Math.max(5, t - 5))} onPlus={() => setMin((t) => Math.min(40, t + 5))} />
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
        <PillButton disabled={saving} label={saving ? '저장하는 중…' : '아카이브에 저장'} onPress={onSave} style={{ alignSelf: 'stretch' }} />
      </View>
    </Page>
  );
}
