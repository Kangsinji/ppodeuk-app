import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MoodFace } from '@/components/Blob';
import { Card, Page, PillButton, Row, T, Tag, TopBar, go } from '@/components/ui';
import { CAT_INFO } from '@/data/records';
import { deleteRecord, fetchRecord, useRecordQuery } from '@/lib/records';
import { colors, moods } from '@/theme';

export default function RecordDetail() {
  const { id, saved, from } = useLocalSearchParams<{ id?: string; saved?: string; from?: string }>();
  const load = useCallback(() => id ? fetchRecord(id) : Promise.resolve(null), [id]);
  const { data: record, loading, error, retry } = useRecordQuery(load);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const deletingRef = useRef(false);
  const calendar = record
    ? { pathname: '/calendar' as const, params: { date: record.recorded_on, entry: record.id } }
    : '/calendar';
  const openArchive = () => go(calendar);
  const remove = async () => {
    if (!record || deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setDeleteError(false);
    try {
      await deleteRecord(record.id);
      router.dismissTo(from === 'archive' ? '/archive' : calendar);
    } catch {
      setDeleteError(true);
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  };

  return (
    <Page>
      <TopBar title="목욕 기록" onBack={saved === '1' ? openArchive : undefined} />
      <View style={{ padding: 24, gap: 14 }}>
        {loading ? <ActivityIndicator accessibilityLabel="기록 불러오는 중" color={colors.ink} /> : null}
        {error ? (
          <>
            <T>기록을 불러오지 못했어요.</T>
            <PillButton label="다시 시도" onPress={retry} />
          </>
        ) : null}
        {!loading && !error && !record ? <T>이 기록을 찾을 수 없어요.</T> : null}
        {record ? (
          <>
            {saved === '1' ? <T w="b" color={colors.mintInk}>아카이브에 저장했어요</T> : null}
            {saved === 'updated' ? <T w="b" color={colors.mintInk}>변경사항을 저장했어요</T> : null}
            <Card style={{ padding: 20, gap: 12 }}>
              <Row gap={10}>
                <MoodFace size={48} mood={record.mood} />
                <View style={{ flex: 1 }}>
                  <T size={12} color={colors.sub}>{CAT_INFO[record.category].name} · {record.recorded_on}</T>
                  <T w="x" size={22}>{record.title}</T>
                  <T size={13}>{moods[record.mood]?.label}</T>
                </View>
              </Row>
              {record.water_temp !== null || record.minutes !== null ? (
                <T size={13}>
                  {[record.water_temp !== null ? `물 온도 ${record.water_temp}℃` : '', record.minutes !== null ? `${record.minutes}분` : ''].filter(Boolean).join(' · ')}
                </T>
              ) : null}
              {record.keywords.length || record.items.length ? (
                <Row wrap>
                  {Array.from(new Set([...record.keywords, ...record.items])).map((label) => <Tag key={label} label={label} />)}
                </Row>
              ) : null}
              <T color={record.memo ? colors.ink : colors.sub}>{record.memo || '메모 없음'}</T>
            </Card>
            {confirmDelete ? (
              <Card style={{ gap: 10 }}>
                <T w="b">이 목욕 기록을 삭제할까요?</T>
                <T size={13} color={colors.sub}>삭제하면 아카이브에서도 사라지고 되돌릴 수 없어요.</T>
                {deleteError ? <View accessibilityRole="alert"><T size={13} color={colors.warnInk}>삭제하지 못했어요. 잠시 후 다시 시도해 주세요.</T></View> : null}
                <PillButton disabled={deleting} label={deleting ? '삭제 중…' : '삭제하기'} onPress={() => void remove()} />
                <PillButton disabled={deleting} kind="outline" label="취소" onPress={() => {
                  setConfirmDelete(false);
                  setDeleteError(false);
                }} />
              </Card>
            ) : (
              <>
                <PillButton label="기록 수정" onPress={() => router.push({
                  pathname: '/record-edit', params: { id: record.id, from: from ?? '' },
                })} />
                <PillButton kind="ghost" label="기록 삭제" onPress={() => setConfirmDelete(true)} />
              </>
            )}
          </>
        ) : null}
        <PillButton disabled={deleting} kind="outline" label="아카이브 캘린더로" onPress={openArchive} />
      </View>
    </Page>
  );
}
