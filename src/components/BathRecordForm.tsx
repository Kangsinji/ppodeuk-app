import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { MoodPicker } from '@/components/MoodPicker';
import { Chip, Page, PillButton, Row, T, TopBar } from '@/components/ui';
import { colors } from '@/theme';
import { recordsAreLocal, todayLabel, type RecordRow } from '@/lib/records';
import { useRecordForm } from '@/lib/useRecordForm';

const KW = ['냉탕 진심', '레트로 감성', '세신 맛집', '혼목 편한', '조용한', '물이 깨끗한', '재방문 각'];

export function BathRecordForm({ bath, record, from }: { bath: string; record?: RecordRow; from?: string }) {
  const { saving, error, submit } = useRecordForm(record ? { id: record.id, from } : undefined);
  const [mood, setMood] = useState(record?.mood ?? 4);
  const [kw, setKw] = useState<string[]>(record?.keywords ?? []);
  const [memo, setMemo] = useState(record?.memo ?? '');
  const options = Array.from(new Set([...KW, ...(record?.keywords ?? [])]));
  const toggle = (n: string) => setKw((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]));
  const onSave = () => submit({
    category: 'bath', mood, title: record?.title ?? bath, bath_name: record ? record.bath_name : bath,
    memo: memo.trim() || null, keywords: kw, items: record?.items ?? [],
    water_temp: record?.water_temp ?? null, minutes: record?.minutes ?? null, is_public: record?.is_public ?? false,
  });
  return (
    <Page>
      <TopBar icon="x" title={record ? '목욕 기록 수정' : '오늘의 목욕 기록'} sub={`${bath} · ${record?.recorded_on ?? todayLabel()}`} />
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
          {options.map((n) => <Chip key={n} label={n} size="s" on={kw.includes(n)} onPress={() => toggle(n)} />)}
        </Row>
      </View>

      <Row gap={10} style={{ paddingHorizontal: 24, marginTop: 18, alignItems: 'stretch' }}>
        <TextInput accessibilityLabel="메모" multiline value={memo} onChangeText={setMemo} placeholder="오늘의 루틴, 물 온도, 같이 간 사람… 나중의 나에게 남겨요"
          style={{ flex: 1, height: 104, borderRadius: 18, backgroundColor: colors.white, padding: 14, fontSize: 14, textAlignVertical: 'top', color: colors.ink, fontFamily: 'NotoSansKR_400Regular' }} />
      </Row>

      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 24, gap: 8 }}>
        {error ? <View accessibilityRole="alert"><T size={13} color={colors.warnInk}>{error}</T></View> : null}
        <PillButton disabled={saving} label={saving ? '저장하는 중…' : record ? '변경사항 저장' : '아카이브에 저장'} onPress={() => void onSave()} />
      </View>
    </Page>
  );
}
