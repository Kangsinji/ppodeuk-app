import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAuthError } from '@supabase/supabase-js';
import type { User } from '@supabase/supabase-js';
import { currentAccount } from './account';
import { ensureUser, supabase, supabaseReady } from './supabase';
import { exhibitionMode, experienceKey } from './exhibitionStorage';
import { trackExperienceWrite } from './experienceWrites';
import { prepareReviewPhoto } from './reviewPhoto';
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
  photo_path?: string | null;
  recorded_on: string; // 'YYYY-MM-DD'
  created_at: string;
};

export type NewRecord = Omit<RecordRow, 'id' | 'created_at' | 'recorded_on' | 'photo_path'> & { recorded_on?: string };
type RecordChanges = Partial<Pick<RecordRow, 'mood' | 'memo' | 'title' | 'keywords' | 'items' | 'water_temp' | 'minutes'>>;

const pad = (n: number) => String(n).padStart(2, '0');
// 폰 기준 오늘 날짜 (서버 시간대와 상관없이)
export const todayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseRecordDate(value: string | undefined): Date | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T12:00:00`);
  return todayStr(date) === value ? date : undefined;
}

export function recordDateError(value?: string): string | undefined {
  if (value === undefined) return undefined;
  if (!parseRecordDate(value)) return '기록할 날짜가 올바르지 않아요.';
  if (value > todayStr()) return '미래 날짜에는 기록할 수 없어요.';
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export const todayLabel = (d = new Date()) => `${pad(d.getMonth() + 1)}.${pad(d.getDate())} (${WEEK[d.getDay()]})`;

const LOCAL_KEY = 'ppodeuk.records.v1';
const EXHIBITION_KEY = experienceKey(LOCAL_KEY, true);
const PHOTO_BUCKET = 'record-photos';
let pendingLocalWrite = Promise.resolve();

export const isLocalRecord = (id: string) => id.startsWith('local-');

const accountStorageKey = (userId: string) => `${LOCAL_KEY}.${userId}`;
const exhibitionRecordKey = (userId: string) => `${EXHIBITION_KEY}.${userId}`;

async function getExhibitionRecordKey() {
  const user = await currentAccount();
  if (!user?.is_anonymous) throw new Error('전시 기록을 쓰려면 게스트로 로그인해 주세요.');
  return exhibitionRecordKey(user.id);
}

async function readStoredRecords(key: string): Promise<RecordRow[]> {
  const data = await AsyncStorage.getItem(key);
  return data ? JSON.parse(data) as RecordRow[] : [];
}

async function readLocalRecords(user: User | null): Promise<RecordRow[]> {
  return readStoredRecords(user ? accountStorageKey(user.id) : LOCAL_KEY);
}

function queueLocalWrite(task: () => Promise<void>): Promise<void> {
  const write = pendingLocalWrite.then(task);
  pendingLocalWrite = write.catch(() => {});
  return write;
}

async function saveLocalRecord(values: NewRecord & { recorded_on: string }, key: string): Promise<RecordRow> {
  const row = {
    ...values,
    id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    created_at: new Date().toISOString(),
  };
  await queueLocalWrite(async () => {
    const rows = await readStoredRecords(key);
    await AsyncStorage.setItem(key, JSON.stringify([row, ...rows]));
  });
  return row;
}

export function saveRecord(record: NewRecord) {
  return trackExperienceWrite(() => insertRecord(record));
}

async function insertRecord(record: NewRecord): Promise<RecordRow> {
  const dateError = recordDateError(record.recorded_on);
  if (dateError) throw new Error(dateError);
  const values = { ...record, recorded_on: record.recorded_on ?? todayStr() };
  if (exhibitionMode) return saveLocalRecord({ ...values, is_public: false }, await getExhibitionRecordKey());
  if (!supabaseReady) return saveLocalRecord(values, LOCAL_KEY);
  const client = supabase;

  let userId: string;
  try {
    userId = await ensureUser(client);
  } catch (error) {
    if (isAuthError(error) && error.code === 'anonymous_provider_disabled') {
      return saveLocalRecord(values, LOCAL_KEY);
    }
    throw error;
  }

  const { bath_id, ...recordValues } = values;
  const payload = { ...recordValues, user_id: userId };
  const insertValues = bath_id ? { ...payload, bath_id } : payload;
  let result = await client.from('records').insert(insertValues).select().single();
  if (bath_id && result.error?.code === 'PGRST204' && result.error.message.includes('bath_id')) {
    result = await client.from('records').insert(payload).select().single();
  }
  if (result.error?.code === 'PGRST205') {
    const account = await currentAccount(client);
    if (account?.id === userId && account.is_anonymous) return saveLocalRecord(values, accountStorageKey(userId));
  }
  if (result.error) throw new Error(result.error.message);
  return result.data as RecordRow;
}

function changeLocalRecord(key: string, id: string, changes?: RecordChanges): Promise<void> {
  return queueLocalWrite(async () => {
    const rows = await readStoredRecords(key);
    const index = rows.findIndex((row) => row.id === id);
    if (index === -1) throw new Error('이 기록을 찾을 수 없어요.');
    if (changes) rows[index] = { ...rows[index], ...changes };
    else rows.splice(index, 1);
    await AsyncStorage.setItem(key, JSON.stringify(rows));
  });
}

export function updateRecord(record: RecordRow, changes: RecordChanges) {
  return trackExperienceWrite(() => applyRecordChanges(record, changes));
}

async function applyRecordChanges(record: RecordRow, changes: RecordChanges): Promise<void> {
  // Send only edited fields so changes to other fields made on another device are preserved.
  const edited = Object.entries(changes).filter(([key, value]) =>
    JSON.stringify(value) !== JSON.stringify(record[key as keyof RecordChanges]));
  if (!edited.length) return;
  const patch: RecordChanges = Object.fromEntries(edited);
  if (exhibitionMode) return changeLocalRecord(await getExhibitionRecordKey(), record.id, patch);
  const client = supabase;
  const user = await currentAccount(client);
  if (isLocalRecord(record.id)) return changeLocalRecord(user ? accountStorageKey(user.id) : LOCAL_KEY, record.id, patch);
  if (!user) throw new Error('로그인한 뒤 다시 시도해 주세요.');
  const { data, error } = await client.from('records').update(patch)
    .eq('id', record.id).eq('user_id', user.id).select('id').maybeSingle();
  if (error || !data) throw new Error(error?.message ?? '이 기록을 찾을 수 없어요.');
}

export function deleteRecord(id: string, photoPath?: string | null) {
  return trackExperienceWrite(() => removeRecord(id, photoPath));
}

async function removeRecord(id: string, photoPath?: string | null): Promise<void> {
  if (exhibitionMode) return changeLocalRecord(await getExhibitionRecordKey(), id);
  const client = supabase;
  const user = await currentAccount(client);
  if (isLocalRecord(id)) return changeLocalRecord(user ? accountStorageKey(user.id) : LOCAL_KEY, id);
  if (!user) throw new Error('로그인한 뒤 다시 시도해 주세요.');
  if (!user.is_anonymous && photoPath === recordPhotoPath(user.id, id)) {
    const { error } = await client.storage.from(PHOTO_BUCKET).remove([photoPath]);
    if (error) throw error;
  }
  const { data, error } = await client.from('records').delete()
    .eq('id', id).eq('user_id', user.id).select('id').maybeSingle();
  if (error || !data) throw new Error(error?.message ?? '이 기록을 찾을 수 없어요.');
}

const recordPhotoPath = (userId: string, recordId: string) => `${userId}/${recordId}.jpg`;

export async function getRecordPhoto(record: RecordRow, userId: string) {
  const client = supabase;
  const user = await currentAccount(client);
  if (!user || user.is_anonymous || user.id !== userId) throw new Error('로그인 상태가 변경됐어요.');
  if (!record.photo_path || record.photo_path !== recordPhotoPath(user.id, record.id)) return null;
  const { data, error } = await client.storage.from(PHOTO_BUCKET).createSignedUrl(record.photo_path, 300);
  if (error) throw error;
  return data.signedUrl;
}

export function saveRecordPhoto(id: string, userId: string, base64: string) {
  return trackExperienceWrite(async () => {
    const client = supabase;
    const user = await currentAccount(client);
    if (!user || user.is_anonymous || user.id !== userId || isLocalRecord(id)) throw new Error('로그인 상태 또는 기록을 확인해 주세요.');
    const path = recordPhotoPath(user.id, id);
    const bytes = prepareReviewPhoto(base64);
    const upload = await client.storage.from(PHOTO_BUCKET).upload(path, bytes.buffer, { contentType: 'image/jpeg', upsert: true });
    if (upload.error) throw upload.error;
    const { data, error } = await client.from('records').update({ photo_path: path })
      .eq('id', id).eq('user_id', user.id).select('id').maybeSingle();
    if (error || !data) throw new Error('기록과 사진을 연결하지 못했어요.');
  });
}

export async function fetchRecord(id: string): Promise<RecordRow | null> {
  if (exhibitionMode) {
    const user = await currentAccount();
    return user?.is_anonymous ? (await readStoredRecords(exhibitionRecordKey(user.id))).find((row) => row.id === id) ?? null : null;
  }
  const client = supabase;
  const user = await currentAccount(client);
  if (isLocalRecord(id)) return (await readLocalRecords(user)).find((row) => row.id === id) ?? null;
  if (!user) return null;
  const { data, error } = await client.from('records').select('*').eq('user_id', user.id).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as RecordRow | null;
}

async function fetchRange(from: string, to: string): Promise<RecordRow[]> {
  const exhibition = exhibitionMode;
  const client = supabase;
  const user = await currentAccount(client);
  const stored = exhibition ? (user?.is_anonymous ? await readStoredRecords(exhibitionRecordKey(user.id)) : []) : await readLocalRecords(user);
  const local = stored
    .filter((row) => row.recorded_on >= from && row.recorded_on < to);
  if (exhibition || !user) return local.sort(newestFirst);

  const { data, error } = await client
    .from('records')
    .select('*')
    .eq('user_id', user.id)
    .gte('recorded_on', from)
    .lt('recorded_on', to)
    .order('recorded_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error && (!user.is_anonymous || error.code !== 'PGRST205')) throw new Error(error.message);
  return [...local, ...((data ?? []) as RecordRow[])].sort(newestFirst);
}

export async function clearGuestLocalRecords(userId: string) {
  await pendingLocalWrite;
  await AsyncStorage.multiRemove([accountStorageKey(userId), exhibitionRecordKey(userId)]);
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
