import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { Page, PillButton, Row, SoftChip, T, TopBar, go } from '@/components/ui';
import { emptyMagazineDraft, magazineKinds, magazineTopics, type MagazineDetail, type MagazineDraft, type MagazineKind } from '@/features/magazine/community';
import { useAccountUser } from '@/hooks/use-account-user';
import { useAsyncData } from '@/hooks/use-async-data';
import { BasketComposer, basketBody, cleanBasketData, newBasketData, removeBasketPhoto } from '@/features/magazine/BasketComposer';
import { loadPackingList } from '@/lib/basket';
import { experienceKey } from '@/lib/exhibitionStorage';
import { trackExperienceWrite } from '@/lib/experienceWrites';
import { getCuratedBaths } from '@/services/bathService';
import { loadMagazinePost, magazinePhotoUrl, newMagazinePostId, publishMagazinePost, updateMagazinePost } from '@/services/magazineService';
import { colors } from '@/theme';

type Photo = { uri: string; base64: string } | { uri: string; path: string };
const kinds = Object.keys(magazineKinds) as MagazineKind[];

export default function MagazineWrite() {
  const account = useAccountUser();
  return <MagazineWriteScreen key={account ? account.id + ':' + account.is_anonymous : String(account)} account={account} />;
}

function MagazineWriteScreen({ account }: { account: ReturnType<typeof useAccountUser> }) {
  const { editId, mode } = useLocalSearchParams<{ editId?: string; mode?: string }>();
  const load = useCallback(() => editId ? loadMagazinePost(editId) : Promise.resolve(null), [editId]);
  const { loading, data, error, retry } = useAsyncData(load);
  // mode=basket: 바구니 자랑 모드. 내 목욕바구니 아이템을 미리 채워요.
  if (!editId) return <MagazineComposer account={account} basketMode={mode === 'basket'} />;
  if (data?.is_own) return <MagazineComposer key={data.id} post={data} account={account} />;
  return (
    <Page>
      <TopBar title="매거진 글 수정" />
      <View style={styles.content}>
        <T>{loading ? '글을 불러오는 중이에요.' : error ? '글을 불러오지 못했어요.' : '내가 작성한 글만 수정할 수 있어요.'}</T>
        {error ? <PillButton kind="outline" label="다시 불러오기" onPress={retry} /> : null}
      </View>
    </Page>
  );
}

function MagazineComposer({ post, account, basketMode = false }: {
  post?: MagazineDetail; account: ReturnType<typeof useAccountUser>; basketMode?: boolean;
}) {
  const router = useRouter();
  const navigation = useNavigation();
  const [draft, setDraft] = useState<MagazineDraft>(() => {
    if (!post) return basketMode ? { ...emptyMagazineDraft, kind: 'basket', topic: magazineKinds.basket.topic } : emptyMagazineDraft;
    const { kind, topic, title, body, tags, bath_ids, self_paid, sponsored, comments_enabled, likes_enabled, basket } = post;
    return { kind, topic, title, body, tags, bath_ids, self_paid, sponsored, comments_enabled, likes_enabled, basket: basket ?? undefined };
  });
  const [years, setYears] = useState(() => post?.basket?.years ? String(post.basket.years) : '');
  const isBasket = draft.kind === 'basket';
  const bathLimit = isBasket ? 1 : 5;
  const [photos, setPhotos] = useState<Photo[]>(() =>
    post?.photo_paths.map((path) => ({ uri: magazinePhotoUrl(path), path })) ?? []);
  const [tag, setTag] = useState('');
  const [placesOpen, setPlacesOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const publishing = useRef(false);
  const postId = useRef<string | undefined>(undefined);
  const key = experienceKey('magazine-draft:' + (account?.id ?? 'guest'));
  const restored = useRef(false);
  const loadPlaces = useCallback(() => placesOpen ? getCuratedBaths() : Promise.resolve([]), [placesOpen]);
  const places = useAsyncData(loadPlaces);

  // 바구니 자랑을 처음 고르면 내 목욕바구니 아이템으로 채워요. 불러오지 못하면 빈 목록으로 시작해요.
  const needsBasket = isBasket && !draft.basket;
  useEffect(() => {
    if (!needsBasket) return;
    let active = true;
    void loadPackingList().then(({ items }) => items, () => [] as string[]).then((names) => {
      if (!active) return;
      setDraft((old) => old.kind === 'basket' && !old.basket
        ? { ...old, basket: newBasketData(names), tags: old.tags.length ? old.tags : ['목욕바구니'] } : old);
    });
    return () => { active = false; };
  }, [needsBasket]);

  useEffect(() => {
    if (post || basketMode || account === undefined || restored.current) return;
    let active = true;
    void AsyncStorage.getItem(key).then((value) => {
      if (!active) return;
      if (value) setDraft({ ...emptyMagazineDraft, ...JSON.parse(value) });
      restored.current = true;
    }).catch(() => { if (active) restored.current = true; });
    return () => { active = false; };
  }, [key, account, post, basketMode]);

  function set<K extends keyof MagazineDraft>(field: K, value: MagazineDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function addPhotos() {
    if (picking || photos.length >= 10) return;
    setPicking(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 10 - photos.length,
        base64: true, quality: 0.65,
      });
      if (!result.canceled) {
        const chosen = result.assets.flatMap(({ uri, base64 }) => base64 ? [{ uri, base64 }] : []);
        setPhotos((current) => [...current, ...chosen].slice(0, 10));
      }
    } catch {
      Alert.alert('사진을 열지 못했어요', '잠시 후 다시 시도해 주세요.');
    } finally {
      setPicking(false);
    }
  }

  function addTag() {
    const text = tag.trim().replace(/^#+/, '').trim();
    if (!text || draft.tags.includes(text) || draft.tags.length >= 8) return;
    set('tags', [...draft.tags, text]);
    setTag('');
  }

  async function saveDraft() {
    try {
      await trackExperienceWrite(() => AsyncStorage.setItem(key, JSON.stringify(draft)));
      Alert.alert('임시저장했어요', '작성한 글과 태그를 이 기기에 저장했어요. 사진은 다시 선택해 주세요.');
    } catch {
      Alert.alert('임시저장하지 못했어요');
    }
  }

  async function publish() {
    if (publishing.current) return;
    const title = draft.title.trim();
    let body = draft.body.trim();
    let basket = draft.basket;
    if (isBasket) {
      const cleaned = cleanBasketData(draft.basket ?? newBasketData(), years);
      if (!title) { Alert.alert('제목을 적어 주세요'); return; }
      if (!cleaned.items.length) { Alert.alert('바구니 속 아이템을 하나 이상 넣어 주세요'); return; }
      if (cleaned.qna.length < 2) { Alert.alert('인터뷰 질문에 2개 이상 답해 주세요'); return; }
      // 저장되는 사진 순서(남긴 사진 → 새 사진)에 맞춰 아이템 사진 번호를 바꿔요.
      const order = [...photos.flatMap((photo, i) => 'path' in photo ? [i] : []), ...photos.flatMap((photo, i) => 'base64' in photo ? [i] : [])];
      basket = {
        ...cleaned,
        pins: order[0] === 0 ? cleaned.pins : [],
        items: cleaned.items.map(({ photo, ...item }) => photo === undefined || order.indexOf(photo) < 0 ? item : { ...item, photo: order.indexOf(photo) }),
      };
      body = basketBody(basket);
    } else if (!title || !body) {
      Alert.alert('제목과 내용을 적어 주세요');
      return;
    }
    publishing.current = true;
    setBusy(true);
    let openedNewPost = false;
    try {
      const values = { ...draft, title, body, basket };
      const newPhotos = photos.flatMap((photo) => 'base64' in photo ? [photo.base64] : []);
      if (post) {
        const kept = photos.flatMap((photo) => 'path' in photo ? [photo.path] : []);
        await updateMagazinePost(post, values, kept, newPhotos);
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/article', params: { id: post.id } });
      } else {
        const id = postId.current ??= newMagazinePostId();
        const savedId = await publishMagazinePost(id, values, newPhotos);
        await AsyncStorage.multiRemove([key, experienceKey('magazine-draft:guest')]).catch(() => undefined);
        if (!navigation.isFocused()) return;
        const article = { pathname: '/article', params: { id: savedId } } as const;
        const stack = navigation.getState();
        if (stack && stack.routes[stack.index - 1]?.name === 'magazine') {
          router.replace(article);
        } else {
          // The checklist also opens the composer. Put the feed below the article.
          router.dismissTo('/magazine');
          router.push(article);
        }
        openedNewPost = true;
      }
    } catch {
      Alert.alert(post ? '수정 내용을 저장하지 못했어요' : '글을 올리지 못했어요', '로그인 상태와 연결을 확인한 뒤 다시 시도해 주세요.');
    } finally {
      if (!openedNewPost) {
        publishing.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <Page keyboardInsets>
      <TopBar title={post ? "매거진 글 수정" : basketMode ? '바구니 자랑하기' : "매거진 글쓰기"} icon="x" onBack={() => { if (router.canGoBack()) router.back(); else go('/magazine'); }} />
      <View style={styles.content}>
        {!post && !basketMode ? (
          <Pressable accessibilityRole="button" disabled={busy} style={styles.draft}
            onPress={() => void saveDraft()}><T w="b" size={13}>임시저장</T></Pressable>
        ) : null}
        <T w="x" size={20}>어떤 글인가요?</T>
        <View style={styles.kinds}>
          {kinds.map((kind) => (
            <Pressable key={kind} accessibilityRole="button" accessibilityState={{ selected: draft.kind === kind }}
              disabled={busy} style={[styles.kind, draft.kind === kind && styles.activeKind]}
              onPress={() => setDraft((old) => ({ ...old, kind, topic: magazineKinds[kind].topic }))}>
              <T w="b" color={draft.kind === kind ? colors.white : colors.ink}>{magazineKinds[kind].label}</T>
              <T size={11} color={draft.kind === kind ? colors.white : colors.sub}>{magazineKinds[kind].hint}</T>
            </Pressable>
          ))}
        </View>
        <Pressable accessibilityRole="button" disabled={busy || picking || photos.length >= 10} style={styles.photoAdd}
          onPress={() => void addPhotos()}>
          <T w="b">사진 추가</T>
          <T size={12} color={colors.sub}>{photos.length} / 10 · 첫 사진이 {isBasket ? '바구니 사진' : '커버'}이 돼요</T>
        </Pressable>
        {photos.length ? (
          <ScrollView horizontal contentContainerStyle={styles.photoList}>
            {photos.map((photo, index) => (
              <Pressable key={photo.uri + index} accessibilityRole="button" accessibilityLabel={`사진 ${index + 1} 제거`}
                disabled={busy} onPress={() => {
                  setPhotos((all) => all.filter((_, i) => i !== index));
                  if (draft.basket) set('basket', removeBasketPhoto(draft.basket, index));
                }}>
                <Image source={photo.uri} cachePolicy="none" style={styles.preview} />
                <T size={11} style={styles.removePhoto}>제거</T>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <T w="b">제목</T>
        <TextInput style={styles.input} accessibilityLabel="제목" placeholder={isBasket ? '예: 15년차 목욕러의 바구니엔 뭐가 들었을까?' : '목욕러에게 들려줄 제목'} maxLength={100}
          value={draft.title} editable={!busy} onChangeText={(value) => set('title', value)} />
        {isBasket ? (draft.basket ? (
          <BasketComposer basket={draft.basket} onChange={(next) => set('basket', next)} years={years} onYears={setYears}
            photos={photos.map((photo) => photo.uri)} disabled={busy} />
        ) : <T color={colors.sub}>내 목욕바구니를 불러오는 중이에요.</T>) : (
          <>
            <T w="b">내용</T>
            <TextInput style={[styles.input, styles.body]} accessibilityLabel="내용" placeholder="써본 방법과 좋았던 점, 아쉬웠던 점을 적어 주세요."
              multiline maxLength={8000} value={draft.body} editable={!busy} onChangeText={(value) => set('body', value)} />
          </>
        )}
        <T w="b">주제와 태그</T>
        <Row gap={6} wrap>
          {magazineTopics.map((item) => <SoftChip key={item} label={item} on={draft.topic === item} onPress={() => !busy && set('topic', item)} />)}
          {draft.tags.map((item) => <SoftChip key={item} label={`#${item} ×`} on onPress={() => !busy && set('tags', draft.tags.filter((t) => t !== item))} />)}
        </Row>
        <Row gap={8}>
          <TextInput style={[styles.input, styles.fill]} accessibilityLabel="아이템 태그" placeholder="아이템 태그"
            value={tag} maxLength={24} editable={!busy} onChangeText={setTag} onSubmitEditing={addTag} />
          <SoftChip label="+ 태그" onPress={addTag} />
        </Row>
        <PillButton kind="outline" label={`+ ${isBasket ? '단골 목욕탕' : '목욕탕 태그'} (${draft.bath_ids.length}/${bathLimit})`} onPress={() => setPlacesOpen(!placesOpen)} />
        {placesOpen ? (
          <View style={styles.options}>
            {places.loading ? <T>목욕탕을 불러오는 중이에요.</T> : null}
            {places.error ? <PillButton label="목욕탕 다시 불러오기" onPress={places.retry} /> : null}
            {places.data?.map((place) => (
              <SoftChip key={place.id} label={place.name} on={draft.bath_ids.includes(place.id)}
                onPress={() => {
                  if (busy) return;
                  if (draft.bath_ids.includes(place.id)) set('bath_ids', draft.bath_ids.filter((id) => id !== place.id));
                  else if (draft.bath_ids.length < bathLimit) set('bath_ids', [...draft.bath_ids, place.id]);
                  else if (bathLimit === 1) set('bath_ids', [place.id]);
                }} />
            ))}
          </View>
        ) : null}
        <View style={styles.settings}>
          <Row style={styles.setting}><T style={styles.fill}>내돈내산이에요</T>
            <Switch accessibilityLabel="내돈내산" disabled={busy} value={draft.self_paid}
              onValueChange={(value) => setDraft((old) => ({ ...old, self_paid: value, sponsored: value ? false : old.sponsored }))} /></Row>
          <Row style={styles.setting}><T style={styles.fill}>협찬·제공을 받았어요</T>
            <Switch accessibilityLabel="협찬·제공" disabled={busy} value={draft.sponsored}
              onValueChange={(value) => setDraft((old) => ({ ...old, sponsored: value, self_paid: value ? false : old.self_paid }))} /></Row>
          <Row style={styles.setting}><T style={styles.fill}>댓글 허용</T>
            <Switch accessibilityLabel="댓글 허용" disabled={busy} value={draft.comments_enabled} onValueChange={(v) => set('comments_enabled', v)} /></Row>
          <Row style={styles.setting}><T style={styles.fill}>좋아요 허용</T>
            <Switch accessibilityLabel="좋아요 허용" disabled={busy} value={draft.likes_enabled} onValueChange={(v) => set('likes_enabled', v)} /></Row>
        </View>
        <T size={12} color={colors.sub}>발행하면 다른 목욕러에게 글과 사진이 공개돼요.</T>
        <PillButton disabled={busy || picking || account === undefined} label={busy ? '저장하는 중…' : post ? '수정 저장' : draft.kind === 'qna' ? '질문 올리기' : isBasket ? '바구니 자랑하기' : '매거진에 올리기'}
          onPress={() => void publish()} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 22, paddingBottom: 22, gap: 12 },
  draft: { alignSelf: 'flex-end', padding: 6 },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kind: { flexBasis: '48%', padding: 13, borderRadius: 18, backgroundColor: colors.white, gap: 4 },
  activeKind: { backgroundColor: colors.ink },
  photoAdd: { padding: 22, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.sub, borderRadius: 22, alignItems: 'center', gap: 5 },
  photoList: { gap: 8 },
  preview: { width: 78, height: 78, borderRadius: 12 },
  removePhoto: { textAlign: 'center' },
  input: { backgroundColor: colors.white, borderRadius: 14, padding: 12, color: colors.ink },
  body: { minHeight: 140, textAlignVertical: 'top' },
  fill: { flex: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  settings: { padding: 12, borderRadius: 20, backgroundColor: colors.white },
  setting: { paddingVertical: 7, gap: 8 },
});
