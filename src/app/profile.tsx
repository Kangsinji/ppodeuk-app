import { useCallback, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import type { User } from '@supabase/supabase-js';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { NicknameEditor } from '@/components/NicknameEditor';
import { Row, Screen, T, go } from '@/components/ui';
import { accountError, currentAccount, getSignupProfile, pendingEmail, signOutMember } from '@/lib/account';
import { beginGuestReset } from '@/lib/guestReset';
import { colors, radius } from '@/theme';

// 13 진심러 프로필 (마이)
export default function Profile() {
  const [account, setAccount] = useState<{ user: User | null; pending?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editingNickname, setEditingNickname] = useState(false);
  const signingOut = useRef(false);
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

  const signedIn = account?.user && !account.user.is_anonymous && !account.pending ? account.user : null;
  const signupProfile = signedIn ? getSignupProfile(signedIn) : null;
  const guest = account?.user?.is_anonymous;
  const logout = async () => {
    if (!signedIn || signingOut.current) return;
    signingOut.current = true;
    setBusy(true);
    setError('');
    try {
      await signOutMember(signedIn.id);
      if (router.canDismiss()) router.dismissAll();
      router.replace('/');
    } catch (cause) {
      setError(accountError(cause));
    } finally {
      signingOut.current = false;
      setBusy(false);
    }
  };
  function confirmGuestLogout() {
    const user = account?.user;
    if (!user?.is_anonymous) return;
    Alert.alert('체험을 종료할까요?', '체험하면서 남긴 목욕 기록, 후기, 취향 및 입장권이 모두 초기화돼요.', [
      { text: '계속 체험하기', style: 'cancel' },
      { text: '체험 종료하기', style: 'destructive', onPress: () => beginGuestReset(user.id) },
    ]);
  }
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <View style={styles.content}>
          <T w="x" size={24}>마이</T>
          <Row gap={18} style={styles.profile}>
            <Image source={require('@/assets/mascot/profile-avatar.png')} contentFit="contain" style={styles.avatar} />
            <View style={{ flex: 1, gap: 4 }}>
              <Row gap={4}>
                <T w="x" size={19} style={{ flexShrink: 1 }}>{guest ? '게스트' : signedIn ? signupProfile?.nickname || '뽀득 친구' : account ? '뽀득' : '계정 확인 중…'}</T>
                {signedIn ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="닉네임 수정" disabled={busy}
                    style={styles.editNickname} onPress={() => setEditingNickname(true)}>
                    <Feather name="edit-2" size={14} color={colors.ink} />
                  </Pressable>
                ) : null}
              </Row>
              {guest ? <T color={colors.sub} size={13}>게스트로 이용 중</T>
                : signedIn ? <T color={colors.sub} size={13}>뽀득 회원</T> : null}
            </View>
          </Row>
          <View style={styles.activity}>
            <T w="b" size={14}>내 활동</T>
            <View style={styles.menu}>
              <MenuRow icon="sliders" label="취향 수정" onPress={() => go({ pathname: '/onboarding', params: { edit: '1' } })} />
              <MenuRow icon="shopping-bag" label="내 목욕바구니" border onPress={() => go('/checklist')} />
              <MenuRow icon="star" label="관심템" border onPress={() => go('/saved-items')} />
              <MenuRow icon="message-square" label="내 후기" border onPress={() => go('/my-reviews')} />
              <MenuRow icon="heart" label="즐겨찾기" border onPress={() => go('/member-places')} />
              <MenuRow icon="book-open" label="매거진 스크랩" border onPress={() => go('/magazine-scraps')} />
            </View>
          </View>
          {account ? (
            <View style={[styles.menu, styles.account]}>
              {signedIn ? (
                <MenuRow icon="log-out" label={busy ? '처리 중…' : '이 기기에서 로그아웃'} disabled={busy} onPress={() => {
                  Alert.alert('로그아웃할까요?', '아직 저장하지 않은 변경 사항이 있다면 취소하고 먼저 저장해 주세요.', [
                    { text: '취소', style: 'cancel' },
                    { text: '로그아웃', onPress: () => void logout() },
                  ]);
                }} />
              ) : (
                <>
                  <MenuRow icon="log-in" label="로그인 · 회원가입" onPress={() => router.push({
                    pathname: '/login', params: account.user?.is_anonymous ? { from: 'profile' } : {},
                  })} />
                  {guest ? <MenuRow icon="log-out" label="게스트 로그아웃" border onPress={confirmGuestLogout} /> : null}
                </>
              )}
            </View>
          ) : null}
          {error ? <T size={13} color={colors.warnInk} style={{ marginTop: 8 }}>{error}</T> : null}
        </View>
      </Screen>
      <BottomNav active="profile" />
      {signedIn && editingNickname ? <NicknameEditor key={signedIn.id} user={signedIn}
        onCancel={() => setEditingNickname(false)} onSave={(user) => {
          setAccount((current) => current?.user?.id === user.id ? { ...current, user } : current);
          setEditingNickname(false);
        }} /> : null}
    </View>
  );
}

function MenuRow({ icon, label, onPress, border, disabled }: {
  icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void; border?: boolean; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
      onPress={onPress} style={({ pressed }) => [
        styles.row, border && styles.divider, { backgroundColor: pressed ? colors.soft : colors.white },
      ]}>
      <Feather name={icon} size={21} color={colors.ink} style={icon === 'sliders' ? { transform: [{ rotate: '90deg' }] } : undefined} />
      <T w="m" size={14} style={{ flex: 1 }}>{label}</T>
      <Feather name="chevron-right" size={20} color={colors.sub} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 64, height: 59 },
  content: { paddingHorizontal: 24, paddingTop: 24 },
  profile: { marginTop: 28, minHeight: 70 },
  editNickname: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  activity: { marginTop: 32, gap: 8 },
  menu: { borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.white },
  account: { marginTop: 22 },
  row: { minHeight: 54, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
