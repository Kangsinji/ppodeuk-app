import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { User } from '@supabase/supabase-js';
import { Card, Page, PillButton, T, TopBar } from '@/components/ui';
import { accountError, currentAccount, finishEmailLink, pendingEmail, requestEmailLink, resendConfirmation, signIn, signUp } from '@/lib/account';
import { supabaseReady } from '@/lib/supabase';
import { colors, fonts } from '@/theme';

type Mode = 'sign-in' | 'sign-up' | 'link';
type Account = { user: User | null; pending?: string };

export default function Login() {
  const { from, mode: initialMode } = useLocalSearchParams<{ from?: string; mode?: string }>();
  const fromWelcome = from === 'welcome';
  const [mode, setMode] = useState<Mode>(initialMode === 'link' ? 'link' : 'sign-in');
  const [account, setAccount] = useState<Account | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [changingEmail, setChangingEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const finish = useCallback(() => router.dismissTo(fromWelcome ? '/onboarding' : '/profile'), [fromWelcome]);

  useEffect(() => {
    let active = true;
    async function load() {
      const user = await currentAccount();
      const pending = await pendingEmail(user);
      if (!active) return;
      setAccount({ user, pending });
      if (pending) setMode('link');
      else if (user && !user.is_anonymous) finish();
    }
    void load().catch(() => {
      if (active) setError('계정 상태를 불러오지 못했어요.');
    });
    return () => { active = false; };
  }, [attempt, finish]);

  const switchMode = (next: Mode) => {
    setError('');
    setNotice('');
    setPassword('');
    setMode(next);
  };
  const submit = async () => {
    if (!account || submitting.current) return;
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
      } else if (mode === 'sign-up') {
        if (await signUp(address, password)) finish();
        else {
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
  const title = mode === 'sign-in' ? '로그인' : mode === 'sign-up' ? '회원가입' : '게스트 기록에 이메일 연결';
  return (
    <Page>
      <TopBar title={title} onBack={() => {
        if (!submitting.current) {
          if (router.canGoBack()) router.back();
          else router.replace(fromWelcome ? '/' : '/profile');
        }
      }} />
      <View style={{ padding: 24, gap: 14 }}>
        {error ? <T size={13} color={colors.warnInk} style={{ padding: 8 }}>{error}</T> : null}
        {notice ? <T size={13} color={colors.mintDeep} style={{ padding: 8 }}>{notice}</T> : null}
        {!supabaseReady ? (
          <>
            <T>이 실행 환경에서 계정 서버가 연결되지 않았어요.</T>
            <PillButton label={fromWelcome ? '게스트로 시작' : '마이로 돌아가기'} onPress={finish} />
          </>
        ) : !account ? (
          error ? <PillButton label="계정 상태 다시 확인" onPress={() => {
            setError('');
            setAttempt((value) => value + 1);
          }} /> : <ActivityIndicator accessibilityLabel="계정 확인 중" color={colors.ink} />
        ) : (
          <>
            {linkedAddress ? (
              <Card style={{ gap: 5 }}>
                <T w="b">{linkedAddress}</T>
                <T size={13}>이메일의 확인 링크를 누른 다음 앱으로 돌아와 비밀번호를 설정해 주세요.</T>
              </Card>
            ) : (
              <>
                {mode === 'link' ? <T size={13}>지금의 게스트 기록을 같은 계정에 그대로 보관해요.</T> : null}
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
            {!account.pending ? (
              mode === 'sign-in' ? (
                <PillButton kind="outline" disabled={busy} label={guest ? '게스트 기록에 이메일 연결' : '새 계정 만들기'}
                  onPress={() => switchMode(guest ? 'link' : 'sign-up')} />
              ) : <PillButton kind="ghost" disabled={busy} label="로그인 화면으로" onPress={() => switchMode('sign-in')} />
            ) : null}
            {fromWelcome ? <PillButton kind="ghost" disabled={busy} label="게스트로 시작" onPress={finish} /> : null}
          </>
        )}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: 14,
    paddingHorizontal: 14, backgroundColor: colors.white, color: colors.ink, fontFamily: fonts.r, fontSize: 16,
  },
});
