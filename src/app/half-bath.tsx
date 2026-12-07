import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { MoodPicker, Segmented } from '@/components/MoodPicker';
import { Chip, Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { colors } from '@/theme';
import { saveRecord } from '@/lib/records';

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
  const [pub, setPub] = useState(false);
  const [memo, setMemo] = useState('');
  const names = cat === '반신욕' ? ['라벤더 입욕제', '유자 입욕제', '마사지바', '바디오일', '간이 욕조'] : ['바디 스크럽', '바디오일', '헤어팩', '샤워 필터'];
  const toggle = (n: string) => setItems((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]));
  const [saving, setSaving] = useState(false);
  const now = new Date();
  const sub = `${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} (${'일월화수목금토'[now.getDay()]}) ${now.getHours() < 12 ? '오전' : '밤'} ${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  const onSave = async () => {
    if (saving) return;
    setSaving(true);
    const half = cat === '반신욕';
    // 루틴 리포트는 만들지 않기로 했으니 제목은 간단히
    const title = half ? `반신욕 ${min}분 · ${temp}℃` : (items[0] ? `${items[0]} 데이` : '집 목욕');
    try {
      await saveRecord({
        category: half ? 'half' : 'home', mood, title, bath_name: null, memo: memo.trim() || null,
        keywords: [], items: items.filter((n) => names.includes(n)), water_temp: half ? temp : null, minutes: half ? min : null, is_public: pub,
      });
      go('/calendar');
    } catch (e) {
      Alert.alert('저장하지 못했어요', (e as Error).message);
    } finally {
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
        <Row gap={8} style={{ paddingHorizontal: 24, marginTop: 12 }}>
          <Stepper label="물 온도" value={temp} unit="℃" onMinus={() => setTemp((t) => Math.max(36, t - 1))} onPlus={() => setTemp((t) => Math.min(42, t + 1))} />
          <Stepper label="시간" value={min} unit="분" onMinus={() => setMin((t) => Math.max(5, t - 5))} onPlus={() => setMin((t) => Math.min(40, t + 5))} />
        </Row>
      ) : null}

      <View style={{ paddingHorizontal: 24, marginTop: 12 }}>
        <T w="b" size={13}>오늘 쓴 템</T>
        <Row gap={6} wrap style={{ marginTop: 8 }}>
          {names.map((n) => <Chip key={n} label={n} size="s" on={items.includes(n)} onPress={() => toggle(n)} />)}
          <Pressable style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#CFCBC3', justifyContent: 'center' }}>
            <T size={12} color={colors.sub}>+ 템 추가</T>
          </Pressable>
        </Row>
      </View>

      <Row gap={8} style={{ paddingHorizontal: 24, marginTop: 12, alignItems: 'stretch' }}>
        <Pressable accessibilityLabel="표지 사진 추가" style={{ width: 72, height: 72, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#CFCBC3', backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="plus" size={20} color={colors.sub} />
          <T size={11} color={colors.sub}>표지 사진</T>
        </Pressable>
        <TextInput accessibilityLabel="메모" multiline value={memo} onChangeText={setMemo} placeholder="한 줄 메모"
          style={{ flex: 1, height: 72, borderRadius: 16, backgroundColor: colors.white, padding: 12, fontSize: 14, textAlignVertical: 'top', color: colors.ink, fontFamily: 'NotoSansKR_400Regular' }} />
      </Row>

      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 20, alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => setPub((p) => !p)} style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.chip, justifyContent: 'center' }}>
          <T size={12} color={colors.body}>{pub ? '공개 기록 · 눌러서 나만 보기' : '나만 보기 · 눌러서 공개'}</T>
        </Pressable>
        <PillButton label={saving ? '저장하는 중…' : '아카이브에 저장'} onPress={onSave} style={{ alignSelf: 'stretch' }} />
      </View>
    </Page>
  );
}
