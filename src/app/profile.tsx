import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import type { User } from '@supabase/supabase-js';
import { Alert, Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Blob } from '@/components/Blob';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { Card, PillButton, Row, Screen, T, go } from '@/components/ui';
import { accountError, currentAccount, getSignupProfile, pendingEmail, signOut } from '@/lib/account';
import { exhibitionMode, selectExhibitionMode } from '@/lib/exhibitionStorage';
import { clearGuestExperience, resetExhibition } from '@/lib/exhibition';
import { colors } from '@/theme';

// 13 진심러 프로필 (마이)
export default function Profile() {
  const [account, setAccount] = useState<{ user: User | null; pending?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmNext, setConfirmNext] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    setAccount(null);
    setError('');
    setConfirmNext(false);
    async function load() {
      const user = await currentAccount();
      const pending = await pendingEmail(user);
      if (active) setAccount({ user, pending });
    }
    void load().catch(() => { if (active) setError('계정 상태를 확인하지 못했어요.'); });
    return () => { active = false; };
  }, []));

  const signedIn = account?.user && !account.user.is_anonymous && !account.pending ? account.user : null;
  const signupProfile = signedIn ? getSignupProfile(signedIn) : null;
  const guest = account?.user?.is_anonymous;
  const logout = async () => {
    setBusy(true);
    setError('');
    try {
      if (exhibitionMode) {
        await resetExhibition();
        router.dismissTo('/');
        return;
      }
      await signOut();
      setAccount({ user: null });
      if (account?.user?.is_anonymous) await clearGuestExperience(account.user.id);
    } catch (cause) {
      setError(accountError(cause));
    } finally {
      setBusy(false);
    }
  };
  async function switchExperience(enabled: boolean) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await selectExhibitionMode(enabled);
      router.dismissTo('/');
    } catch {
      setError('이용 모드를 바꾸지 못했어요. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  function confirmGuestLogout() {
    Alert.alert('게스트 로그아웃',
      '로그아웃하면 이 기기의 전시 후기와 사진을 지워요. 이 게스트 계정의 목욕 기록에 다시 접근하기 어려울 수 있어요.',
      [{ text: '취소', style: 'cancel' }, { text: '로그아웃', style: 'destructive', onPress: () => void logout() }]);
  }
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <Row gap={16} style={{ paddingHorizontal: 24, paddingTop: 16 }}>
          <Blob size={76} color="blue" towel />
          <View style={{ flex: 1 }}>
            <T w="x" size={22}>마이</T>
            {signupProfile?.nickname ? <T w="b" size={16}>{signupProfile.nickname}</T> : null}
            <T size={13} color={colors.sub}>{exhibitionMode ? '졸업전시 체험' : signedIn?.email ?? '내 목욕 기록과 설정'}</T>
            {signupProfile?.gender ? <T size={13} color={colors.sub}>성별 {signupProfile.gender}</T> : null}
          </View>
        </Row>

        <Card style={{ marginHorizontal: 24, marginTop: 16, gap: 8 }}>
          <T w="b">계정</T>
          {guest ? <T size={13} color={colors.sub}>{exhibitionMode ? '전시 게스트로 이용 중' : '게스트로 로그인 중'}</T> : null}
          {error ? <T size={13} color={colors.warnInk}>{error}</T> : null}
          {!account && !error ? <T size={13} color={colors.sub}>계정 확인 중…</T> : null}
          {account && signedIn ? (
            <PillButton kind="outline" label={busy ? '처리 중…' : '이 기기에서 로그아웃'} disabled={busy} onPress={() => void logout()} />
          ) : account && (!exhibitionMode || !guest) ? (
            <PillButton kind="outline" label={exhibitionMode ? '게스트로 시작하기' : '로그인 · 회원가입'} onPress={() => go('/login')} />
          ) : null}
          <PillButton kind="outline" disabled={busy} label={exhibitionMode ? '일반 모드로 돌아가기' : '전시 체험 모드 시작'}
            onPress={() => void switchExperience(!exhibitionMode)} />
          {exhibitionMode ? confirmNext ? (
            <>
              <T size={13}>이전 관람객의 전시 후기·기록·취향을 이 기기에서 지우고 첫 화면으로 돌아갈까요?</T>
              <Row wrap>
                <PillButton kind="outline" label="취소" disabled={busy} onPress={() => setConfirmNext(false)} />
                <PillButton label={busy ? '처리 중…' : '새 체험 시작'} disabled={busy} onPress={() => void logout()} />
              </Row>
            </>
          ) : (
            <PillButton kind="outline" label="다음 관람객 시작" disabled={busy || !account} onPress={() => setConfirmNext(true)} />
          ) : guest ? (
            <PillButton kind="outline" label={busy ? '처리 중…' : '게스트 로그아웃'} disabled={busy} onPress={confirmGuestLogout} />
          ) : null}
        </Card>

        <Pressable onPress={() => go('/year-end')} style={{ marginHorizontal: 24, marginTop: 10, padding: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <T w="b" size={14} color={colors.white}>연말 결산 예시</T>
            <T size={12} color="#B8B8B8">올해 나는 어떤 목욕을 했을까?</T>
          </View>
          <Feather name="chevron-right" size={18} color={colors.white} />
        </Pressable>

        <View style={{ marginHorizontal: 24, marginTop: 16, gap: 8 }}>
          <PillButton kind="outline" label="내 목욕바구니" onPress={() => go('/checklist')} />
          <PillButton kind="outline" label="내 아카이브 보기" onPress={() => go('/calendar')} />
          <PillButton kind="outline" label="취향 수정" onPress={() => go({ pathname: '/onboarding', params: { edit: '1' } })} />
        </View>

        {!exhibitionMode ? <View style={{ marginHorizontal: 24, marginTop: 16, gap: 6 }}>
          <Pressable onPress={() => go('/owner')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, backgroundColor: colors.white }}>
            <T w="m" size={14}>사장님 모드로 보기</T><Feather name="chevron-right" size={18} color={colors.sub} />
          </Pressable>
          {__DEV__ ? <PillButton kind="outline" label="온보딩 다시 보기 (개발용)"
            onPress={() => router.dismissTo('/')} /> : null}
          <Pressable onPress={() => go('/screens')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, backgroundColor: colors.white }}>
            <T w="m" size={14}>전체 화면 목록 (개발용)</T><Feather name="chevron-right" size={18} color={colors.sub} />
          </Pressable>
        </View> : null}
      </Screen>
      <BottomNav active="profile" />
    </View>
  );
}
