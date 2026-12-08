import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAuthError } from '@supabase/supabase-js';
import type { User } from '@supabase/supabase-js';
import { currentAccount } from './account';
import { ensureUser, supabase, supabaseReady } from './supabase';
import type { Cat } from '@/data/records';

// DB의 records 한 줄
export type RecordRow = {
  id: string;
  category: Cat;
  mood: number; // 0 별로 ~ 4 최고
  title: string;
  memo: string | null;
  bath_name: string | null;
  bath_id?: string | null;
  keywords: string[];
  items: string[];
  water_temp: number | null;
  minutes: number | null;
  is_public: boolean;
  recorded_on: string; // 'YYYY-MM-DD'
  created_at: string;
};

export type NewRecord = Omit<RecordRow, 'id' | 'created_at' | 'recorded_on'> & { recorded_on?: string };

const pad = (n: number) => String(n).padStart(2, '0');
// 폰 기준 오늘 날짜 (서버 시간대와 상관없이)
export const todayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export const todayLabel = (d = new Date()) => `${pad(d.getMonth() + 1)}.${pad(d.getDate())} (${WEEK[d.getDay()]})`;

const LOCAL_KEY = 'ppodeuk.records.v1';
let pendingLocalWrite = Promise.resolve();

export const isLocalRecord = (id: string) => id.startsWith('local-');

const accountStorageKey = (userId: string) => `${LOCAL_KEY}.${userId}`;

async function readStoredRecords(key: string): Promise<RecordRow[]> {
  const data = await AsyncStorage.getItem(key);
  return data ? JSON.parse(data) as RecordRow[] : [];
}

async function readLocalRecords(user: User | null): Promise<RecordRow[]> {
  if (!user) return readStoredRecords(LOCAL_KEY);
  const accountRows = readStoredRecords(accountStorageKey(user.id));
  if (!user.is_anonymous) return accountRows;
  const [rows, guestRows] = await Promise.all([accountRows, readStoredRecords(LOCAL_KEY)]);
  return [...rows, ...guestRows];
}

async function saveLocalRecord(values: NewRecord & { recorded_on: string }, key: string): Promise<RecordRow> {
  const row = {
    ...values,
    id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    created_at: new Date().toISOString(),
  };
  const write = pendingLocalWrite.then(async () => {
    const rows = await readStoredRecords(key);
    await AsyncStorage.setItem(key, JSON.stringify([row, ...rows]));
  });
  pendingLocalWrite = write.catch(() => {});
  await write;
  return row;
}

export async function saveRecord(record: NewRecord): Promise<RecordRow> {
  const values = { ...record, recorded_on: record.recorded_on ?? todayStr() };
  if (!supabaseReady) return saveLocalRecord(values, LOCAL_KEY);

  let userId: string;
  try {
    userId = await ensureUser();
  } catch (error) {
    if (isAuthError(error) && error.code === 'anonymous_provider_disabled') {
      return saveLocalRecord(values, LOCAL_KEY);
    }
    throw error;
  }

  const { bath_id, ...recordValues } = values;
  const payload = { ...recordValues, user_id: userId };
  const insertValues = bath_id ? { ...payload, bath_id } : payload;
  let result = await supabase.from('records').insert(insertValues).select().single();
  if (bath_id && result.error?.code === 'PGRST204' && result.error.message.includes('bath_id')) {
    result = await supabase.from('records').insert(payload).select().single();
  }
  if (result.error?.code === 'PGRST205') return saveLocalRecord(values, accountStorageKey(userId));
  if (result.error) throw new Error(result.error.message);
  return result.data as RecordRow;
}

export async function fetchRecord(id: string): Promise<RecordRow | null> {
  const user = await currentAccount();
  if (isLocalRecord(id)) return (await readLocalRecords(user)).find((row) => row.id === id) ?? null;
  if (!user) return null;
  const { data, error } = await supabase.from('records').select('*').eq('user_id', user.id).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as RecordRow | null;
}

async function fetchRange(from: string, to: string): Promise<RecordRow[]> {
  const user = await currentAccount();
  const local = (await readLocalRecords(user))
    .filter((row) => row.recorded_on >= from && row.recorded_on < to);
  if (!user) return local.sort(newestFirst);

  const { data, error } = await supabase
    .from('records')
    .select('*')
    .eq('user_id', user.id)
    .gte('recorded_on', from)
    .lt('recorded_on', to)
    .order('recorded_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error && error.code !== 'PGRST205') throw new Error(error.message);
  return [...local, ...((data ?? []) as RecordRow[])].sort(newestFirst);
}

const newestFirst = (a: RecordRow, b: RecordRow) =>
  b.recorded_on.localeCompare(a.recorded_on) || b.created_at.localeCompare(a.created_at);

export const fetchMonth = (y: number, m: number) =>
  fetchRange(`${y}-${pad(m)}-01`, m === 12 ? `${y + 1}-01-01` : `${y}-${pad(m + 1)}-01`);
export const fetchYear = (y: number) => fetchRange(`${y}-01-01`, `${y + 1}-01-01`);

export function useRecordQuery<T>(loader: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    loader: () => Promise<T>; attempt: number; data: T | null; error: boolean;
  } | null>(null);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setResult(null);
      loader()
        .then((data) => { if (active) setResult({ loader, attempt, data, error: false }); })
        .catch(() => { if (active) setResult({ loader, attempt, data: null, error: true }); });
      return () => { active = false; };
    }, [loader, attempt]),
  );
  const current = result?.loader === loader && result.attempt === attempt ? result : null;
  return {
    data: current?.data ?? null,
    loading: !current,
    error: current?.error ?? false,
    retry: () => setAttempt((count) => count + 1),
  };
}
