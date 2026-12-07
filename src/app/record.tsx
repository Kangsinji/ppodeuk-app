import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BathRecordForm } from '@/components/BathRecordForm';
import { Page, PillButton, T, TopBar, go } from '@/components/ui';

export default function Record() {
  const { bath } = useLocalSearchParams<{ bath?: string }>();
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
  return <BathRecordForm bath={bath} />;
}
