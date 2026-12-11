import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Page, PillButton, T, TopBar } from '@/components/ui';
import { MagazineCard } from '@/features/magazine/MagazineCard';
import type { MagazineEntry } from '@/features/magazine/community';
import { loadMagazineScraps, setMagazineReaction } from '@/services/magazineService';
import { useAccountUser } from '@/hooks/use-account-user';
import { colors } from '@/theme';

export default function MagazineScraps() {
  const user = useAccountUser();
  return <MagazineScrapList key={user ? user.id + ':' + user.is_anonymous : String(user)} />;
}

function MagazineScrapList() {
  const router = useRouter();
  const [posts, setPosts] = useState<MagazineEntry[]>();
  const [failedAttempt, setFailedAttempt] = useState<number | null>(null);
  const [retry, setRetry] = useState(0);
  const error = failedAttempt === retry;
  const [busy, setBusy] = useState<string>();

  useFocusEffect(useCallback(() => {
    let active = true;
    void loadMagazineScraps().then((data) => {
      if (active) { setPosts(data); setFailedAttempt(null); }
    }, () => { if (active) setFailedAttempt(retry); });
    return () => { active = false; };
  }, [retry]));

  async function remove(id: string) {
    if (busy) return;
    setBusy(id);
    try {
      await setMagazineReaction(id, 'scrap', false);
      setPosts((current) => current?.filter((entry) => entry.id !== id));
    } catch {
      Alert.alert('스크랩을 취소하지 못했어요');
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <Page>
      <TopBar title="매거진 스크랩" onBack={() => {
        if (router.canGoBack()) router.back(); else router.replace('/profile');
      }} />
      <View style={styles.content}>
        {!posts && !error ? <T color={colors.sub}>스크랩을 불러오는 중이에요.</T> : null}
        {error ? <PillButton kind="outline" label="스크랩 다시 불러오기" onPress={() => setRetry((n) => n + 1)} /> : null}
        {posts?.length === 0 && !error ? <T color={colors.sub}>아직 스크랩한 매거진 글이 없어요.</T> : null}
        <View style={styles.grid}>
          {posts?.map((post) => (
            <View key={post.id} style={styles.cell}>
              <MagazineCard post={post} busy={busy === post.id} onScrap={() => void remove(post.id)} />
            </View>
          ))}
        </View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 22, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { flexBasis: '48%' },
});
