import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Alert, Modal, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Page, PillButton, RoundButton, Row, T, TopBar, go } from '@/components/ui';
import { BasketPost } from '@/features/magazine/BasketPost';
import { MagazineCover } from '@/features/magazine/MagazineCard';
import { MagazineLoading } from '@/features/magazine/MagazineLoading';
import { EmptyComments, ProductInline, SummaryBox, TipBox, useMyBasket, useSavedItems } from '@/features/magazine/MagazineParts';
import { magazineExtra, magazineTitle, readMinutes } from '@/features/magazine/extras';
import { useAccountUser } from '@/hooks/use-account-user';
import { useAsyncData } from '@/hooks/use-async-data';
import { getCuratedBathById } from '@/services/bathService';
import { bathDetailHref } from '@/services/bathDisplay';
import {
  deleteMagazineComment, deleteMagazinePost, loadMagazineComments, loadMagazinePost,
  isLocalMagazinePhoto, magazinePhotoSource, postMagazineComment, setMagazineReaction, updateMagazineComment,
} from '@/services/magazineService';
import { colors } from '@/theme';

export default function Article() {
  const user = useAccountUser();
  return <MagazineArticle key={user ? user.id + ':' + user.is_anonymous : String(user)} authorSession={user?.id} />;
}

/** "2026. 12. 11." → "2026. 12. 11" */
function postDate(iso: string) {
  return new Date(iso).toLocaleDateString('ko-KR').replace(/\.$/, '');
}

function MagazineArticle({ authorSession }: { authorSession?: string }) {
  const { id = 'cold-bath-walk' } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const [comment, setComment] = useState('');
  const [limit, setLimit] = useState(20);
  const [busy, setBusy] = useState(false);
  const [focusVersion, setFocusVersion] = useState(0);
  const [menu, setMenu] = useState<{ type: 'post' } | { type: 'comment'; id: string } | null>(null);
  const [editing, setEditing] = useState<{ id: string; body: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<typeof menu>(null);
  const myBasket = useMyBasket();
  const savedItems = useSavedItems();
  const inFlight = useRef(false);
  const commentInput = useRef<ComponentRef<typeof TextInput>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useFocusEffect(useCallback(() => {
    setFocusVersion((value) => value + 1);
  }, []));
  const load = useCallback(async () => ({
    session: authorSession, focusVersion, post: await loadMagazinePost(id),
  }), [id, authorSession, focusVersion]);
  const article = useAsyncData(load);
  const post = article.data?.post;
  const loadComments = useCallback(async () => ({
    session: authorSession, items: await loadMagazineComments(id, limit),
  }), [id, limit, authorSession]);
  const comments = useAsyncData(loadComments);
  const bathIds = post?.bath_ids;
  const loadPlaces = useCallback(() => Promise.all((bathIds ?? []).map(getCuratedBathById)), [bathIds]);
  const places = useAsyncData(loadPlaces);
  const extra = magazineExtra(id);
  const basketPost = post?.kind === 'basket' && post.basket ? post.basket : null;
  const jumpTo = useCallback((target: ComponentRef<typeof View>) => {
    const view = scroll.current;
    // 웹 등에서 기능이 없으면 스크롤만 건너뛰어요(화면은 그대로 동작).
    const inner = typeof view?.getInnerViewRef === 'function' ? view.getInnerViewRef() : null;
    if (!view || !inner || typeof target.measureLayout !== 'function') return;
    target.measureLayout(inner, (_x: number, y: number) => view.scrollTo({ y: Math.max(0, y - 90), animated: true }), () => undefined);
  }, []);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/magazine');
  }

  async function run(action: () => Promise<void>, message: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      await action();
      article.retry();
    } catch {
      Alert.alert(message, '로그인 상태와 연결을 확인하고 다시 시도해 주세요.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const submitComment = () => {
    const body = comment.trim();
    if (!body || !post?.comments_enabled) return;
    void run(async () => {
      await postMagazineComment(post.id, body);
      setComment('');
      comments.retry();
    }, '댓글을 올리지 못했어요');
  };

  function confirmDelete() {
    if (!deleteTarget || busy) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    void run(async () => {
      if (target.type === 'post') {
        await deleteMagazinePost(id);
        router.dismissTo('/magazine');
        return;
      }
      await deleteMagazineComment(target.id);
      if (editing?.id === target.id) setEditing(null);
      comments.retry();
    }, target.type === 'post' ? '글을 삭제하지 못했어요' : '댓글을 삭제하지 못했어요');
  }

  function saveComment() {
    if (!editing?.body.trim()) return;
    void run(async () => {
      await updateMagazineComment(editing.id, editing.body.trim());
      setEditing(null);
      comments.retry();
    }, '댓글을 수정하지 못했어요');
  }

  const noComments = !comments.loading && !comments.error && !comments.data?.items.length;

  return (
    <View style={styles.screen}>
      <Page keyboardInsets scrollRef={scroll}>
        <Row style={styles.headerBar}>
          <View style={styles.fill}><TopBar title={post?.kind === 'basket' ? '목욕바구니' : '매거진'} onBack={goBack} /></View>
          {post ? <RoundButton icon="share" label="공유하기" onPress={() => {
            void Share.share({ message: `${post.title}\n뽀득 매거진 · ${post.author_name}` }).catch(() => undefined);
          }} /> : null}
          {post?.is_own ? <RoundButton icon="more-horizontal" label="글 관리"
            onPress={() => setMenu(menu?.type === 'post' ? null : { type: 'post' })} /> : null}
        </Row>
        <View style={styles.content}>
          {post?.is_own && menu?.type === 'post' ? (
            <Row style={styles.actions}>
              <PillButton kind="outline" label="수정하기" disabled={busy} onPress={() => {
                setMenu(null);
                router.push({ pathname: '/magazine-write', params: { editId: post.id } });
              }} />
              <PillButton kind="outline" label="삭제하기" disabled={busy} onPress={() => {
                setDeleteTarget(menu);
                setMenu(null);
              }} />
            </Row>
          ) : null}
          {article.loading ? <MagazineLoading /> : null}
          {article.error || (!article.loading && !post)
            ? <PillButton kind="outline" label="글 다시 불러오기" onPress={article.retry} /> : null}
          {!article.loading && !article.error && !post ? <T>이 글을 찾을 수 없어요.</T> : null}
          {post && basketPost ? (
            <BasketPost post={post} basket={basketPost} myBasket={myBasket} regular={places.data?.[0]} onJumpTo={jumpTo} />
          ) : null}
          {post && !basketPost ? (
            <>
              <View style={styles.hero}><MagazineCover post={post} height={236} /></View>
              <View style={styles.header}>
                <Row gap={6} wrap>
                  {post.editorial ? <T w="b" size={12} color={colors.mintInk} style={styles.pick}>EDITOR’S PICK</T> : null}
                  {[...new Set([post.topic, ...post.tags])].map((item) => (
                    <View key={item} style={styles.tag}><T size={12} color={colors.sub}>#{item}</T></View>
                  ))}
                </Row>
                <T size={25} w="x">{magazineTitle(post)}</T>
                <Row gap={10} style={styles.author}>
                  <View style={styles.avatar} importantForAccessibility="no-hide-descendants">
                    <T w="b" size={14} color={colors.mintInk}>{post.author_name.slice(0, 1)}</T>
                  </View>
                  <View style={styles.fill}>
                    <T w="b" size={14}>{post.author_name}</T>
                    <T size={12} color={colors.sub}>{postDate(post.created_at)} · {readMinutes(post.body)}분 읽기</T>
                  </View>
                </Row>
              </View>
              {post.sponsored || post.self_paid ? (
                <T style={styles.notice} w="b" size={13}>{post.sponsored ? '협찬·제공을 받은 글이에요.' : '작성자가 직접 비용을 지불했다고 표시했어요.'}</T>
              ) : null}
              {extra.summary?.length ? <SummaryBox points={extra.summary} /> : null}
              <View style={styles.paragraphs}>
                {post.body.split(/\n\s*\n/).filter(Boolean).map((part, index) => {
                  const firstBreak = post.editorial ? part.indexOf('\n') : -1;
                  const heading = firstBreak > 0 ? part.slice(0, firstBreak).trim() : undefined;
                  const products = heading ? extra.products?.filter((item) => item.after === heading) ?? [] : [];
                  return (
                    <View key={index} style={styles.paragraph}>
                      {heading ? <T w="x" size={18}>{heading}</T> : null}
                      <T size={16} style={styles.body} color={colors.body}>{part.slice(firstBreak + 1)}</T>
                      {products.map(({ id: productId }) => (
                        <View key={productId} style={styles.product}>
                          <ProductInline id={productId} saved={savedItems} />
                        </View>
                      ))}
                    </View>
                  );
                })}
              </View>
              {extra.tip ? <TipBox text={extra.tip} /> : null}
              {post.photo_paths.slice(1).map((path) => <Image key={path} source={magazinePhotoSource(path)}
                cachePolicy={isLocalMagazinePhoto(path) ? 'none' : undefined} style={styles.photo} contentFit="cover" />)}
              {places.data?.some(Boolean) ? (
                <View style={styles.section}>
                  <T size={17} w="x">글에 나온 목욕탕</T>
                  {places.data.map((place) => place ? (
                    <Pressable key={place.id} accessibilityRole="button" accessibilityLabel={place.name + ' 상세 보기'}
                      style={styles.notice} onPress={() => go(bathDetailHref('curated', place.id))}>
                      <Row gap={12}><T w="b" style={styles.fill}>{place.name}</T><Feather name="chevron-right" size={18} color={colors.sub} /></Row>
                    </Pressable>
                  ) : null)}
                </View>
              ) : null}
            </>
          ) : null}
          {post ? (
            <>
              <View style={styles.divider} />
              <View style={styles.section}>
                <T w="x" size={18}>목욕러들의 한마디{post.comments > 0 ? ` ${post.comments}` : ''}</T>
                {!post.comments_enabled ? <T size={13} color={colors.sub}>작성자가 댓글을 닫았어요.</T> : (
                  <>
                    {noComments ? <EmptyComments /> : null}
                    <Row gap={8} style={styles.commentRow}>
                      <TextInput ref={commentInput} accessibilityLabel="댓글 내용" placeholder="경험이나 팁을 나눠 주세요"
                        placeholderTextColor={colors.sub} maxLength={1000} multiline
                        editable={!busy} value={comment} onChangeText={setComment} style={[styles.input, styles.fill]} />
                      <Pressable accessibilityRole="button" accessibilityLabel="댓글 보내기"
                        accessibilityState={{ disabled: busy || !comment.trim() }} disabled={busy || !comment.trim()}
                        onPress={submitComment} style={[styles.send, (busy || !comment.trim()) && styles.sendOff]}>
                        <Feather name="send" size={19} color={colors.white} />
                      </Pressable>
                    </Row>
                  </>
                )}
                {comments.error ? <PillButton kind="outline" label="댓글 다시 불러오기" onPress={comments.retry} /> : null}
                {comments.data?.items.map((item) => (
                  <View key={item.id} style={styles.notice}>
                    <Row>
                      <T w="b" size={13} style={styles.fill}>{item.author_name}</T>
                      {item.is_own ? (
                        <Pressable accessibilityRole="button" accessibilityLabel="댓글 관리" hitSlop={8}
                          onPress={() => setMenu(menu?.type === 'comment' && menu.id === item.id
                            ? null : { type: 'comment', id: item.id })}>
                          <Feather name="more-horizontal" size={21} color={colors.ink} />
                        </Pressable>
                      ) : null}
                    </Row>
                    {item.is_own && menu?.type === 'comment' && menu.id === item.id ? (
                      <Row style={styles.actions}>
                        <PillButton kind="outline" label="수정하기" disabled={busy} onPress={() => {
                          setEditing({ id: item.id, body: item.body });
                          setMenu(null);
                        }} />
                        <PillButton kind="outline" label="삭제하기" disabled={busy} onPress={() => {
                          setDeleteTarget(menu);
                          setMenu(null);
                        }} />
                      </Row>
                    ) : null}
                    {item.is_own && editing?.id === item.id ? (
                      <>
                        <TextInput accessibilityLabel="댓글 수정 내용" maxLength={1000} multiline autoFocus
                          editable={!busy} value={editing.body} onChangeText={(body) => setEditing({ id: item.id, body })}
                          style={[styles.input, styles.editInput]} />
                        <Row style={styles.actions}>
                          <PillButton kind="outline" label="취소" disabled={busy} onPress={() => setEditing(null)} />
                          <PillButton label="저장" disabled={busy || !editing.body.trim()} onPress={saveComment} />
                        </Row>
                      </>
                    ) : <T size={13}>{item.body}</T>}
                  </View>
                ))}
                {post.comments > limit ? <PillButton kind="outline" label="댓글 더 보기" onPress={() => setLimit((n) => n + 20)} /> : null}
              </View>
            </>
          ) : null}
        </View>
      </Page>
      <Modal transparent animationType="fade" visible={!!deleteTarget} onRequestClose={() => setDeleteTarget(null)}>
        <View style={styles.modalBackdrop}>
          <View accessibilityViewIsModal style={styles.modalCard}>
            <T size={19} w="x">{deleteTarget?.type === 'post' ? '이 글을 삭제할까요?' : '이 댓글을 삭제할까요?'}</T>
            {deleteTarget?.type === 'post' ? <T color={colors.sub}>글과 함께 댓글도 삭제돼요.</T> : null}
            <Row style={styles.actions}>
              <PillButton kind="outline" label="취소" onPress={() => setDeleteTarget(null)} />
              <PillButton label="삭제하기" onPress={confirmDelete} />
            </Row>
          </View>
        </View>
      </Modal>
      {post ? (
        <SafeAreaView edges={['bottom']} style={styles.bar}>
          {/* 숫자 대신 이름표를 보여 줘요. 화면 읽기 기능은 개수도 함께 읽어요. */}
          {post.likes_enabled ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`좋아요${post.likes > 0 ? ` ${post.likes}개` : ''}`}
              accessibilityState={{ selected: post.liked, disabled: busy }}
              disabled={busy} style={[styles.action, post.liked && styles.selected]}
              onPress={() => void run(() => setMagazineReaction(id, 'like', !post.liked), '좋아요를 저장하지 못했어요')}>
              <Feather name="heart" size={18} color={post.liked ? '#AB345C' : colors.ink} /><T w="b" size={13}>좋아요</T>
            </Pressable>
          ) : null}
          {post.comments_enabled ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`한마디 쓰기${post.comments > 0 ? `, 댓글 ${post.comments}개` : ''}`}
              style={styles.action} onPress={() => commentInput.current?.focus()}>
              <Feather name="message-circle" size={18} color={colors.ink} /><T w="b" size={13}>한마디</T>
            </Pressable>
          ) : null}
          <View style={styles.fill}>
            <PillButton disabled={busy} kind={post.scrapped ? 'outline' : 'primary'} icon="bookmark"
              label={post.scrapped ? '스크랩 취소' : '스크랩하기'} style={styles.scrap}
              onPress={() => void run(() => setMagazineReaction(id, 'scrap', !post.scrapped), '스크랩을 저장하지 못했어요')} />
          </View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerBar: { paddingRight: 22, paddingTop: 8, gap: 6 },
  actions: { justifyContent: 'flex-end' },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0006' },
  modalCard: { width: '100%', maxWidth: 390, alignSelf: 'center', gap: 14, padding: 24, borderRadius: 24, backgroundColor: colors.white },
  editInput: { backgroundColor: colors.bg, minHeight: 54 },
  content: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24, gap: 22 },
  hero: { borderRadius: 24, overflow: 'hidden' },
  header: { gap: 10 },
  pick: { marginRight: 2 },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colors.chip },
  author: { marginTop: 2 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.mintBg, alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1 },
  notice: { backgroundColor: colors.white, borderRadius: 18, padding: 13, gap: 5 },
  // 본문: 16pt, 행간 1.75, 문단 사이 넓게
  paragraphs: { gap: 30 },
  paragraph: { gap: 12 },
  body: { lineHeight: 28 },
  product: { marginTop: 4 },
  photo: { height: 220, borderRadius: 18 },
  divider: { height: 1, backgroundColor: colors.line, marginTop: 14 },
  section: { gap: 12 },
  commentRow: { alignItems: 'flex-end' },
  input: { backgroundColor: colors.white, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 13, color: colors.ink, maxHeight: 140 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  sendOff: { opacity: 0.4 },
  bar: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.line },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 48, paddingHorizontal: 16, borderRadius: 26, backgroundColor: colors.white },
  selected: { backgroundColor: '#FFE0EC' },
  scrap: { height: 50 },
});
