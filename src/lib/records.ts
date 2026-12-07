import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ensureUser, supabase } from './supabase';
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

const pad = (n: number) => String(n).padStart(2, '0');
// 폰 기준 오늘 날짜 (서버 시간대와 상관없이)
export const todayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export const todayLabel = (d = new Date()) => `${pad(d.getMonth() + 1)}.${pad(d.getDate())} (${WEEK[d.getDay()]})`;

export async function saveRecord(r: NewRecord): Promise<RecordRow> {
  await ensureUser();
  const { data, error } = await supabase
    .from('records')
    .insert({ ...r, recorded_on: r.recorded_on ?? todayStr() })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as RecordRow;
}

async function fetchRange(from: string, to: string): Promise<RecordRow[]> {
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

export const fetchMonth = (y: number, m: number) => // m: 1~12
  fetchRange(`${y}-${pad(m)}-01`, m === 12 ? `${y + 1}-01-01` : `${y}-${pad(m + 1)}-01`);
export const fetchYear = (y: number) => fetchRange(`${y}-01-01`, `${y + 1}-01-01`);

// 화면에 들어올 때마다 다시 불러오는 훅
export function useRecords(loader: () => Promise<RecordRow[]>, deps: unknown[]) {
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setLoading(true);
      loader()
        .then((r) => { if (alive) { setRows(r); setError(null); } })
        .catch((e: Error) => { if (alive) setError(e.message); })
        .finally(() => { if (alive) setLoading(false); });
      return () => { alive = false; };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps),
  );
  return { rows, loading, error };
}
