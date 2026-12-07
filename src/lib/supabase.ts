import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// 주소와 키는 프로젝트 맨 위 폴더의 .env.local 파일에서 읽어요
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export const supabaseReady = url.startsWith('https://') && key.length > 20;

export const supabase = createClient(supabaseReady ? url : 'https://placeholder.supabase.co', supabaseReady ? key : 'placeholder-key', {
  auth: {
    ...(Platform.OS === 'web' ? {} : { storage: AsyncStorage }),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// 앱이 화면에 떠 있을 때만 로그인 토큰을 자동으로 갱신해요
if (Platform.OS !== 'web') AppState.addEventListener('change', (state) => {
  if (!supabaseReady) return;
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

// 게스트는 첫 기록 조회 또는 저장 때 익명 세션을 만들어요.
let pendingSignIn: Promise<string> | undefined;

export function ensureUser(): Promise<string> {
  pendingSignIn ??= getOrCreateUser().finally(() => { pendingSignIn = undefined; });
  return pendingSignIn;
}

async function getOrCreateUser(): Promise<string> {
  if (!supabaseReady) throw new Error('Supabase 주소와 키를 확인해 주세요.');
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (data.session?.user) return data.session.user.id;
  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error || !anon.user) throw new Error(`익명 로그인 실패: ${error?.message ?? '알 수 없는 오류'}`);
  return anon.user.id;
}
