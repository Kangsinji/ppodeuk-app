import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { MoodPicker, Segmented } from '@/components/MoodPicker';
import { Chip, Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { colors } from '@/theme';
import { saveRecord, todayLabel } from '@/lib/records';

const KW = ['냉탕 진심', '레트로 감성', '세신 맛집', '혼목 편한', '조용한', '물이 깨끗한', '재방문 각'];

// 08 목욕탕 기록
export default function Record() {
  // 3단계(인증)에서 실제 목욕탕 이름이 넘어와요. 지금은 예시 이름을 써요
  const { bath = '을지로 청수탕' } = useLocalSearchParams<{ bath?: string }>();
  const [saving, setSaving] = useState(false);
  const [vis, setVis] = useState<'private' | 'public'>('public');
  const [mood, setMood] = useState(4);
  const [kw, setKw] = useState<string[]>([]);
  const [memo, setMemo] = useState('');
  const toggle = (n: string) => setKw((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]));
  const onSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await saveRecord({
        category: 'bath', mood, title: bath, bath_name: bath, memo: memo.trim() || null,
        keywords: kw, items: [], water_temp: null, minutes: null, is_public: vis === 'public',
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
      <TopBar icon="x" title="오늘의 목욕 기록" sub={`${bath} · ${todayLabel()}`} />
      <View style={{ paddingHorizontal: 24, marginTop: 16 }}>
        <Segmented options={['private', 'public'] as const} value={vis} onChange={setVis} labels={{ private: '나만 보기', public: '후기로 공개' }} />
        <T size={12} color={colors.sub} style={{ textAlign: 'center', marginTop: 8 }}>
          {vis === 'public' ? `인증 배지와 함께 ${bath}의 진심러 기록에 보여요` : '내 아카이브에만 조용히 저장돼요'}
        </T>
      </View>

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
        <Pressable accessibilityLabel="사진 추가" style={{ width: 84, height: 104, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#CFCBC3', backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Feather name="plus" size={22} color={colors.sub} />
          <T size={12} color={colors.sub} style={{ textAlign: 'center' }}>{'외관·목욕 후\n한 컷'}</T>
        </Pressable>
        <TextInput accessibilityLabel="메모" multiline value={memo} onChangeText={setMemo} placeholder="오늘의 루틴, 물 온도, 같이 간 사람… 나중의 나에게 남겨요"
          style={{ flex: 1, height: 104, borderRadius: 18, backgroundColor: colors.white, padding: 14, fontSize: 14, textAlignVertical: 'top', color: colors.ink, fontFamily: 'NotoSansKR_400Regular' }} />
      </Row>

      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 24 }}>
        <PillButton label={saving ? '저장하는 중…' : vis === 'public' ? '아카이브에 저장 · 공개' : '아카이브에 저장'} onPress={onSave} />
      </View>
    </Page>
  );
}
