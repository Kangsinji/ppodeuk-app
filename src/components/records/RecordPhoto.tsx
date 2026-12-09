import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { PillButton, T } from '@/components/ui';
import { useAccountUser } from '@/hooks/use-account-user';
import { getRecordPhoto, isLocalRecord, saveRecordPhoto, useRecordQuery, type RecordRow } from '@/lib/records';
import { colors } from '@/theme';

export function RecordPhoto({ record, onSaved }: { record: RecordRow; onSaved: () => void }) {
  const user = useAccountUser();
  if (!user || user.is_anonymous || isLocalRecord(record.id)) return null;
  return <MemberPhoto key={`${user.id}:${record.id}`} record={record} userId={user.id} onSaved={onSaved} />;
}

function MemberPhoto({ record, userId, onSaved }: { record: RecordRow; userId: string; onSaved: () => void }) {
  const load = useCallback(() => getRecordPhoto(record, userId), [record, userId]);
  const { data: url, loading, error, retry } = useRecordQuery(load);
  const [photo, setPhoto] = useState<{ uri: string; base64: string } | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  const choose = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.7 });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64) throw new Error('선택한 사진을 읽지 못했어요.');
      setPhoto({ uri: asset.uri, base64: asset.base64 });
    } catch {
      setMessage('사진을 불러오지 못했어요. 접근 권한을 확인하고 다시 시도해 주세요.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const save = async () => {
    if (!photo || pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage('');
    try {
      await saveRecordPhoto(record.id, userId, photo.base64);
      setPhoto(null);
      onSaved();
    } catch (cause) {
      setMessage(cause instanceof Error && /사진|JPEG/.test(cause.message)
        ? cause.message : '사진을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const image = photo?.uri ?? url;
  return (
    <View style={{ gap: 8 }}>
      {image ? <Image source={image} accessibilityLabel="개인 목욕 기록 사진" style={{ height: 180, borderRadius: 16 }}
        contentFit="cover" cachePolicy="none" /> : null}
      {record.photo_path && loading ? <T size={12} color={colors.sub}>사진을 불러오는 중이에요.</T> : null}
      {error ? <PillButton kind="ghost" label="사진 다시 불러오기" disabled={busy} onPress={retry} /> : null}
      {message ? <T size={13} color={colors.warnInk}>{message}</T> : null}
      {photo ? <>
        <PillButton label={busy ? '저장 중…' : '사진 저장'} disabled={busy} onPress={() => void save()} />
        <PillButton kind="ghost" label="사진 선택 취소" disabled={busy} onPress={() => { setPhoto(null); setMessage(''); }} />
      </> : <PillButton kind="outline" disabled={busy} label={record.photo_path ? '사진 바꾸기' : '사진 첨부'} onPress={() => void choose()} />}
    </View>
  );
}
