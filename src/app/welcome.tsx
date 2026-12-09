import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Blob } from '@/components/Blob';
import { Logo } from '@/components/Logo';
import { Page, PillButton, T, Tile } from '@/components/ui';
import { exhibitionMode, selectExhibitionMode } from '@/lib/exhibitionStorage';
import { colors } from '@/theme';

export default function WelcomeOnboarding() {
  const { preview } = useLocalSearchParams<{ preview?: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function startExhibition() {
    setBusy(true);
    setError('');
    try {
      await selectExhibitionMode(true);
      router.replace({ pathname: '/login', params: { from: 'welcome' } });
    } catch {
      setError('전시 체험 모드를 시작하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page>
      <View style={{ flex: 1, padding: 24, gap: 20 }}>
        <Logo />
        <Tile color={colors.cat.bath} radius={28} style={{ height: 202, alignItems: 'center', justifyContent: 'center' }}>
          <Blob size={130} color="mint" towel />
        </Tile>
        <T w="x" size={29}>취향에 맞는 목욕탕을 찾고 기록해요.</T>
        <View style={{ marginTop: 'auto', paddingTop: 12 }}>
          <View style={{ gap: 10 }}>
            <PillButton label={exhibitionMode ? '전시 체험 계속하기' : '뽀득 시작하기'} disabled={busy}
              onPress={() => router.push({ pathname: '/login', params: { from: __DEV__ && preview === '1' ? 'preview' : 'welcome' } })} />
            {!exhibitionMode && <PillButton kind="outline" label="전시 체험 시작하기" disabled={busy} onPress={() => void startExhibition()} />}
            {error ? <T color={colors.warnInk}>{error}</T> : null}
          </View>
        </View>
      </View>
    </Page>
  );
}
