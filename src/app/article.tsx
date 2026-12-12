import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Alert, Modal, Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Page, PillButton, RoundButton, Row, T, TopBar, go } from '@/components/ui';
import { MagazineCover } from '@/features/magazine/MagazineCard';
import { MagazineLoading } from '@/features/magazine/MagazineLoading';
import { useAccountUser } from '@/hooks/use-account-user';
import { useAsyncData } from '@/hooks/use-async-data';
import { getCuratedBathById } from '@/services/bathService';
import { bathDetailHref } from '@/services/bathDisplay';
import {
  deleteMagazineComment, deleteMagazinePost, loadMagazineComments, loadMagazinePost,
  isLocalMagazinePhoto, magazinePhotoUrl, postMagazineComment, setMagazineReaction, updateMagazineComment,
} from '@/services/magazineService';
import { colors } from '@/theme';

export default function Article() {
  const user = useAccountUser();
  return <MagazineArticle key={user ? user.id + ':' + user.is_anonymous : String(user)} authorSession={user?.id} />;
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
  const inFlight = useRef(false);
  const commentInput = useRef<ComponentRef<typeof TextInput>>(null);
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

  return (
    <View style={styles.screen}>
      <Page keyboardInsets>
        <Row style={styles.headerBar}>
          <View style={styles.fill}><TopBar title="매거진" onBack={goBack} /></View>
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
          {article.error ? <PillButton kind="outline" label="글 다시 불러오기" onPress={article.retry} /> : null}
          {!article.loading && !article.error && !post ? <T>이 글을 찾을 수 없어요.</T> : null}
          {post ? (
            <>
              <View style={styles.hero}><MagazineCover post={post} height={194} /></View>
              <View style={styles.header}>
                <Row gap={8} wrap>
                  {post.editorial ? <T w="b" size={12} color={colors.mintInk}>EDITOR’S PICK</T> : null}
                  {[...new Set([post.topic, ...post.tags])].map((item) => <T key={item} size={12} color={colors.sub}>#{item}</T>)}
                </Row>
                <T size={25} w="x">{post.title}</T>
                <Row gap={10}>
                  <T w="b" style={styles.fill}>{post.author_name}</T>
                  <Pressable accessibilityRole="button" accessibilityLabel="공유하기" onPress={() => {
                    void Share.share({ message: `${post.title}\n뽀득 매거진 · ${post.author_name}` }).catch(() => undefined);
                  }}><Feather name="share" size={19} color={colors.ink} /></Pressable>
                </Row>
                <T size={12} color={colors.sub}>{new Date(post.created_at).toLocaleDateString('ko-KR')}</T>
              </View>
              {post.sponsored || post.self_paid ? (
                <T style={styles.notice} w="b" size={13}>{post.sponsored ? '협찬·제공을 받은 글이에요.' : '작성자가 직접 비용을 지불했다고 표시했어요.'}</T>
              ) : null}
              <View style={styles.paragraphs}>
                {post.body.split(/\n\s*\n/).filter(Boolean).map((part, index) => {
                  const firstBreak = post.editorial ? part.indexOf('\n') : -1;
                  return (
                    <View key={index} style={styles.paragraph}>
                      {firstBreak > 0 ? <T w="x" size={17}>{part.slice(0, firstBreak)}</T> : null}
                      <T style={styles.body} color={colors.body}>{part.slice(firstBreak + 1)}</T>
                    </View>
                  );
                })}
              </View>
              {post.photo_paths.slice(1).map((path) => <Image key={path} source={magazinePhotoUrl(path)}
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
              <View style={styles.section}>
                <T w="x" size={18}>목욕러들의 한마디 {post.comments}</T>
                {!post.comments_enabled ? <T size={13} color={colors.sub}>작성자가 댓글을 닫았어요.</T> : (
                  <Row gap={8} style={styles.commentRow}>
                    <TextInput ref={commentInput} accessibilityLabel="댓글 내용" placeholder="경험이나 팁을 나눠 주세요" maxLength={1000} multiline
                      editable={!busy} value={comment} onChangeText={setComment} style={[styles.input, styles.fill]} />
                    <PillButton disabled={busy || !comment.trim()} label="등록" onPress={submitComment} />
                  </Row>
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
                {!comments.loading && !comments.error && !comments.data?.items.length && post.comments_enabled
                  ? <T color={colors.sub} size={13}>아직 댓글이 없어요.</T> : null}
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
          {post.likes_enabled ? (
            <Pressable accessibilityRole="button" accessibilityLabel="좋아요" accessibilityState={{ selected: post.liked, disabled: busy }}
              disabled={busy} style={[styles.like, post.liked && styles.selected]}
              onPress={() => void run(() => setMagazineReaction(id, 'like', !post.liked), '좋아요를 저장하지 못했어요')}>
              <Feather name="heart" size={18} color={post.liked ? '#AB345C' : colors.ink} /><T w="b">{post.likes}</T>
            </Pressable>
          ) : null}
          {post.comments_enabled ? (
            <Pressable accessibilityRole="button" accessibilityLabel="댓글 작성" style={styles.like}
              onPress={() => commentInput.current?.focus()}>
              <Feather name="message-circle" size={18} color={colors.ink} /><T w="b">{post.comments}</T>
            </Pressable>
          ) : null}
          <View style={styles.fill}>
            <PillButton disabled={busy} kind={post.scrapped ? 'outline' : 'primary'} icon="bookmark"
              label={post.scrapped ? '스크랩 취소' : '스크랩하기'}
              onPress={() => void run(() => setMagazineReaction(id, 'scrap', !post.scrapped), '스크랩을 저장하지 못했어요')} />
          </View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerBar: { paddingRight: 22 },
  actions: { justifyContent: 'flex-end' },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0006' },
  modalCard: { width: '100%', maxWidth: 390, alignSelf: 'center', gap: 14, padding: 24, borderRadius: 24, backgroundColor: colors.white },
  editInput: { backgroundColor: colors.bg, minHeight: 54 },
  content: { paddingHorizontal: 22, paddingBottom: 24, gap: 18 },
  hero: { borderRadius: 24, overflow: 'hidden' },
  header: { gap: 8 },
  fill: { flex: 1 },
  notice: { backgroundColor: colors.white, borderRadius: 18, padding: 13, gap: 5 },
  paragraphs: { gap: 14 },
  paragraph: { gap: 6 },
  body: { lineHeight: 25 },
  photo: { height: 220, borderRadius: 18 },
  section: { gap: 10 },
  commentRow: { alignItems: 'flex-end' },
  input: { backgroundColor: colors.white, borderRadius: 15, padding: 12, color: colors.ink },
  bar: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10, backgroundColor: colors.bg },
  like: { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 14, borderRadius: 26, backgroundColor: colors.white },
  selected: { backgroundColor: '#FFE0EC' },
});
