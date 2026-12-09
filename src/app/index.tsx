import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { Blob } from '@/components/Blob';
import { PillButton, T, Tile } from '@/components/ui';
import { needsPreferenceOnboarding } from '@/lib/preferences';
import { currentAccount } from '@/lib/account';
import { colors } from '@/theme';

export default function Welcome() {
  const [status, setStatus] = useState<'loading' | 'new' | 'returning' | 'preferences' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    currentAccount()
      .then(async (user) => {
        if (!user) return 'new';
        return await needsPreferenceOnboarding(user) ? 'preferences' : 'returning';
      })
      .then((next) => { if (active) setStatus(next); })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [attempt]);

  if (status === 'returning') return <Redirect href="/home" />;
  if (status === 'preferences') return <Redirect href={{ pathname: '/onboarding', params: { from: 'auth' } }} />;
  if (status === 'error') return <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: colors.bg }}>
    <T>저장한 계정 정보를 불러오지 못했어요.</T>
    <PillButton label="다시 시도" onPress={() => { setStatus('loading'); setAttempt((value) => value + 1); }} />
  </View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="뽀득, 시작 화면으로 이동" disabled={status === 'loading'}
      onPress={() => router.push('/welcome')}
      style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
      <Tile color={colors.cat.bath} radius={40}
        style={{ width: 210, height: 210, justifyContent: 'center', alignItems: 'center' }}>
        <Blob size={150} color="mint" towel />
      </Tile>
      <T w="x" size={48} style={{ marginTop: 14 }}>뽀득</T>
      <View style={{ height: 32, justifyContent: 'center' }}>
        {status === 'loading' ? <ActivityIndicator accessibilityLabel="시작 준비 중" color={colors.ink} />
          : <T size={13} color={colors.sub}>화면을 터치해서 시작</T>}
      </View>
    </Pressable>
  );
}
