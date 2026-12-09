import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import { ensureUser, supabase, supabaseReady, waitForGuestSignIn } from './supabase';
import { exhibitionMode } from './exhibitionStorage';

const LINK_KEY = 'ppodeuk.pending-email.v1';

export async function currentAccount(client = supabase): Promise<User | null> {
  if (!supabaseReady) return null;
  const { data, error } = await client.auth.getSession();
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
  if (exhibitionMode) throw new Error('전시용 앱에서는 게스트로 로그인해 주세요.');
  await checkAccountSwitch();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

type SignupProfile = { nickname: string; gender: 'male' | 'female' };

export function getSignupProfile(user: User) {
  const profile = user.user_metadata.ppodeuk_profile;
  const nickname = typeof profile?.nickname === 'string' ? profile.nickname.trim() : '';
  const gender = profile?.gender === 'male' ? '남' : profile?.gender === 'female' ? '여' : undefined;
  return { nickname, gender };
}

export async function signUp(email: string, password: string, profile: SignupProfile) {
  if (exhibitionMode) throw new Error('전시용 앱에서는 게스트로 로그인해 주세요.');
  await checkAccountSwitch();
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { ppodeuk_profile: profile } },
  });
  if (error) throw error;
  return Boolean(data.session);
}

export async function requestEmailLink(user: User, email: string) {
  if (exhibitionMode) throw new Error('전시용 게스트는 이메일에 연결할 수 없어요.');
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
  const client = supabase;
  await waitForGuestSignIn(client);
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export async function startGuestSession() {
  const client = supabase;
  const id = await ensureUser(client);
  const user = await currentAccount(client);
  if (client !== supabase || !user || user.id !== id) throw new Error('로그인 세션을 확인하지 못했어요. 다시 시도해 주세요.');
  if (exhibitionMode && !user.is_anonymous) throw new Error('전시용 게스트 계정이 필요해요.');
}

export function accountError(error: unknown) {
  const code = typeof error === 'object' && error && 'code' in error ? error.code : undefined;
  switch (code) {
    case 'anonymous_provider_disabled': return '이 서버에서 게스트 로그인이 꺼져 있어요. 운영자에게 알려 주세요.';
    case 'invalid_credentials': return '이메일과 비밀번호를 확인해 주세요.';
    case 'email_not_confirmed': return '받은 이메일에서 확인 링크를 먼저 눌러 주세요.';
    case 'email_address_not_authorized':
      return '현재 이 주소로는 인증 메일을 보낼 수 없어요. 프로젝트 팀 이메일을 사용하거나 운영자에게 문의해 주세요.';
    case 'over_email_send_rate_limit':
      return '인증 메일 발송 한도에 도달했어요. 기존 인증 메일을 확인하거나 잠시 후 다시 시도해 주세요.';
    case 'signup_disabled':
      return '현재 새 계정 가입이 중지되어 있어요. 운영자에게 문의해 주세요.';
    case 'otp_expired':
      return '이메일 인증 링크가 만료됐어요. 인증 메일을 다시 보내 주세요.';
    case 'email_exists':
    case 'user_already_exists': return '이미 가입된 이메일이에요. 다른 이메일을 입력하거나 기존 계정으로 로그인해 주세요.';
    case 'weak_password': return '비밀번호 요건을 충족하지 못했어요. 더 긴 비밀번호를 사용해 주세요.';
    case 'over_request_rate_limit': return '시도가 너무 잦아요. 잠시 후 다시 시도해 주세요.';
  }
  if (error instanceof Error && !code && /[가-힣]/.test(error.message)) return error.message;
  return '계정 요청을 완료하지 못했어요. 연결 상태를 확인한 뒤 다시 시도해 주세요.';
}
