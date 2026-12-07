import type { User } from '@supabase/supabase-js';

import { supabase } from '../lib/supabase';

const preferenceKey = 'ppodeuk_bath_preferences';

export function getSavedPreferences(user: User | null | undefined): string[] | null {
  const value: unknown = user?.user_metadata[preferenceKey];
  if (!Array.isArray(value)) return null;
  return [...new Set(value.filter((item): item is string => typeof item === 'string'))];
}

export async function savePreferences(userId: string, preferences: string[]) {
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (data.session?.user.id !== userId) throw new Error('로그인 세션이 변경됐어요.');

  const { error } = await supabase.auth.updateUser({
    data: { [preferenceKey]: preferences },
  });
  if (error) throw error;
}
