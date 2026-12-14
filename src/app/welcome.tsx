import { useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { Blob } from '@/components/Blob';
import { Logo } from '@/components/Logo';
import { Page, PillButton, T, Tile } from '@/components/ui';
import { colors } from '@/theme';

export default function WelcomeOnboarding() {
  const { width } = useWindowDimensions();
  return (
    <Page>
      <View style={{ flex: 1, padding: 24, gap: 20 }}>
        <Logo />
        <Tile color={colors.cat.bath} radius={28} style={{ height: 202, alignItems: 'center', justifyContent: 'center' }}>
          <Blob size={130} color="mint" towel />
        </Tile>
        <T w="x" size={width < 360 ? 25 : 29}>{'취향에 맞는 목욕탕을 찾고\n기록해 보세요.'}</T>
        <View style={{ marginTop: 'auto', paddingTop: 12 }}>
          <PillButton label="뽀득 시작하기"
            onPress={() => router.push({ pathname: '/login', params: { from: 'welcome' } })} />
        </View>
      </View>
    </Page>
  );
}
