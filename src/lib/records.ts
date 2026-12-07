import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  keywords: string[];
  items: string[];
  water_temp: number | null;
  minutes: number | null;
  is_public: boolean;
  recorded_on: string; // 'YYYY-MM-DD'
  created_at: string;
};

export type NewRecord = Omit<RecordRow, 'id' | 'created_at' | 'recorded_on'> & { recorded_on?: string };
export type RecordChanges = Partial<Pick<RecordRow, 'title' | 'mood' | 'memo' | 'keywords' | 'items' | 'water_temp' | 'minutes'>>;

const pad = (n: number) => String(n).padStart(2, '0');
// 폰 기준 오늘 날짜 (서버 시간대와 상관없이)
export const todayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export const todayLabel = (d = new Date()) => `${pad(d.getMonth() + 1)}.${pad(d.getDate())} (${WEEK[d.getDay()]})`;

const LOCAL_KEY = 'ppodeuk.records.v1';
export const recordsAreLocal = !supabaseReady;
let pendingLocalWrite = Promise.resolve();

async function readLocalRecords(): Promise<RecordRow[]> {
  const data = await AsyncStorage.getItem(LOCAL_KEY);
  return data ? JSON.parse(data) as RecordRow[] : [];
}

function writeLocalRecords<T>(mutate: (rows: RecordRow[]) => { rows: RecordRow[]; result: T }): Promise<T> {
  const write = pendingLocalWrite.then(async () => {
    const current = await readLocalRecords();
    const { rows, result } = mutate(current);
    if (rows !== current) await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
    return result;
  });
  pendingLocalWrite = write.then(() => undefined, () => undefined);
  return write;
}

export async function saveRecord(record: NewRecord): Promise<RecordRow> {
  const values = { ...record, recorded_on: record.recorded_on ?? todayStr() };
  if (recordsAreLocal) {
    const row = {
      ...values,
      id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
      created_at: new Date().toISOString(),
    };
    return writeLocalRecords((rows) => ({ rows: [row, ...rows], result: row }));
  }
  await ensureUser();
  const { data, error } = await supabase.from('records').insert(values).select().single();
  if (error) throw new Error(error.message);
  return data as RecordRow;
}

export async function updateRecord(id: string, changes: RecordChanges): Promise<RecordRow | null> {
  if (recordsAreLocal) {
    return writeLocalRecords((rows) => {
      const current = rows.find((row) => row.id === id);
      if (!current) return { rows, result: null };
      const updated = { ...current, ...changes };
      return { rows: rows.map((row) => row.id === id ? updated : row), result: updated };
    });
  }
  const userId = await ensureUser();
  const { data, error } = await supabase.from('records')
    .update(changes).eq('id', id).eq('user_id', userId).select().maybeSingle();
  if (error) throw new Error(error.message);
  return data as RecordRow | null;
}

export async function deleteRecord(id: string): Promise<void> {
  if (recordsAreLocal) {
    await writeLocalRecords((rows) => ({
      rows: rows.some((row) => row.id === id) ? rows.filter((row) => row.id !== id) : rows,
      result: undefined,
    }));
    return;
  }
  const userId = await ensureUser();
  const { error } = await supabase.from('records').delete().eq('id', id).eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function fetchRecord(id: string): Promise<RecordRow | null> {
  if (recordsAreLocal) return (await readLocalRecords()).find((row) => row.id === id) ?? null;
  await ensureUser();
  const { data, error } = await supabase.from('records').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as RecordRow | null;
}

async function fetchRange(from: string, to: string): Promise<RecordRow[]> {
  if (recordsAreLocal) {
    return (await readLocalRecords())
      .filter((row) => row.recorded_on >= from && row.recorded_on < to)
      .sort((a, b) => b.recorded_on.localeCompare(a.recorded_on) || b.created_at.localeCompare(a.created_at));
  }
  await ensureUser();
  const { data, error } = await supabase
    .from('records')
    .select('*')
    .gte('recorded_on', from)
    .lt('recorded_on', to)
    .order('recorded_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as RecordRow[];
}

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
