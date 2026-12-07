import { useRef, useState } from 'react';
import { Alert, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MoodPicker } from '@/components/MoodPicker';
import { Chip, Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { colors } from '@/theme';
import { recordsAreLocal, saveRecord, todayLabel } from '@/lib/records';

const KW = ['냉탕 진심', '레트로 감성', '세신 맛집', '혼목 편한', '조용한', '물이 깨끗한', '재방문 각'];

// 08 목욕탕 기록
export default function Record() {
  const { bath, bathId } = useLocalSearchParams<{ bath?: string; bathId?: string }>();
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [mood, setMood] = useState(4);
  const [kw, setKw] = useState<string[]>([]);
  const [memo, setMemo] = useState('');
  const toggle = (n: string) => setKw((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]));
  if (!bath?.trim()) {
    return (
      <Page>
        <TopBar title="목욕탕 기록" />
        <View style={{ padding: 24, gap: 16 }}>
          <T>다녀온 목욕탕을 먼저 찾아주세요.</T>
          <PillButton label="목욕탕 검색" onPress={() => go('/search')} />
        </View>
      </Page>
    );
  }
  const onSave = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const row = await saveRecord({
        category: 'bath', mood, title: bath, bath_name: bath, bath_id: bathId, memo: memo.trim() || null,
        keywords: kw, items: [], water_temp: null, minutes: null, is_public: false,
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
      <TopBar icon="x" title="오늘의 목욕 기록" sub={`${bath} · ${todayLabel()}`} />
      <T size={12} color={colors.sub} style={{ paddingHorizontal: 24, marginTop: 8 }}>
        {recordsAreLocal ? '이 기기에 나만 볼 수 있게 저장해요.' : '내 아카이브에 나만 볼 수 있게 저장해요.'}
      </T>
      <View style={{ paddingHorizontal: 24, marginTop: 18 }}>
        <T w="b" size={14}>오늘 목욕, 얼마나 개운했나요? <T w="b" size={11} color={colors.mintInk}>필수</T></T>
        <MoodPicker value={mood} onChange={setMood} />
      </View>

      <View style={{ paddingHorizontal: 24, marginTop: 18 }}>
        <T w="b" size={14}>이곳을 키워드로 남긴다면 <T size={11} color={colors.sub}>선택</T></T>
        <Row gap={6} wrap style={{ marginTop: 10 }}>
          {KW.map((n) => <Chip key={n} label={n} size="s" on={kw.includes(n)} onPress={() => toggle(n)} />)}
        </Row>
      </View>

      <Row gap={10} style={{ paddingHorizontal: 24, marginTop: 18, alignItems: 'stretch' }}>
        <TextInput accessibilityLabel="메모" multiline value={memo} onChangeText={setMemo} placeholder="오늘의 루틴, 물 온도, 같이 간 사람… 나중의 나에게 남겨요"
          style={{ flex: 1, height: 104, borderRadius: 18, backgroundColor: colors.white, padding: 14, fontSize: 14, textAlignVertical: 'top', color: colors.ink, fontFamily: 'NotoSansKR_400Regular' }} />
      </Row>

      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 24 }}>
        <PillButton disabled={saving} label={saving ? '저장하는 중…' : '아카이브에 저장'} onPress={onSave} />
      </View>
    </Page>
  );
}
