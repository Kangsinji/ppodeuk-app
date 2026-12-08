import { useCallback } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { MoodFace } from '@/components/Blob';
import { Card, Page, PillButton, Row, T, Tag, TopBar, go } from '@/components/ui';
import { CAT_INFO } from '@/data/records';
import { fetchRecord, isLocalRecord, useRecordQuery } from '@/lib/records';
import { bathDetailHref } from '@/services/bathDisplay';
import { colors, moods } from '@/theme';

export default function RecordDetail() {
  const { id, saved } = useLocalSearchParams<{ id?: string; saved?: string }>();
  const load = useCallback(() => id ? fetchRecord(id) : Promise.resolve(null), [id]);
  const { data: record, loading, error, retry } = useRecordQuery(load);
  const bathId = record?.bath_id;
  const openArchive = () => go(record
    ? { pathname: '/calendar', params: { date: record.recorded_on, entry: record.id } }
    : '/calendar');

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
            {bathId ? (
              <PillButton kind="outline" label="목욕탕 상세 보기" onPress={() => go(bathDetailHref('public', bathId))} />
            ) : null}
          </>
        ) : null}
        <PillButton kind="outline" label="아카이브 캘린더로" onPress={openArchive} />
      </View>
    </Page>
  );
}
