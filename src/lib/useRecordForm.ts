import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { saveRecord, updateRecord, type NewRecord } from './records';

export type RecordFormEdit = { id: string; from?: string };

export function useRecordForm(edit?: RecordFormEdit) {
  const writing = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (values: NewRecord) => {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    setError('');
    try {
      if (edit) {
        const { title, mood, memo, keywords, items, water_temp, minutes } = values;
        const updated = await updateRecord(edit.id, { title, mood, memo, keywords, items, water_temp, minutes });
        if (!updated) {
          setError('기록을 찾을 수 없어요. 다른 기기에서 지웠는지 확인해 주세요.');
          return;
        }
        router.dismissTo({ pathname: '/record-detail', params: { id: updated.id, saved: 'updated', from: edit.from ?? '' } });
      } else {
        const row = await saveRecord(values);
        router.replace({ pathname: '/record-detail', params: { id: row.id, saved: '1' } });
      }
    } catch {
      setError('저장하지 못했어요. 입력한 내용은 그대로 있으니 다시 시도해 주세요.');
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  return { saving, error, submit };
}
