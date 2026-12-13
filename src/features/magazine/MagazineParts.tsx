import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Blob } from '@/components/Blob';
import { showToast } from '@/components/Toast';
import { Row, T, go } from '@/components/ui';
import { addBasketItems, loadBasket } from '@/lib/basket';
import { loadSavedItems, setSavedItem } from '@/lib/savedItems';
import { colors } from '@/theme';
import { magazineImages, magazineProducts, type MagazineProduct, type ProductId } from './extras';

/** 홈 "반신욕 추천템" 가로 스크롤 상품 카드 */
export function ProductCard({ product, onPress }: { product: MagazineProduct; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress}
      accessibilityLabel={`${product.label}, ${product.short}, 구매 기능 준비 중`} style={styles.productCard}>
      <View>
        <Image source={magazineImages[product.image]} contentFit="cover" style={styles.productImage} />
        <View style={styles.future}><T size={10} w="b" color={colors.white}>FUTURE</T></View>
      </View>
      <View style={styles.productCopy}>
        <T w="b" size={14} lines={1}>{product.label}</T>
        <T size={11} color={colors.sub} lines={1}>{product.short}</T>
      </View>
    </Pressable>
  );
}

/** 저장·추가 뒤 띄우는 토스트. "보기"를 눌렀을 때만 그 목록으로 가요(자동 이동 없음). */
export function showLinkToast(message: string, href?: '/checklist' | '/saved-items') {
  showToast(message, href ? { label: '보기', onPress: () => go(href) } : undefined);
}

/**
 * 바구니 자랑 글의 "+ 내 준비물에 추가 / 전부 준비물에 추가"가 함께 쓰는 내 목욕바구니(준비물) 상태.
 * 화면에 들어올 때마다 준비물을 읽어서, 이미 있는 물건은 처음부터 "추가됨 ✓"으로 보여 줘요.
 * 추가만 하고 빼지는 않아요. 빼는 건 마이 > 내 목욕바구니에서 해요.
 * 저장은 기존 방식 그대로예요(회원은 서버, 게스트는 폰).
 */
export function useMyBasket() {
  const [owned, setOwned] = useState<string[]>([]);
  const [pending, setPending] = useState<string[]>([]);
  const inFlight = useRef(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    void loadBasket().then((items) => { if (active) setOwned(items); }, () => undefined);
    return () => { active = false; };
  }, []));

  const has = useCallback((name: string) => owned.includes(name.trim()), [owned]);

  /** many는 "전부 준비물에 추가"처럼 여러 개를 한 번에 넣을 때예요. */
  const add = useCallback(async (names: string[], many = false) => {
    const targets = [...new Set(names.map((name) => name.trim()).filter(Boolean))];
    if (inFlight.current || !targets.length) return;
    inFlight.current = true;
    setPending(targets);
    try {
      const added = await addBasketItems(targets);
      setOwned((current) => [...new Set([...current, ...targets])]);
      showLinkToast(!added.length ? '이미 준비물에 있어요'
        : many ? `${added.length}개 추가했어요 🧺` : '준비물에 추가했어요 🧺', '/checklist');
    } catch {
      Alert.alert('준비물에 추가하지 못했어요', '로그인 상태와 연결을 확인하고 다시 시도해 주세요.');
    } finally {
      inFlight.current = false;
      setPending([]);
    }
  }, []);

  return { has, pending, add };
}
export type MyBasket = ReturnType<typeof useMyBasket>;

/**
 * 꿀템 "♡ 관심템 저장" 상태. 준비물(목욕바구니)과는 따로인 마이 > 관심템 목록이에요.
 * 다시 누르면 관심템에서 빠져요. link가 false면 토스트에 "보기"를 붙이지 않아요(관심템 화면 안에서).
 */
export function useSavedItems(link = true) {
  const [saved, setSaved] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const inFlight = useRef(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    void loadSavedItems().then(
      (ids) => { if (active) { setSaved(ids); setLoaded(true); } },
      () => { if (active) setLoaded(true); },
    );
    return () => { active = false; };
  }, []));

  const has = useCallback((id: string) => saved.includes(id), [saved]);

  const toggle = useCallback(async (id: ProductId) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(id);
    const save = !saved.includes(id);
    try {
      setSaved(await setSavedItem(id, save));
      if (save) showLinkToast('관심템에 저장했어요 ♡', link ? '/saved-items' : undefined);
      else showLinkToast('관심템에서 뺐어요');
    } catch {
      Alert.alert(save ? '관심템에 저장하지 못했어요' : '관심템에서 빼지 못했어요', '로그인 상태와 연결을 확인하고 다시 시도해 주세요.');
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }, [saved, link]);

  return { saved, loaded, has, pending, toggle };
}
export type SavedItems = ReturnType<typeof useSavedItems>;

/** 글 속 꿀템 카드. "♡ 관심템 저장"은 마이 > 관심템에 넣고, 구매는 아직 준비 중이에요. */
export function ProductInline({ id, saved }: { id: ProductId; saved: SavedItems }) {
  const product = magazineProducts[id];
  // 저장한 뒤에는 "♡ 저장됨"이 되고, 다시 누르면 관심템에서 빠져요.
  const done = saved.has(id);
  const busy = saved.pending === id;
  const label = busy ? (done ? '빼는 중…' : '저장 중…') : done ? '♡ 저장됨' : '♡ 관심템 저장';
  return (
    <View style={styles.inline}>
      <Image source={magazineImages[product.image]} contentFit="cover" style={styles.inlineImage} />
      <View style={styles.inlineCopy}>
        <T w="b" size={11} color={colors.mintInk}>에디터 추천템</T>
        <T w="x" size={15} lines={1}>{product.name}</T>
        <T size={11} color={colors.sub} lines={2}>{product.desc}</T>
        <Row gap={6} wrap style={styles.inlineActions}>
          <Pressable accessibilityRole="button" disabled={busy}
            accessibilityLabel={done ? `${product.name} 관심템 저장됨. 누르면 관심템에서 빼요` : `${product.name} 관심템에 저장`}
            accessibilityState={{ selected: done, disabled: busy }}
            onPress={() => void saved.toggle(id)}
            style={[styles.miniButton, done ? styles.doneButton : styles.basketButton]}>
            <T w="b" size={12} color={done ? colors.sub : colors.mintDeep}>{label}</T>
          </Pressable>
          <View accessible accessibilityRole="button" accessibilityLabel="구매, 준비 중"
            accessibilityState={{ disabled: true }} style={[styles.miniButton, styles.buyButton]}>
            <T w="m" size={12} color={colors.sub}>구매 · 준비 중</T>
          </View>
        </Row>
      </View>
    </View>
  );
}

/** 3줄 요약 박스 */
export function SummaryBox({ points }: { points: string[] }) {
  return (
    <View style={styles.summary}>
      <T w="b" size={13} color={colors.mintInk}>{points.length}줄 요약</T>
      {points.map((point) => (
        <Row key={point} gap={8} style={styles.point}>
          <Feather name="check" size={16} color={colors.mintInk} style={styles.check} />
          <T size={14} color={colors.body} style={styles.fill}>{point}</T>
        </Row>
      ))}
    </View>
  );
}

/** TIP 박스 */
export function TipBox({ text }: { text: string }) {
  return (
    <Row gap={12} style={styles.tip}>
      <View style={styles.tipBadge}><T w="b" size={11} color={colors.white}>TIP</T></View>
      <T size={14} color={colors.body} style={[styles.fill, styles.tipText]}>{text}</T>
    </Row>
  );
}

/** 댓글이 0개일 때 보여 주는 카드. 졸린 뽀득이는 기존 캐릭터에 감은 눈만 써요. */
export function EmptyComments() {
  return (
    <View style={styles.empty}>
      <Blob size={54} color="mint" eyes="line" towel />
      <T w="b" size={15}>아직 한마디가 없어요</T>
      <T size={12} color={colors.sub}>써 본 물건이나 나만의 팁을 처음으로 남겨 주세요</T>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  productCard: { width: 156, borderRadius: 20, backgroundColor: colors.white, overflow: 'hidden' },
  productImage: { height: 112, backgroundColor: colors.soft },
  future: { position: 'absolute', left: 8, top: 8, backgroundColor: colors.ink, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 },
  productCopy: { padding: 12, gap: 3 },
  inline: { flexDirection: 'row', gap: 14, padding: 12, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  inlineImage: { width: 88, height: 88, borderRadius: 14, backgroundColor: colors.soft, alignSelf: 'center' },
  inlineCopy: { flex: 1, gap: 3 },
  inlineActions: { marginTop: 6 },
  miniButton: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, paddingHorizontal: 10, borderRadius: 999 },
  basketButton: { backgroundColor: colors.mintBg },
  doneButton: { backgroundColor: colors.chip },
  buyButton: { backgroundColor: colors.chip, opacity: 0.8 },
  summary: { backgroundColor: colors.mintBg, borderRadius: 20, padding: 18, gap: 8 },
  point: { alignItems: 'flex-start' },
  check: { marginTop: 3 },
  tip: { alignItems: 'flex-start', backgroundColor: colors.white, borderRadius: 20, padding: 16 },
  tipBadge: { backgroundColor: colors.ink, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, marginTop: 1 },
  tipText: { lineHeight: 23 },
  empty: { alignItems: 'center', gap: 4, paddingVertical: 20, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.white },
});
