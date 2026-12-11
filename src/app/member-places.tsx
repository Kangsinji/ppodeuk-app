import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Card, Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { useAccountUser } from '@/hooks/use-account-user';
import { useAsyncData } from '@/hooks/use-async-data';
import { currentAccount } from '@/lib/account';
import { supabase } from '@/lib/supabase';
import { bathDetailHref, bathSelectionHref } from '@/services/bathDisplay';
import { colors } from '@/theme';
import { BathFavoriteCard } from '@/components/BathFavorite';
import { useBathFavorites } from '@/components/BathFavoritesProvider';
import { favoriteKey } from '@/lib/favoriteBaths';

const PAGE_SIZE = 20;
type Visit = { id: string; source: 'public' | 'curated'; place_id: string; place_name: string; verified_at?: string };

export default function MemberPlaces() {
  const { history, mode, date } = useLocalSearchParams<{ history?: string; mode?: string; date?: string }>();
  const visits = history === '1';
  const user = useAccountUser();
  if (!visits) return <FavoritePlaces mode={mode} date={date} />;
  return (
    <Page>
      <TopBar title="내 방문 인증" />
      <View style={{ padding: 24, gap: 12 }}>
        {user === undefined ? <T>계정을 확인하는 중이에요.</T> : user && !user.is_anonymous
          ? <MemberPlacesList key={user.id} userId={user.id} />
          : <PillButton label="로그인 · 회원가입" onPress={() => go('/login')} />}
      </View>
    </Page>
  );
}

function FavoritePlaces({ mode, date }: { mode?: string; date?: string }) {
  const { places, loading, loadError, writeError, retry } = useBathFavorites();
  return (
    <SafeAreaView style={styles.screen}>
      <TopBar title="즐겨찾기" />
      {loading || loadError ? (
        <View style={styles.feedback}>
          <T color={colors.sub}>{loading ? '즐겨찾기를 불러오는 중이에요.' : '즐겨찾기를 불러오지 못했어요.'}</T>
          {loadError ? <PillButton kind="outline" label="다시 시도" onPress={retry} /> : null}
        </View>
      ) : (
        <FlatList
          data={places}
          keyExtractor={favoriteKey}
          contentContainerStyle={styles.list}
          ListHeaderComponent={<T size={13} color={colors.sub} style={styles.count}>저장한 장소 {places.length.toLocaleString('ko-KR')}곳</T>}
          ListEmptyComponent={<T color={colors.sub} style={styles.feedback}>아직 저장한 목욕탕이 없어요.</T>}
          renderItem={({ item }) => (
            <BathFavoriteCard place={item} style={styles.item} contentStyle={styles.itemContent}
              onPress={() => go(bathSelectionHref(item.source, item, mode, date))}>
              {item.source === 'curated' || item.category ? (
                <Row gap={8} wrap>
                  {item.source === 'curated' ? <View style={styles.badge}><T w="b" size={11} color={colors.white}>에디터 조사</T></View> : null}
                  {item.category ? <T size={13} color={colors.sub}>{item.category}</T> : null}
                </Row>
              ) : null}
              <T w="x" size={20}>{item.name}</T>
              {item.location || item.mood ? <T size={13} color={colors.body}>{[item.location, item.mood].filter(Boolean).join(' · ')}</T> : null}
            </BathFavoriteCard>
          )}
        />
      )}
      {writeError ? <T color={colors.warnInk} size={13} style={styles.feedback}>즐겨찾기 변경을 저장하지 못했어요.</T> : null}
    </SafeAreaView>
  );
}

function MemberPlacesList({ userId }: { userId: string }) {
  const [page, setPage] = useState(0);
  const load = useCallback(async (): Promise<Visit[]> => {
    const client = supabase;
    const user = await currentAccount(client);
    if (user?.id !== userId || user.is_anonymous) throw new Error('로그인 상태가 변경됐어요.');
    const offset = page * PAGE_SIZE;
    const { data, error } = await client.rpc('get_my_verified_visits', { p_offset: offset, p_limit: PAGE_SIZE + 1 });
    if (error) throw error;
    return data as Visit[];
  }, [page, userId]);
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
    )) : <T color={colors.sub}>아직 인증한 방문이 없어요.</T>}
    <Row gap={8}>
      {page > 0 ? <PillButton kind="outline" label="이전" onPress={() => setPage((value) => value - 1)} /> : null}
      {data && data.length > PAGE_SIZE ? <PillButton kind="outline" label="다음" onPress={() => setPage((value) => value + 1)} /> : null}
    </Row>
  </>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { paddingHorizontal: 20, paddingBottom: 20 },
  count: { paddingTop: 12, paddingBottom: 6 },
  item: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  itemContent: { paddingVertical: 16, gap: 4 },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: colors.ink },
  feedback: { margin: 20, gap: 10 },
});
