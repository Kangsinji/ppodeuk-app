import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { exhibitionMode, onExhibitionModeChange } from './exhibitionStorage';

// 주소와 키는 프로젝트 맨 위 폴더의 .env.local 파일에서 읽어요
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export const supabaseReady = url.startsWith('https://') && key.length > 20;

const createSessionClient = (exhibition: boolean) => createClient(supabaseReady ? url : 'https://placeholder.supabase.co', supabaseReady ? key : 'placeholder-key', {
  auth: {
    ...(Platform.OS === 'web' ? {} : { storage: AsyncStorage }),
    ...(exhibition ? { storageKey: 'ppodeuk-exhibition-auth' } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

const standardClient = createSessionClient(false);
let exhibitionClient = exhibitionMode ? createSessionClient(true) : undefined;
export let supabase = exhibitionClient ?? standardClient;

onExhibitionModeChange((enabled) => {
  const previous = supabase;
  supabase = enabled ? (exhibitionClient ??= createSessionClient(true)) : standardClient;
  if (!supabaseReady) return;
  void previous.auth.stopAutoRefresh();
  if (Platform.OS === 'web' || AppState.currentState === 'active') void supabase.auth.startAutoRefresh();
});

// 앱이 화면에 떠 있을 때만 로그인 토큰을 자동으로 갱신해요
if (Platform.OS !== 'web') AppState.addEventListener('change', (state) => {
  if (!supabaseReady) return;
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

// 게스트는 첫 기록 조회 또는 저장 때 익명 세션을 만들어요.
const pendingSignIns = new Map<typeof standardClient, Promise<string>>();

export function ensureUser(client = supabase): Promise<string> {
  const existing = pendingSignIns.get(client);
  if (existing) return existing;
  const pending = getOrCreateUser(client).finally(() => { pendingSignIns.delete(client); });
  pendingSignIns.set(client, pending);
  return pending;
}

async function getOrCreateUser(client: typeof standardClient): Promise<string> {
  if (!supabaseReady) throw new Error('Supabase 주소와 키를 확인해 주세요.');
  const { data, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (data.session?.user.id && data.session.access_token) return data.session.user.id;
  const { data: anon, error } = await client.auth.signInAnonymously();
  if (error) throw error;
  if (!anon.user?.id || !anon.session?.access_token || anon.session.user.id !== anon.user.id || !anon.user.is_anonymous) {
    throw new Error('게스트 로그인 세션을 확인하지 못했어요.');
  }
  return anon.user.id;
}

export async function waitForGuestSignIn(client = supabase) {
  await pendingSignIns.get(client)?.catch(() => {});
}
