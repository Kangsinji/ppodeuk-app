import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Card, Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { useAccountUser } from '@/hooks/use-account-user';
import { useAsyncData } from '@/hooks/use-async-data';
import { currentAccount } from '@/lib/account';
import { supabase } from '@/lib/supabase';
import { bathDetailHref } from '@/services/bathDisplay';
import { colors } from '@/theme';

const PAGE_SIZE = 20;
type Visit = { id: string; source: 'public' | 'curated'; place_id: string; place_name: string; verified_at?: string };

export default function MemberPlaces() {
  const { history } = useLocalSearchParams<{ history?: string }>();
  const visits = history === '1';
  const user = useAccountUser();
  return (
    <Page>
      <TopBar title={visits ? '내 방문 인증' : '즐겨찾기'} />
      <View style={{ padding: 24, gap: 12 }}>
        {user === undefined ? <T>계정을 확인하는 중이에요.</T> : user && !user.is_anonymous
          ? <MemberPlacesList key={`${user.id}:${visits}`} userId={user.id} visits={visits} />
          : <PillButton label="로그인 · 회원가입" onPress={() => go('/login')} />}
      </View>
    </Page>
  );
}

function MemberPlacesList({ userId, visits }: { userId: string; visits: boolean }) {
  const [page, setPage] = useState(0);
  const load = useCallback(async (): Promise<Visit[]> => {
    const client = supabase;
    const user = await currentAccount(client);
    if (user?.id !== userId || user.is_anonymous) throw new Error('로그인 상태가 변경됐어요.');
    const offset = page * PAGE_SIZE;
    if (visits) {
      const { data, error } = await client.rpc('get_my_verified_visits', { p_offset: offset, p_limit: PAGE_SIZE + 1 });
      if (error) throw error;
      return data as Visit[];
    }
    const { data, error } = await client.from('member_favorite_baths')
      .select('id, bath:baths(id,name), curated:curated_baths(id,name)')
      .eq('user_id', userId).order('id', { ascending: false }).range(offset, offset + PAGE_SIZE)
      .returns<{ id: number; bath: { id: string; name: string } | null; curated: { id: string; name: string } | null }[]>();
    if (error) throw error;
    return (data ?? []).flatMap(({ id, bath, curated }) => {
      const place = bath ?? curated;
      return place ? [{ id: String(id), source: bath ? 'public' : 'curated', place_id: place.id, place_name: place.name }] : [];
    });
  }, [page, userId, visits]);
  const { data, loading, error, retry } = useAsyncData(load);
  return <>
    {loading ? <T color={colors.sub}>불러오는 중이에요.</T> : error ? <>
      <T color={colors.warnInk}>목록을 불러오지 못했어요.</T>
      <PillButton kind="outline" label="다시 시도" onPress={retry} />
    </> : data?.length ? data.slice(0, PAGE_SIZE).map((item) => (
      <Card key={item.id} onPress={() => go(bathDetailHref(item.source, item.place_id))} style={{ gap: 4 }}>
        <T w="b">{item.place_name || '목욕탕'}</T>
        {item.verified_at ? <T size={12} color={colors.sub}>{new Date(item.verified_at).toLocaleDateString('ko-KR')}</T> : null}
      </Card>
    )) : <T color={colors.sub}>{visits ? '아직 인증한 방문이 없어요.' : '아직 저장한 목욕탕이 없어요.'}</T>}
    <Row gap={8}>
      {page > 0 ? <PillButton kind="outline" label="이전" onPress={() => setPage((value) => value - 1)} /> : null}
      {data && data.length > PAGE_SIZE ? <PillButton kind="outline" label="다음" onPress={() => setPage((value) => value + 1)} /> : null}
    </Row>
  </>;
}
