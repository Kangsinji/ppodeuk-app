import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Blob } from '@/components/Blob';
import { Logo } from '@/components/Logo';
import { Page, PillButton, T, Tile, go } from '@/components/ui';
import { loadPreferences } from '@/lib/preferences';
import { colors } from '@/theme';

export default function Welcome() {
  const [status, setStatus] = useState<'loading' | 'new' | 'returning' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    loadPreferences()
      .then((values) => { if (active) setStatus(values ? 'returning' : 'new'); })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, []);

  if (status === 'returning') return <Redirect href="/home" />;
  return (
    <Page>
      <View style={{ flex: 1, padding: 24, gap: 20 }}>
        <Logo />
        {status === 'loading' ? <ActivityIndicator accessibilityLabel="시작 준비 중" color={colors.ink} /> : (
          <>
            <Tile color={colors.cat.bath} radius={28} style={{ height: 202, alignItems: 'center', justifyContent: 'center' }}>
              <Blob size={130} color="mint" towel />
            </Tile>
            <View style={{ gap: 8 }}>
              <T w="x" size={29}>{'목욕을 찾고,\n오늘을 기록해요'}</T>
              <T color={colors.sub}>동네 목욕탕부터 집에서 즐긴 반신욕까지.</T>
              {status === 'error' ? <T color={colors.warnInk}>이 기기의 시작 설정을 읽지 못했어요. 계속 진행할 수 있어요.</T> : null}
            </View>
            <View style={{ marginTop: 'auto', paddingTop: 12, gap: 8 }}>
              <PillButton label="로그인 · 회원가입" onPress={() => go({ pathname: '/login', params: { from: 'welcome' } })} />
              <PillButton label="게스트로 시작" kind="outline" onPress={() => go('/onboarding')} />
            </View>
          </>
        )}
      </View>
    </Page>
  );
}
