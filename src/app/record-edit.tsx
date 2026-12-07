import { useCallback } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BathRecordForm } from '@/components/BathRecordForm';
import { HomeBathRecordForm } from '@/components/HomeBathRecordForm';
import { Page, PillButton, T, TopBar, go } from '@/components/ui';
import { fetchRecord, useRecordQuery } from '@/lib/records';
import { colors } from '@/theme';

export default function EditRecord() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const load = useCallback(() => id ? fetchRecord(id) : Promise.resolve(null), [id]);
  const { data: record, loading, error, retry } = useRecordQuery(load);

  if (record?.category === 'bath') {
    return <BathRecordForm key={record.id} bath={record.bath_name || record.title} record={record} from={from} />;
  }
  if (record) {
    return <HomeBathRecordForm key={record.id} initialCategory={record.category === 'home' ? '집 목욕' : '반신욕'} record={record} from={from} />;
  }
  return (
    <Page>
      <TopBar title="목욕 기록 수정" />
      <View style={{ padding: 24, gap: 12 }}>
        {loading ? <ActivityIndicator accessibilityLabel="기록 불러오는 중" color={colors.ink} /> : error ? (
          <>
            <T>기록을 불러오지 못했어요.</T>
            <PillButton label="다시 시도" onPress={retry} />
          </>
        ) : (
          <>
            <T>이 기록을 찾을 수 없어요.</T>
            <PillButton label="아카이브로" onPress={() => go('/calendar')} />
          </>
        )}
      </View>
    </Page>
  );
}
