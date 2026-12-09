import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MoodFace } from '@/components/Blob';
import { BathRecordForm } from '@/components/records/BathRecordForm';
import { HomeRecordForm } from '@/components/records/HomeRecordForm';
import { RecordPhoto } from '@/components/records/RecordPhoto';
import { Card, Page, PillButton, Row, T, Tag, TopBar, go } from '@/components/ui';
import { CAT_INFO } from '@/data/records';
import { deleteRecord, fetchRecord, isLocalRecord, useRecordQuery } from '@/lib/records';
import { bathDetailHref } from '@/services/bathDisplay';
import { colors, moods } from '@/theme';

export default function RecordDetail() {
  const { id, saved, from } = useLocalSearchParams<{ id?: string; saved?: string; from?: string }>();
  return <RecordDetails key={id} id={id} wasSaved={saved === '1'} fromList={from === 'archive'} />;
}

function RecordDetails({ id, wasSaved, fromList }: { id?: string; wasSaved: boolean; fromList: boolean }) {
  const load = useCallback(() => id ? fetchRecord(id) : Promise.resolve(null), [id]);
  const { data: record, loading, error, retry } = useRecordQuery(load);
  const [mode, setMode] = useState<'view' | 'edit' | 'confirm-delete'>('view');
  const [updated, setUpdated] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const deleteInProgress = useRef(false);
  const bathId = record?.bath_id;
  const openArchive = () => go(record
    ? { pathname: '/calendar', params: { date: record.recorded_on, entry: record.id } }
    : '/calendar');
  const confirmDelete = async () => {
    if (!record || deleteInProgress.current) return;
    deleteInProgress.current = true;
    setDeleting(true);
    setDeleteError(false);
    try {
      await deleteRecord(record.id, record.photo_path);
      router.dismissTo(fromList ? '/archive' : { pathname: '/calendar', params: { date: record.recorded_on } });
    } catch {
      setDeleteError(true);
    } finally {
      deleteInProgress.current = false;
      setDeleting(false);
    }
  };

  if (record && mode === 'edit') {
    const edit = {
      record,
      onFinish: (saved: boolean) => {
        setMode('view');
        if (saved) {
          setUpdated(true);
          retry();
        }
      },
    };
    return record.category === 'bath' ? <BathRecordForm edit={edit} /> : <HomeRecordForm edit={edit} />;
  }

  return (
    <Page>
      <TopBar title="목욕 기록" onBack={() => {
        if (deleteInProgress.current) return;
        if (mode === 'confirm-delete') setMode('view');
        else if (wasSaved || !router.canGoBack()) openArchive();
        else router.back();
      }} />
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
            {updated || wasSaved ? (
              <T w="b" color={colors.mintInk}>{updated ? '기록을 수정했어요' : '아카이브에 저장했어요'}</T>
            ) : null}
            {isLocalRecord(record.id) ? <T size={12} color={colors.sub}>이 기기에 저장한 기록이에요.</T> : null}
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
            {mode === 'view' ? <RecordPhoto record={record} onSaved={retry} /> : null}
            {mode === 'confirm-delete' ? (
              <Card style={{ padding: 16, gap: 10 }}>
                <T w="b">이 기록을 삭제할까요?</T>
                <T size={13} color={colors.sub}>삭제한 기록은 복구할 수 없어요.</T>
                {deleteError ? <T color={colors.warnInk}>삭제하지 못했어요. 잠시 후 다시 시도해 주세요.</T> : null}
                <Row gap={8}>
                  <PillButton kind="outline" label="취소" disabled={deleting} onPress={() => setMode('view')} style={{ flex: 1 }} />
                  <PillButton label={deleting ? '삭제하는 중…' : '삭제하기'} disabled={deleting} onPress={confirmDelete}
                    style={{ flex: 1, backgroundColor: colors.warnInk }} />
                </Row>
              </Card>
            ) : (
              <Row gap={8}>
                <PillButton kind="outline" label="기록 수정" onPress={() => setMode('edit')} style={{ flex: 1 }} />
                <PillButton kind="ghost" label="기록 삭제" onPress={() => {
                  setDeleteError(false);
                  setMode('confirm-delete');
                }} style={{ flex: 1 }} />
              </Row>
            )}
            {bathId && mode === 'view' ? (
              <PillButton kind="outline" label="목욕탕 상세 보기" onPress={() => go(bathDetailHref('public', bathId))} />
            ) : null}
          </>
        ) : null}
        {mode === 'view' ? <PillButton kind="outline" label="아카이브 캘린더로" onPress={openArchive} /> : null}
      </View>
    </Page>
  );
}
