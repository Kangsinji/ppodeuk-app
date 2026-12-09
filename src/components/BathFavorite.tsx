import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { PillButton, T } from '@/components/ui';
import { currentAccount } from '@/lib/account';
import { trackExperienceWrite } from '@/lib/experienceWrites';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme';

export function BathFavorite({ id, source }: { id: string; source: 'public' | 'curated' }) {
  const column = source === 'public' ? 'bath_id' : 'curated_bath_id';
  const [favorite, setFavorite] = useState<{ owner: string; saved: boolean } | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState({ column, id });
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    setFavorite(null);
    setError('');
    const client = supabase;
    void currentAccount(client).then(async (user) => {
      if (!user || user.is_anonymous) return;
      const { data, error } = await client.from('member_favorite_baths')
        .select('id').eq('user_id', user.id).eq(query.column, query.id).maybeSingle();
      if (error) throw error;
      if (active) setFavorite({ owner: user.id, saved: !!data });
    }).catch(() => { if (active) setError('즐겨찾기를 불러오지 못했어요.'); });
    return () => { active = false; };
  }, [query]));

  const toggle = async () => {
    if (!favorite || writing.current) return;
    writing.current = true;
    setBusy(true);
    setError('');
    try {
      await trackExperienceWrite(async () => {
        const client = supabase;
        const user = await currentAccount(client);
        if (!user || user.is_anonymous || user.id !== favorite.owner) throw new Error('로그인 상태가 변경됐어요.');
        const result = favorite.saved
          ? await client.from('member_favorite_baths').delete().eq('user_id', user.id).eq(column, id)
          : await client.from('member_favorite_baths').upsert({ user_id: user.id, [column]: id }, {
            onConflict: `user_id,${column}`, ignoreDuplicates: true,
          });
        if (result.error) throw result.error;
        setFavorite({ owner: user.id, saved: !favorite.saved });
      });
    } catch {
      setError('즐겨찾기 변경을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };

  return <>
    {favorite ? <PillButton kind="outline" disabled={busy} onPress={() => void toggle()}
      label={busy ? '저장 중…' : favorite.saved ? '즐겨찾기 해제' : '즐겨찾기에 저장'} /> : null}
    {error ? <T size={13} color={colors.warnInk}>{error}</T> : null}
    {error && !favorite ? <PillButton kind="ghost" label="즐겨찾기 다시 불러오기" onPress={() => setQuery({ column, id })} /> : null}
  </>;
}
