import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import { supabase, supabaseReady } from './supabase';

const LINK_KEY = 'ppodeuk.pending-email.v1';

export async function currentAccount(): Promise<User | null> {
  if (!supabaseReady) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.user ?? null;
}

export async function pendingEmail(user: User | null): Promise<string | undefined> {
  if (!user) return undefined;
  const stored = await AsyncStorage.getItem(`${LINK_KEY}.${user.id}`);
  return user.new_email || stored || undefined;
}

async function checkAccountSwitch() {
  const user = await currentAccount();
  if (await pendingEmail(user)) throw new Error('먼저 진행 중인 이메일 연결을 마쳐 주세요.');
  if (user?.is_anonymous) {
    const { data, error } = await supabase.from('records').select('id').eq('user_id', user.id).limit(1);
    if (error) throw error;
    if (data?.length) {
      throw new Error('게스트 기록을 보관하려면 먼저 새 이메일을 연결해 주세요. 기존 계정과의 기록 합치기는 아직 지원되지 않아요.');
    }
  }
}

export async function signIn(email: string, password: string) {
  await checkAccountSwitch();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUp(email: string, password: string) {
  await checkAccountSwitch();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return Boolean(data.session);
}

export async function requestEmailLink(user: User, email: string) {
  const key = `${LINK_KEY}.${user.id}`;
  const previous = await AsyncStorage.getItem(key);
  await AsyncStorage.setItem(key, email);
  try {
    const { error } = await supabase.auth.updateUser({ email });
    if (error) throw error;
  } catch (error) {
    if (previous) await AsyncStorage.setItem(key, previous);
    else await AsyncStorage.removeItem(key);
    throw error;
  }
}

export async function finishEmailLink(email: string, password: string) {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user || data.user.email?.toLowerCase() !== email.toLowerCase() || !data.user.email_confirmed_at) {
    throw new Error('이메일 확인 링크를 먼저 누른 뒤 다시 시도해 주세요.');
  }
  const result = await supabase.auth.updateUser({ password });
  if (result.error) throw result.error;
  await AsyncStorage.removeItem(`${LINK_KEY}.${data.user.id}`);
}

export async function resendConfirmation(email: string, type: 'signup' | 'email_change') {
  const { error } = await supabase.auth.resend({ email, type });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export function accountError(error: unknown) {
  const code = typeof error === 'object' && error && 'code' in error ? error.code : undefined;
  switch (code) {
    case 'invalid_credentials': return '이메일과 비밀번호를 확인해 주세요.';
    case 'email_not_confirmed': return '받은 이메일에서 확인 링크를 먼저 눌러 주세요.';
    case 'email_exists':
    case 'user_already_exists': return '이미 가입된 이메일이에요. 다른 이메일을 입력하거나 기존 계정으로 로그인해 주세요.';
    case 'weak_password': return '비밀번호 요건을 충족하지 못했어요. 더 긴 비밀번호를 사용해 주세요.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return '시도가 너무 잦아요. 잠시 후 다시 시도해 주세요.';
  }
  if (error instanceof Error && !code && /[가-힣]/.test(error.message)) return error.message;
  return '계정 요청을 완료하지 못했어요. 연결 상태를 확인한 뒤 다시 시도해 주세요.';
}
