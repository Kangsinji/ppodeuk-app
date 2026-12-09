import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { User } from '@supabase/supabase-js';
import { Card, Chip, Page, PillButton, Row, T, TopBar } from '@/components/ui';
import { accountError, currentAccount, finishEmailLink, pendingEmail, requestEmailLink, resendConfirmation, signIn, signUp, startGuestSession } from '@/lib/account';
import { exhibitionMode, selectExhibitionMode } from '@/lib/exhibitionStorage';
import { supabaseReady } from '@/lib/supabase';
import { colors, fonts } from '@/theme';

type Mode = 'sign-in' | 'sign-up' | 'link';
type Account = { user: User | null; pending?: string };

export default function Login() {
  const { from, mode: initialMode } = useLocalSearchParams<{ from?: string; mode?: string }>();
  const preview = __DEV__ && from === 'preview';
  const fromStart = from === 'start';
  const fromWelcome = from === 'welcome' || preview;
  const showLogin = fromStart || fromWelcome;
  const [mode, setMode] = useState<Mode>(initialMode === 'link' ? 'link' : 'sign-in');
  const [account, setAccount] = useState<Account | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [changingEmail, setChangingEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [guestBusy, setGuestBusy] = useState(false);
  const submitting = useRef(false);
  const finish = useCallback(() => {
    router.replace({ pathname: '/onboarding', params: { from: 'auth' } });
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      const user = await currentAccount();
      const pending = await pendingEmail(user);
      if (!active) return;
      setAccount({ user, pending });
      if (pending) setMode('link');
      else if (user && !user.is_anonymous && !showLogin) finish();
    }
    void load().catch(() => {
      if (active) setError('계정 상태를 불러오지 못했어요.');
    });
    return () => { active = false; };
  }, [attempt, finish, showLogin]);

  const switchMode = (next: Mode) => {
    setError('');
    setNotice('');
    setPassword('');
    setMode(next);
  };
  async function leaveExhibition() {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await selectExhibitionMode(false);
      router.dismissTo('/');
    } catch (cause) {
      setError(accountError(cause));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  async function enterExhibition() {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await selectExhibitionMode(true);
      router.dismissTo('/');
    } catch (cause) {
      setError(accountError(cause));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  async function beginGuest() {
    if (!account || submitting.current || account.user && !account.user.is_anonymous) return;
    submitting.current = true;
    setBusy(true);
    setGuestBusy(true);
    setError('');
    setNotice('');
    try {
      await startGuestSession();
      finish();
    } catch (cause) {
      setError(accountError(cause));
    } finally {
      submitting.current = false;
      setGuestBusy(false);
      setBusy(false);
    }
  }
  const submit = async () => {
    if (!account || submitting.current) return;
    const displayName = nickname.trim();
    if (mode === 'sign-up' && (!displayName || !gender)) {
      setError(!displayName ? '닉네임을 입력해 주세요.' : '남 또는 여를 선택해 주세요.');
      return;
    }
    const pendingAddress = changingEmail ? undefined : account.pending;
    const address = (pendingAddress || email).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('이메일 주소를 확인해 주세요.');
      return;
    }
    const requestingLink = mode === 'link' && !pendingAddress;
    if (!requestingLink && (!password || (mode !== 'sign-in' && password.length < 8))) {
      setError(mode === 'sign-in' ? '비밀번호를 입력해 주세요.' : '비밀번호를 8자 이상 입력해 주세요.');
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'sign-in') {
        await signIn(address, password);
        finish();
      } else if (mode === 'sign-up' && gender) {
        if (await signUp(address, password, { nickname: displayName, gender })) finish();
        else {
          setNickname('');
          setGender(null);
          switchMode('sign-in');
          setSignupEmail(address);
          setNotice('메일의 가입 확인 링크를 누른 뒤 이 화면에서 로그인해 주세요.');
        }
      } else if (pendingAddress) {
        await finishEmailLink(address, password);
        finish();
      } else if (account.user?.is_anonymous) {
        await requestEmailLink(account.user, address);
        setAccount({ ...account, pending: address });
        setChangingEmail(false);
        setPassword('');
      }
    } catch (cause) {
      setError(accountError(cause));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const guest = account?.user?.is_anonymous;
  const linkedAddress = changingEmail ? undefined : account?.pending;
  const resendEmail = linkedAddress || (mode === 'sign-in' ? signupEmail : '');
  const resend = async () => {
    if (!resendEmail || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await resendConfirmation(resendEmail, linkedAddress ? 'email_change' : 'signup');
      setNotice('확인 링크를 다시 보냈어요.');
    } catch (cause) {
      setError(accountError(cause));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  const label = mode === 'sign-in' ? '이메일로 로그인' : mode === 'sign-up' ? '가입하기'
    : linkedAddress ? '비밀번호 설정 · 연결 완료' : '이메일 확인 링크 보내기';
  const title = exhibitionMode ? '로그인' : mode === 'sign-in' ? '로그인' : mode === 'sign-up' ? '회원가입' : '게스트 기록에 이메일 연결';
  return (
    <Page>
      <TopBar title={title} onBack={() => {
        if (!submitting.current) {
          if (showLogin || exhibitionMode) router.dismissTo('/');
          else if (router.canGoBack()) router.back();
          else router.replace('/profile');
        }
      }} />
      <View style={{ padding: 24, gap: 14 }}>
        {exhibitionMode ? <T w="b" color={colors.mintDeep}>졸업전시 체험</T> : null}
        {error ? <T size={13} color={colors.warnInk} style={{ padding: 8 }}>{error}</T> : null}
        {notice ? <T size={13} color={colors.mintDeep} style={{ padding: 8 }}>{notice}</T> : null}
        {!supabaseReady ? (
          <>
            <T>이 실행 환경에서 계정 서버가 연결되지 않았어요.</T>
            <PillButton label="돌아가기" onPress={() => {
              if (showLogin || exhibitionMode) router.dismissTo('/');
              else router.replace('/profile');
            }} />
          </>
        ) : !account ? (
          error ? <PillButton label="계정 상태 다시 확인" onPress={() => {
            setError('');
            setAttempt((value) => value + 1);
          }} /> : <ActivityIndicator accessibilityLabel="계정 확인 중" color={colors.ink} />
        ) : showLogin && account.user && !account.user.is_anonymous && !account.pending ? (
          <PillButton label="현재 계정으로 계속" onPress={finish} />
        ) : !exhibitionMode ? (
          <>
            {!guest && !account.pending && mode !== 'link' ? (
              <Row gap={8}>
                <Chip label="로그인" on={mode === 'sign-in'} onPress={() => { if (!submitting.current && mode !== 'sign-in') switchMode('sign-in'); }} />
                <Chip label="회원가입" on={mode === 'sign-up'} onPress={() => { if (!submitting.current && mode !== 'sign-up') switchMode('sign-up'); }} />
              </Row>
            ) : null}
            {linkedAddress ? (
              <Card style={{ gap: 5 }}>
                <T w="b">{linkedAddress}</T>
                <T size={13}>이메일의 확인 링크를 누른 다음 앱으로 돌아와 비밀번호를 설정해 주세요.</T>
              </Card>
            ) : (
              <>
                {mode === 'link' ? <T size={13}>지금의 게스트 기록을 같은 계정에 그대로 보관해요.</T> : null}
                {mode === 'sign-up' ? (
                  <>
                    <T w="b" size={13}>닉네임</T>
                    <TextInput accessibilityLabel="닉네임" value={nickname} onChangeText={setNickname}
                      editable={!busy} placeholder="닉네임을 입력해 주세요" style={styles.input} />
                    <T w="b" size={13}>성별</T>
                    <Row gap={8}>
                      <Chip label="남" on={gender === 'male'} onPress={() => { if (!submitting.current) setGender('male'); }} />
                      <Chip label="여" on={gender === 'female'} onPress={() => { if (!submitting.current) setGender('female'); }} />
                    </Row>
                  </>
                ) : null}
                <T w="b" size={13}>이메일</T>
                <TextInput accessibilityLabel="이메일" value={email} onChangeText={setEmail} autoCapitalize="none"
                  inputMode="email" autoComplete="email" editable={!busy} placeholder="name@example.com" style={styles.input} />
              </>
            )}
            {mode !== 'link' || linkedAddress ? (
              <>
                <T w="b" size={13}>비밀번호</T>
                <TextInput accessibilityLabel="비밀번호" value={password} onChangeText={setPassword} secureTextEntry
                  autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} editable={!busy}
                  placeholder={mode === 'sign-in' ? '비밀번호' : '8자 이상'} style={styles.input} />
              </>
            ) : null}
            <PillButton label={busy ? '처리 중…' : label} disabled={busy} onPress={() => void submit()} />
            {resendEmail ? <PillButton kind="ghost" disabled={busy} label="확인 링크 다시 보내기" onPress={() => void resend()} /> : null}
            {guest && linkedAddress ? <PillButton kind="ghost" disabled={busy} label="다른 이메일 사용" onPress={() => {
              setEmail('');
              setPassword('');
              setError('');
              setNotice('');
              setChangingEmail(true);
            }} /> : null}
            {changingEmail ? <PillButton kind="ghost" disabled={busy} label="기존 이메일로 돌아가기" onPress={() => {
              setError('');
              setChangingEmail(false);
            }} /> : null}
            {guest && !account.pending ? (
              mode === 'sign-in' ? (
                <PillButton kind="outline" disabled={busy} label="게스트 기록에 이메일 연결" onPress={() => switchMode('link')} />
              ) : <PillButton kind="ghost" disabled={busy} label="로그인 화면으로" onPress={() => switchMode('sign-in')} />
            ) : null}
          </>
        ) : null}
        {supabaseReady && account && (!account.user || account.user.is_anonymous) ? (
          <View style={{ marginTop: 10, gap: 8 }}>
            {!exhibitionMode ? <Row gap={12}>
              <View style={styles.divider} />
              <T size={13} color={colors.sub}>또는</T>
              <View style={styles.divider} />
            </Row> : null}
            <PillButton kind="outline" label={guestBusy ? '게스트 로그인 중…' : '게스트로 시작하기'}
              disabled={busy} onPress={() => void beginGuest()} />
            <T size={13} color={colors.sub} style={{ textAlign: 'center' }}>회원가입 없이 뽀득을 체험해 보세요</T>
          </View>
        ) : null}
        {exhibitionMode ? <PillButton kind="ghost" label="일반 모드로 돌아가기" disabled={busy} onPress={() => void leaveExhibition()} />
          : fromStart ? <PillButton kind="ghost" label="전시 체험 모드 시작" disabled={busy} onPress={() => void enterExhibition()} /> : null}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  divider: { flex: 1, height: 1, backgroundColor: colors.line },
  input: {
    minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: 14,
    paddingHorizontal: 14, backgroundColor: colors.white, color: colors.ink, fontFamily: fonts.r, fontSize: 16,
  },
});
