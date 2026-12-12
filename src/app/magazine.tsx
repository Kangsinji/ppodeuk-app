import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { PillButton, RoundButton, Row, Screen, SoftChip, T, go } from '@/components/ui';
import { MagazineCard, MagazineCover, openMagazinePost } from '@/features/magazine/MagazineCard';
import { MagazineLoading } from '@/features/magazine/MagazineLoading';
import { magazineTopics, type MagazineEntry, type MagazineTopic } from '@/features/magazine/community';
import { loadMagazineFeed, setMagazineReaction } from '@/services/magazineService';
import { useAccountUser } from '@/hooks/use-account-user';
import { colors } from '@/theme';

const tabs = ['추천', '에디터 픽', '목욕 일기'] as const;
type Tab = (typeof tabs)[number];

export default function Magazine() {
  const user = useAccountUser();
  return <MagazineFeed key={user ? user.id + ':' + user.is_anonymous : String(user)} />;
}

function MagazineFeed() {
  const [tab, setTab] = useState<Tab>('추천');
  const [topic, setTopic] = useState<MagazineTopic | '전체'>('전체');
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState<MagazineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [failedAttempt, setFailedAttempt] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const error = failedAttempt === attempt;
  const [busy, setBusy] = useState<string>();
  const saving = useRef(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    void loadMagazineFeed().then((data) => {
      if (active) { setPosts(data); setFailedAttempt(null); setLoading(false); }
    }, () => {
      if (active) { setFailedAttempt(attempt); setLoading(false); }
    });
    return () => { active = false; };
  }, [attempt]));

  async function scrap(post: MagazineEntry) {
    if (saving.current) return;
    saving.current = true;
    setBusy(post.id);
    try {
      await setMagazineReaction(post.id, 'scrap', !post.scrapped);
      setPosts((list) => list.map((item) => item.id === post.id ? { ...item, scrapped: !post.scrapped } : item));
    } catch {
      Alert.alert('스크랩을 저장하지 못했어요', '로그인 상태와 연결을 확인하고 다시 시도해 주세요.');
    } finally {
      saving.current = false;
      setBusy(undefined);
    }
  }

  const keyword = query.trim().toLocaleLowerCase();
  const showFeature = tab === '추천' && topic === '전체' && !keyword;
  const featured = showFeature ? posts.find((item) => item.id === 'home-bath-tools') : undefined;
  const question = showFeature ? posts.find((item) => item.kind === 'qna') : undefined;
  const picks = showFeature ? posts.filter((item) => item.kind === 'item').slice(0, 4) : [];
  const filtered = posts.filter((item) =>
    (tab === '추천' || (tab === '에디터 픽' ? item.editorial : !item.editorial))
    && (topic === '전체' || item.topic === topic || item.tags.includes(topic))
    && (!keyword || [item.title, item.body, item.author_name, ...item.tags].some((field) => field.toLocaleLowerCase().includes(keyword)))
  );

  return (
    <View style={styles.screen}>
      <Screen bottomPad={NAV_SPACE + 58}>
        <View style={styles.header}>
          <Row gap={8}>
            <T size={27} w="x" style={styles.flex}>매거진</T>
            <RoundButton icon="search" label="매거진 검색" onPress={() => { setSearch(!search); setQuery(''); }} />
            <RoundButton icon="bookmark" label="스크랩북" onPress={() => go('/magazine-scraps')} />
          </Row>
          <T size={13} color={colors.sub}>목욕을 진짜 좋아하는 사람들이 쓰는 이야기</T>
          {search ? <TextInput autoFocus accessibilityLabel="매거진 검색어"
            placeholder="제목, 태그, 글 내용 검색" value={query} onChangeText={setQuery} style={styles.search} /> : null}
          <Row style={styles.tabs}>
            {tabs.map((item) => (
              <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: item === tab }}
                style={[styles.tab, item === tab && styles.activeTab]} onPress={() => setTab(item)}>
                <T w={item === tab ? 'b' : 'r'}>{item}</T>
              </Pressable>
            ))}
          </Row>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.topics}>
          {(['전체', ...magazineTopics] as const).map((item) => (
            <SoftChip key={item} label={item} on={item === topic} onPress={() => setTopic(item)} />
          ))}
        </ScrollView>

        {featured ? (
          <Pressable accessibilityRole="button" style={styles.featured} onPress={() => openMagazinePost(featured.id)}>
            <MagazineCover post={featured} height={180} />
            <View style={styles.featureCopy}>
              <T w="b" size={11} color={colors.mintInk}>EDITOR’S PICK</T>
              <T w="x" size={21}>{featured.title}</T>
              <T size={12} color={colors.sub}>{featured.author_name}</T>
            </View>
          </Pressable>
        ) : null}
        {picks.length ? (
          <View style={styles.section}>
            <Row style={styles.between}>
              <T w="x" size={18}>반신욕 추천템</T>
              <Pressable accessibilityRole="button" onPress={() => setTopic('추천템')}><T size={13}>전체보기</T></Pressable>
            </Row>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.picks}>
              {picks.map((post) => <View key={post.id} style={styles.pick}><MagazineCard post={post} /></View>)}
            </ScrollView>
          </View>
        ) : null}
        {question ? (
          <Pressable accessibilityRole="button" style={styles.question} onPress={() => openMagazinePost(question.id)}>
            <T w="b" size={12}>고수에게 물어봐</T>
            <T w="x" size={16}>{question.title}</T>
            <T size={12} color={colors.sub}>답변 {question.comments}개</T>
          </Pressable>
        ) : null}
        <View style={styles.section}>
          <T w="x" size={18}>{tab === '추천' ? '목욕러들의 새 글' : tab === '에디터 픽' ? '에디터가 쓴 글' : '목욕 일기'}</T>
          {loading ? <MagazineLoading /> : null}
          {error ? <PillButton kind="outline" label="글 다시 불러오기" onPress={() => setAttempt((n) => n + 1)} /> : null}
          {!loading && !error && !filtered.length ? <T color={colors.sub}>아직 이 주제의 글이 없어요.</T> : null}
          <View style={styles.grid}>
            {filtered.map((post) => (
              <View key={post.id} style={styles.gridCell}>
                <MagazineCard post={post} busy={busy === post.id} onScrap={() => void scrap(post)} />
              </View>
            ))}
          </View>
        </View>
      </Screen>
      <Pressable accessibilityRole="button" style={styles.write} onPress={() => go('/magazine-write')}>
        <Feather name="edit-2" color={colors.white} size={16} />
        <T w="b" color={colors.white}>글쓰기</T>
      </Pressable>
      <BottomNav active="magazine" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 12, gap: 8 },
  tabs: { marginTop: 6, backgroundColor: colors.chip, borderRadius: 28, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 24 },
  activeTab: { backgroundColor: colors.white },
  search: { backgroundColor: colors.white, padding: 12, borderRadius: 14, color: colors.ink },
  topics: { gap: 6, paddingHorizontal: 24, paddingTop: 14 },
  featured: { marginHorizontal: 24, marginTop: 16, borderRadius: 26, backgroundColor: colors.white, overflow: 'hidden' },
  featureCopy: { padding: 16, gap: 5 },
  section: { marginHorizontal: 24, marginTop: 20, gap: 10 },
  between: { justifyContent: 'space-between' },
  picks: { gap: 8 },
  pick: { width: 150 },
  question: { marginHorizontal: 24, marginTop: 16, padding: 14, backgroundColor: '#FDE3D6', borderRadius: 22, gap: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridCell: { flexBasis: '48%', flexGrow: 0 },
  write: { position: 'absolute', bottom: NAV_SPACE, right: 24, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.ink, borderRadius: 28, paddingVertical: 12, paddingHorizontal: 17 },
});
