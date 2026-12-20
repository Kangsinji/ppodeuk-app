import { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { MoodPicker } from '@/components/MoodPicker';
import { Chip, Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { colors } from '@/theme';
import { parseRecordDate, recordDateError, saveRecord, todayLabel, updateRecord, type RecordRow } from '@/lib/records';

const KW = ['냉탕 진심', '레트로 감성', '세신 맛집', '혼목 편한', '조용한', '물이 깨끗한', '재방문 각'];

export function BathRecordForm({ bath, bathId, date, edit }: {
  bath?: string;
  bathId?: string;
  date?: string;
  edit?: { record: RecordRow; onFinish: (updated: boolean) => void };
}) {
  const record = edit?.record;
  const selectedDate = parseRecordDate(date);
  const dateError = edit ? undefined : recordDateError(date);
  const bathName = record ? record.bath_name || record.title : bath;
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const savingRef = useRef(false);
  const [mood, setMood] = useState(record?.mood ?? 4);
  const [kw, setKw] = useState(record?.keywords ?? []);
  const [memo, setMemo] = useState(record?.memo ?? '');
  const keywords = [...new Set([...KW, ...(record?.keywords ?? [])])];
  const toggle = (n: string) => setKw((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]));
  if (!edit && !bathName?.trim()) {
    return (
      <Page>
        <TopBar title="목욕탕 기록" />
        <View style={{ padding: 24, gap: 16 }}>
          <T>다녀온 목욕탕을 먼저 찾아주세요.</T>
          <PillButton label="목욕탕 검색" onPress={() => go({ pathname: '/search', params: { mode: 'record', date } })} />
        </View>
      </Page>
    );
  }
  const onSave = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(undefined);
    try {
      const changes = { mood, memo: memo.trim() || null, keywords: kw };
      if (edit) {
        await updateRecord(edit.record, changes);
        edit.onFinish(true);
      } else if (bathName) {
        const row = await saveRecord({
          ...changes, category: 'bath', title: bathName, bath_name: bathName, bath_id: bathId,
          items: [], water_temp: null, minutes: null, is_public: false, recorded_on: date,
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
      <TopBar icon="x" title={edit ? '목욕 기록 수정' : selectedDate ? '목욕 기록' : '오늘의 목욕 기록'}
        sub={[bathName, record?.recorded_on ?? todayLabel(selectedDate)].filter(Boolean).join(' · ')}
        onBack={edit ? () => { if (!savingRef.current) edit.onFinish(false); } : undefined} />
      <T size={12} color={colors.sub} style={{ paddingHorizontal: 24, marginTop: 8 }}>
        내 아카이브에 저장해요.
      </T>
      <View style={{ paddingHorizontal: 24, marginTop: 18 }}>
        <T w="b" size={14}>목욕 후 얼마나 개운했나요? <T w="b" size={11} color={colors.mintInk}>필수</T></T>
        <MoodPicker value={mood} onChange={setMood} />
      </View>

      <View style={{ paddingHorizontal: 24, marginTop: 18 }}>
        <T w="b" size={14}>이곳을 키워드로 남긴다면 <T size={11} color={colors.sub}>선택</T></T>
        <Row gap={6} wrap style={{ marginTop: 10 }}>
          {keywords.map((n) => <Chip key={n} label={n} size="s" on={kw.includes(n)} onPress={() => toggle(n)} />)}
        </Row>
      </View>

      <Row gap={10} style={{ paddingHorizontal: 24, marginTop: 18, alignItems: 'stretch' }}>
        <TextInput accessibilityLabel="메모" multiline value={memo} onChangeText={setMemo} placeholder="오늘의 루틴, 물 온도, 같이 간 사람… 나중의 나에게 남겨요"
          style={{ flex: 1, height: 104, borderRadius: 18, backgroundColor: colors.white, padding: 14, fontSize: 14, textAlignVertical: 'top', color: colors.ink, fontFamily: 'NotoSansKR_400Regular' }} />
      </Row>

      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 24 }}>
        {dateError || saveError ? <T color={colors.warnInk}>{dateError ?? saveError}</T> : null}
        <PillButton disabled={saving || !!dateError} label={saving ? '저장하는 중…' : edit ? '변경사항 저장' : '아카이브에 저장'} onPress={onSave} />
      </View>
    </Page>
  );
}
