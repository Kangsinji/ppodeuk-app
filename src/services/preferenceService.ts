import type { User } from '@supabase/supabase-js';

import { supabase } from '../lib/supabase';

const preferenceKey = 'ppodeuk_bath_preferences';
const completionKey = 'ppodeuk_preferences_completed';

export function getSavedPreferences(user: User | null | undefined): string[] | null {
  const value: unknown = user?.user_metadata[preferenceKey];
  if (!Array.isArray(value)) {
    return user && !user.is_anonymous && user.user_metadata[completionKey] === true ? [] : null;
  }
  return [...new Set(value.filter((item): item is string => typeof item === 'string'))];
}

export async function savePreferences(userId: string, preferences: string[]) {
  const client = supabase;
  const { data, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (client !== supabase || data.session?.user.id !== userId) throw new Error('로그인 세션이 변경됐어요.');

  const { error } = await client.auth.updateUser({
    data: { [preferenceKey]: preferences, ...(data.session.user.is_anonymous ? {} : { [completionKey]: true }) },
  });
  if (error) throw error;
}
