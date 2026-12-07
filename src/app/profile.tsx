import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import type { User } from '@supabase/supabase-js';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Blob } from '@/components/Blob';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { Card, PillButton, Row, Screen, T, Tag, go } from '@/components/ui';
import { accountError, currentAccount, pendingEmail, signOut } from '@/lib/account';
import { supabaseReady } from '@/lib/supabase';
import { colors } from '@/theme';

// 13 진심러 프로필 (마이)
export default function Profile() {
  const [account, setAccount] = useState<{ user: User | null; pending?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    setAccount(null);
    setError('');
    async function load() {
      const user = await currentAccount();
      const pending = await pendingEmail(user);
      if (active) setAccount({ user, pending });
    }
    void load().catch(() => { if (active) setError('계정 상태를 확인하지 못했어요.'); });
    return () => { active = false; };
  }, []));

  const signedIn = account?.user && !account.user.is_anonymous && !account.pending;
  const logout = async () => {
    setBusy(true);
    setError('');
    try {
      await signOut();
      setAccount({ user: null });
    } catch (cause) {
      setError(accountError(cause));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <Row gap={16} style={{ paddingHorizontal: 24, paddingTop: 16 }}>
          <Blob size={76} color="blue" towel />
          <View style={{ flex: 1 }}>
            <T w="x" size={22}>마이</T>
            <T size={13} color={colors.sub}>{signedIn ? account.user?.email : '내 목욕 기록과 설정'}</T>
          </View>
        </Row>

        <Card style={{ marginHorizontal: 24, marginTop: 16, gap: 8 }}>
          <T w="b">계정</T>
          {error ? <T size={13} color={colors.warnInk}>{error}</T> : null}
          {!account && !error ? <T size={13} color={colors.sub}>계정 확인 중…</T> : null}
          {account && signedIn ? (
            <PillButton kind="outline" label={busy ? '처리 중…' : '이 기기에서 로그아웃'} disabled={busy} onPress={() => void logout()} />
          ) : account ? (
            <PillButton kind="outline" label={account.pending ? '이메일 연결 계속하기' : '로그인 · 회원가입'} onPress={() => go('/login')} />
          ) : null}
          {account?.user?.is_anonymous && !account.pending && supabaseReady ? (
            <PillButton kind="ghost" label="게스트 기록에 이메일 연결"
              onPress={() => go({ pathname: '/login', params: { mode: 'link' } })} />
          ) : null}
        </Card>

        <Pressable onPress={() => go('/year-end')} style={{ marginHorizontal: 24, marginTop: 10, padding: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <T w="b" size={14} color={colors.white}>연말 결산 예시</T>
            <T size={12} color="#B8B8B8">올해 나는 어떤 목욕을 했을까?</T>
          </View>
          <Feather name="chevron-right" size={18} color={colors.white} />
        </Pressable>

        <View style={{ paddingHorizontal: 24, marginTop: 18 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T w="b" size={15}>나의 목욕바구니 예시</T>
            <T size={12} color={colors.sub}>준비물 예시</T>
          </Row>
          <Row gap={6} wrap style={{ marginTop: 8 }}>
            {['초록 때타월', '바디로션', '머리끈', '라벤더 입욕제'].map((n) => <Tag key={n} label={n} bg="#FFF1F7" />)}
          </Row>
        </View>

        <View style={{ marginHorizontal: 24, marginTop: 16, gap: 8 }}>
          <PillButton kind="outline" label="내 아카이브 보기" onPress={() => go('/calendar')} />
          <PillButton kind="outline" label="취향 수정" onPress={() => go({ pathname: '/onboarding', params: { edit: '1' } })} />
        </View>

        <View style={{ marginHorizontal: 24, marginTop: 16, gap: 6 }}>
          <Pressable onPress={() => go('/owner')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, backgroundColor: colors.white }}>
            <T w="m" size={14}>사장님 모드로 보기</T><Feather name="chevron-right" size={18} color={colors.sub} />
          </Pressable>
          <Pressable onPress={() => go('/screens')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, backgroundColor: colors.white }}>
            <T w="m" size={14}>전체 화면 목록 (개발용)</T><Feather name="chevron-right" size={18} color={colors.sub} />
          </Pressable>
        </View>
      </Screen>
      <BottomNav active="profile" />
    </View>
  );
}
