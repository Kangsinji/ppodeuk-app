import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { PillButton, RoundButton, Row, Screen, SoftChip, T, go } from '@/components/ui';
import { MagazineCard, MagazineCover, openMagazinePost } from '@/features/magazine/MagazineCard';
import { MagazineLoading } from '@/features/magazine/MagazineLoading';
import { ProductCard } from '@/features/magazine/MagazineParts';
import { magazineTopics, type MagazineEntry, type MagazineTopic } from '@/features/magazine/community';
import {
  homeProducts, magazineCoverImage, magazineExtra, magazineProducts, magazineTitle, readMinutes,
} from '@/features/magazine/extras';
import { loadMagazineFeed, magazinePhotoSource, setMagazineReaction } from '@/services/magazineService';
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
  // 글을 다 불러온 뒤에 홈 섹션을 한꺼번에 보여 줘요. 그래야 위에서부터 디자인 순서대로 나와요.
  const showFeature = !loading && !error && tab === '추천' && topic === '전체' && !keyword;
  const featured = showFeature ? posts.find((item) => item.id === 'home-bath-tools') : undefined;
  const featuredProducts = featured ? magazineExtra(featured.id).products?.length ?? 0 : 0;
  const question = showFeature ? posts.find((item) => item.kind === 'qna') : undefined;
  // 가장 최근 바구니 자랑 글 (예시 글 포함)
  // 데이터가 없으면(예: 023 SQL 실행 전) 카드만 숨기고 제목과 버튼은 그대로 둬요.
  const basketPost = showFeature ? posts.find((item) => item.kind === 'basket' && item.basket?.items.length) : undefined;
  const basketPhoto = basketPost && !basketPost.basket?.sample ? basketPost.photo_paths[0] : undefined;
  const basketNames = basketPost?.basket
    ? basketPost.basket.highlights?.length ? basketPost.basket.highlights : basketPost.basket.items.slice(0, 3).map((item) => item.name)
    : [];
  const filtered = posts.filter((item) =>
    (tab === '추천' || (tab === '에디터 픽' ? item.editorial : !item.editorial))
    && (topic === '전체' || item.topic === topic || item.tags.includes(topic))
    && (!keyword || [item.title, item.body, item.author_name, ...item.tags].some((field) => field.toLocaleLowerCase().includes(keyword)))
  );

  return (
    <View style={styles.screen}>
      <Screen bottomPad={NAV_SPACE + 12}>
        <View style={styles.header}>
          <Row gap={8} style={styles.top}>
            <View style={styles.flex}>
              <T size={27} w="x">매거진</T>
              <T size={13} color={colors.sub}>목욕을 진짜 좋아하는 사람들이 쓰는 이야기</T>
            </View>
            <RoundButton icon="search" label="매거진 검색" onPress={() => { setSearch(!search); setQuery(''); }} />
            <RoundButton icon="edit-2" label="글쓰기" bg={colors.ink} color={colors.white} onPress={() => go('/magazine-write')} />
          </Row>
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
        {loading ? <MagazineLoading /> : null}

        {featured ? (
          <Pressable accessibilityRole="button" style={styles.featured} onPress={() => openMagazinePost(featured.id)}>
            <MagazineCover post={featured} height={230} featured />
            <View style={styles.featureCopy}>
              <T w="b" size={12} color={colors.mintInk}>EDITOR’S PICK</T>
              <T w="x" size={21}>{magazineTitle(featured)}</T>
              <T size={12} color={colors.sub}>
                {featured.author_name} · {readMinutes(featured.body)}분 읽기{featuredProducts ? ` · 추천템 ${featuredProducts}개` : ''}
              </T>
            </View>
          </Pressable>
        ) : null}
        {showFeature ? (
          <View style={styles.section}>
            <SectionHead title="반신욕 추천템" sub="에디터가 직접 써 보고 고른 물건" onMore={() => setTopic('추천템')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.picks}>
              {homeProducts.map((id) => {
                const product = magazineProducts[id];
                const postId = product.postId;
                return <ProductCard key={id} product={product}
                  onPress={postId && posts.some((item) => item.id === postId) ? () => openMagazinePost(postId) : undefined} />;
              })}
            </ScrollView>
          </View>
        ) : null}
        {showFeature ? (
          <View style={styles.section}>
            <SectionHead title="고인물들의 목욕바구니" sub="목욕 고수들은 뭘 챙겨 다닐까?" />
            {basketPost?.basket ? (
              <Pressable accessibilityRole="button" style={styles.basket} onPress={() => openMagazinePost(basketPost.id)}>
                {/* 예시 글은 글마다 정해 둔 그림, 사용자 글은 올린 첫 사진(없으면 주제 그림) */}
                <Image source={basketPhoto ? magazinePhotoSource(basketPhoto) : magazineCoverImage(basketPost)} contentFit="cover" style={styles.basketImage} />
                <View style={styles.basketCopy}>
                  {basketPost.basket.years ? <T w="b" size={11} color={colors.mintInk}>목욕 {basketPost.basket.years}년차</T> : null}
                  <T w="x" size={16} lines={1}>{withNim(basketPost.author_name)}의 목욕바구니</T>
                  <T size={11} color={colors.sub} lines={1}>
                    아이템 {basketPost.basket.items.length}개 · {basketNames.join(', ')}
                  </T>
                  <Row gap={4} wrap style={styles.basketItems}>
                    {basketNames.slice(0, 2).map((name) => <MiniTag key={name} label={name} />)}
                    {basketPost.basket.items.length > 2 ? <MiniTag label={`+${basketPost.basket.items.length - 2}`} /> : null}
                  </Row>
                </View>
              </Pressable>
            ) : null}
            <PillButton kind="outline" icon="shopping-bag" label="내 바구니 자랑하기"
              onPress={() => go({ pathname: '/magazine-write', params: { mode: 'basket' } })} />
          </View>
        ) : null}
        {question ? (
          <Pressable accessibilityRole="button" style={styles.question} onPress={() => openMagazinePost(question.id)}>
            <T w="b" size={12} color={askInk}>고수에게 물어봐</T>
            <T w="x" size={16}>{question.title}</T>
            <Row gap={2}>
              <T size={13} w="m" color={colors.body}>{question.comments > 0 ? `답변 ${question.comments}개` : '첫 답변을 남겨 주세요'}</T>
              <Feather name="chevron-right" size={14} color={colors.body} />
            </Row>
          </Pressable>
        ) : null}
        {!loading ? <View style={[styles.section, styles.posts]}>
          <T w="x" size={18}>{tab === '추천' ? '목욕러들의 새 글' : tab === '에디터 픽' ? '에디터가 쓴 글' : '목욕 일기'}</T>
          {error ? <PillButton kind="outline" label="글 다시 불러오기" onPress={() => setAttempt((n) => n + 1)} /> : null}
          {!loading && !error && !filtered.length ? <T color={colors.sub}>아직 이 주제의 글이 없어요.</T> : null}
          <View style={styles.grid}>
            {filtered.map((post) => (
              <View key={post.id} style={styles.gridCell}>
                <MagazineCard post={post} busy={busy === post.id} onScrap={() => void scrap(post)} />
              </View>
            ))}
          </View>
        </View> : null}
      </Screen>
      <BottomNav active="magazine" />
    </View>
  );
}

function SectionHead({ title, sub, onMore }: { title: string; sub: string; onMore?: () => void }) {
  return (
    <Row style={styles.sectionHead}>
      <View style={styles.flex}>
        <T w="x" size={18}>{title}</T>
        <T size={12} color={colors.sub}>{sub}</T>
      </View>
      {onMore ? (
        <Pressable accessibilityRole="button" accessibilityLabel={title + ' 전체보기'} hitSlop={8} onPress={onMore}>
          <Row gap={2}><T size={13}>전체보기</T><Feather name="chevron-right" size={14} color={colors.ink} /></Row>
        </Pressable>
      ) : null}
    </Row>
  );
}

/** "민트님"처럼 이미 '님'이 붙은 이름에는 다시 붙이지 않아요. */
const withNim = (name: string) => name.endsWith('님') ? name : name + '님';

function MiniTag({ label }: { label: string }) {
  return <View style={styles.miniTag}><T size={11} color={colors.body}>{label}</T></View>;
}

const askInk = '#A4492A';

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 12, gap: 8 },
  top: { alignItems: 'flex-start' },
  sectionHead: { alignItems: 'flex-end' },
  tabs: { marginTop: 6, backgroundColor: colors.chip, borderRadius: 28, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 24 },
  activeTab: { backgroundColor: colors.white },
  search: { backgroundColor: colors.white, padding: 12, borderRadius: 14, color: colors.ink },
  topics: { gap: 6, paddingHorizontal: 24, paddingTop: 14 },
  featured: { marginHorizontal: 24, marginTop: 20, borderRadius: 26, backgroundColor: colors.white, overflow: 'hidden' },
  featureCopy: { padding: 20, gap: 6 },
  section: { marginHorizontal: 24, marginTop: 32, gap: 12 },
  bleed: { marginHorizontal: -24 },
  picks: { gap: 12, paddingHorizontal: 24 },
  basket: { flexDirection: 'row', gap: 14, padding: 12, borderRadius: 24, backgroundColor: colors.white },
  basketImage: { width: 120, height: 120, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.soft },
  basketCopy: { flex: 1, justifyContent: 'center', gap: 3 },
  basketItems: { marginTop: 4 },
  miniTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colors.soft },
  question: { marginHorizontal: 24, marginTop: 28, padding: 22, backgroundColor: '#FDE3D6', borderRadius: 24, gap: 6 },
  posts: { marginTop: 36 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridCell: { flexBasis: '48%', flexGrow: 0 },
});
