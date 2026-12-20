import type { User } from '@supabase/supabase-js';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import Button from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { colors, radius } from '../../theme/tokens';

export default function PreferenceSignIn({ onSignIn }: { onSignIn: (user: User) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit() {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const credentials = { email: email.trim(), password };
      const { data, error } = register
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (data.session) {
        onSignIn(data.session.user);
        return;
      }
      setRegister(false);
      setPassword('');
      setMessage('가입 확인 메일의 링크를 연 뒤 아래에서 로그인해 주세요.');
    } catch {
      setMessage(register
        ? '가입하지 못했어요. 이메일과 비밀번호를 확인하고 다시 시도해 주세요.'
        : '로그인하지 못했어요. 계정 정보와 이메일 인증 상태를 확인해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.form}>
      <Text style={styles.heading}>취향을 저장하려면 로그인해 주세요</Text>
      <TextInput
        accessibilityLabel="이메일"
        autoCapitalize="none"
        autoComplete="email"
        editable={!busy}
        keyboardType="email-address"
        onChangeText={setEmail}
        placeholder="이메일"
        style={styles.input}
        value={email}
      />
      <TextInput
        accessibilityLabel="비밀번호"
        autoComplete={register ? 'new-password' : 'current-password'}
        editable={!busy}
        onChangeText={setPassword}
        placeholder="비밀번호"
        secureTextEntry
        style={styles.input}
        value={password}
      />
      {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}
      <Button title={register ? '회원가입' : '로그인'} onPress={submit} disabled={!email.trim() || !password} loading={busy} />
      <Button
        title={register ? '이미 계정이 있어요' : '새 계정 만들기'}
        variant="outline"
        disabled={busy}
        onPress={() => {
          setRegister(!register);
          setMessage('');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10, padding: 16, backgroundColor: colors.surface, borderRadius: radius.card },
  heading: { color: colors.text, fontWeight: '700', fontSize: 16 },
  input: { minHeight: 46, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, color: colors.text },
  message: { color: colors.textSecondary, fontSize: 13 },
});
