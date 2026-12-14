import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Row, T, go } from '@/components/ui';
import { bathDetailHref } from '@/services/bathDisplay';
import { magazinePhotoSource } from '@/services/magazineService';
import { colors } from '@/theme';
import type { BasketPostData, MagazinePost } from './community';
import { magazineCoverImage, magazineFixedCover, ppodeukAvatar } from './extras';
import type { MyBasket } from './MagazineParts';

// 목욕바구니 자랑 글 본문 (Figma "목욕바구니 자랑 글 · 신규")
// 상단바·댓글·하단 버튼은 article.tsx의 기존 매거진 부품을 그대로 써요.

const SHOWN = 3;
const peach = { bg: '#FDE3D6', ink: '#A4492A' };
const avatarBg = '#C3EBD9';

export function BasketPost({ post, basket, myBasket, regular, onJumpTo }: {
  post: MagazinePost;
  basket: BasketPostData;
  /** 내 목욕바구니 상태 (담기·빼기). 상세 화면과 같은 것을 받아 써요. */
  myBasket: MyBasket;
  /** 단골 목욕탕 (bath_ids 첫 번째). 없으면 안 보여요. */
  regular?: { id: string; name: string } | null;
  /** 아이템 칸으로 화면을 스크롤해요. */
  onJumpTo: (target: ComponentRef<typeof View>) => void;
}) {
  const items = basket.items;
  const [openPin, setOpenPin] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [jump, setJump] = useState<number | null>(null);
  const itemRefs = useRef(new Map<number, ComponentRef<typeof View>>());
  const cover = post.photo_paths[0];
  const shown = expanded ? items : items.slice(0, SHOWN);
  const answered = basket.qna.filter((entry) => entry.q.trim() && entry.a.trim());
  // 내 준비물에 이미 있는 물건은 처음부터 회색 "추가됨 ✓"이에요. 추가만 하고 여기서 빼지는 않아요.
  const names = items.map((item) => item.name);
  const allDone = names.length > 0 && names.every(myBasket.has);
  const allBusy = myBasket.pending.length > 1;
  const addAll = () => void myBasket.add(names.filter((name) => !myBasket.has(name)), true);

  // 핀 말풍선을 누르면 그 아이템으로 스크롤해요. "더 보기" 안에 있으면 먼저 펼쳐요.
  useEffect(() => {
    if (jump === null) return;
    const timer = setTimeout(() => {
      const target = itemRefs.current.get(jump);
      if (target) onJumpTo(target);
      setJump(null);
    }, 60);
    return () => clearTimeout(timer);
  }, [jump, expanded, onJumpTo]);

  function goToItem(index: number) {
    setOpenPin(null);
    if (index >= SHOWN) setExpanded(true);
    setJump(index);
  }

  return (
    <View style={styles.wrap}>
      {/* 바구니 사진 + 아이템 수 배지 + 상품 태그 핀 */}
      <View style={styles.photo}>
        <Image source={magazineFixedCover(post) ?? (cover ? magazinePhotoSource(cover) : magazineCoverImage(post))} contentFit="cover"
          style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
        <View style={styles.count}>
          <Feather name="shopping-bag" size={12} color={colors.white} />
          <T w="b" size={11} color={colors.white}>아이템 {items.length}</T>
        </View>
        {cover ? basket.pins.map((pin, index) => {
          const item = items[pin.item];
          if (!item) return null;
          const left = pin.x > 0.55;
          return (
            <View key={index} pointerEvents="box-none" style={[StyleSheet.absoluteFill]}>
              <Pressable accessibilityRole="button" accessibilityLabel={`${item.name} 태그`} hitSlop={8}
                onPress={() => setOpenPin(openPin === index ? null : index)}
                style={[styles.pin, { left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }]}>
                <Feather name="plus" size={14} color={colors.white} />
              </Pressable>
              {openPin === index ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`${item.name} 목록에서 보기`}
                  onPress={() => goToItem(pin.item)}
                  style={[styles.bubble, { top: `${pin.y * 100}%` },
                    left ? { right: `${(1 - pin.x) * 100}%`, marginRight: 18 } : { left: `${pin.x * 100}%`, marginLeft: 18 }]}>
                  <T w="b" size={12} lines={1}>{item.name}</T>
                  <Feather name="chevron-right" size={14} color={colors.ink} />
                </Pressable>
              ) : null}
            </View>
          );
        }) : null}
      </View>

      {/* 작성자 프로필 */}
      <Row gap={12}>
        <View style={styles.avatar} importantForAccessibility="no-hide-descendants">
          <Image source={ppodeukAvatar} contentFit="contain" style={styles.avatarImage} />
        </View>
        <View style={styles.fill}>
          <Row gap={6}>
            <T w="b" size={15}>{post.author_name}</T>
            {basket.sample ? <View style={styles.sample}><T w="b" size={10} color={colors.sub}>전시용 예시</T></View> : null}
          </Row>
          <Row gap={4} wrap>
            {basket.years ? <T w="m" size={12} color={colors.mintInk}>목욕 {basket.years}년차</T> : null}
            {basket.years && regular ? <T size={12} color={colors.sub}>·</T> : null}
            {regular ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`단골 목욕탕 ${regular.name} 보기`}
                onPress={() => go(bathDetailHref('curated', regular.id))}>
                <Row gap={3}>
                  <Feather name="map-pin" size={12} color={colors.sub} />
                  <T size={12} color={colors.sub}>단골 {regular.name}</T>
                </Row>
              </Pressable>
            ) : null}
          </Row>
        </View>
      </Row>

      {/* 제목 + 해시태그 */}
      <View style={styles.head}>
        <T w="x" size={24} style={styles.title}>{post.title}</T>
        {post.tags.length ? <T w="m" size={13} color={colors.sub}>{post.tags.map((tag) => `#${tag}`).join('  ')}</T> : null}
      </View>

      {/* 인터뷰 Q&A + 인용문 */}
      {answered.length || basket.quote ? (
        <View style={styles.interview}>
          {answered.map((entry) => (
            <View key={entry.q} style={styles.qa}>
              <T w="x" size={16}>Q. {entry.q}</T>
              <T size={15} color={colors.body} style={styles.answer}>{entry.a}</T>
            </View>
          ))}
          {basket.quote ? (
            <View style={styles.quote}>
              <View style={styles.quoteBar} />
              <T w="b" size={17} style={styles.fill}>“{basket.quote}”</T>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* 바구니 속 아이템 */}
      {items.length ? (
        <View style={styles.list}>
          <Row style={styles.between}>
            <T w="x" size={20}>바구니 속 아이템 {items.length}</T>
            <Pressable accessibilityRole="button"
              accessibilityLabel={allDone ? '아이템 전부 준비물에 추가됨' : '아이템 전부 내 준비물에 추가'}
              accessibilityState={{ selected: allDone, disabled: allBusy || allDone }} disabled={allBusy || allDone}
              onPress={addAll} style={[styles.addAll, allBusy && styles.dim, allDone && styles.doneButton]}>
              {allDone ? null : <Feather name="shopping-bag" size={13} color={colors.white} />}
              <T w="b" size={12} color={allDone ? colors.sub : colors.white}>
                {allBusy ? '추가 중…' : allDone ? '추가됨 ✓' : '전부 준비물에 추가'}
              </T>
            </Pressable>
          </Row>
          {shown.map((item, index) => {
            const done = myBasket.has(item.name);
            const busy = myBasket.pending.includes(item.name.trim());
            const photo = item.photo !== undefined ? post.photo_paths[item.photo] : undefined;
            return (
              <View key={index} ref={(node) => { if (node) itemRefs.current.set(index, node); else itemRefs.current.delete(index); }}
                style={styles.item}>
                {photo ? <Image source={magazinePhotoSource(photo)} contentFit="cover" style={styles.itemImage} />
                  : <View style={[styles.itemImage, styles.itemEmpty]}><Feather name="image" size={20} color={colors.sub} /></View>}
                <View style={styles.fill}>
                  <Row gap={6} wrap>
                    <T w="b" size={14}>{item.name}</T>
                    {item.self_paid ? <View style={styles.own}><T w="b" size={10} color={colors.mintInk}>내돈내산</T></View> : null}
                  </Row>
                  {item.memo ? <T size={12} color={colors.sub}>{item.memo}</T> : null}
                </View>
                <Pressable accessibilityRole="button" disabled={busy || done} accessibilityState={{ selected: done, disabled: busy || done }}
                  accessibilityLabel={done ? `${item.name} 준비물에 추가됨` : `${item.name} 내 준비물에 추가`}
                  onPress={() => void myBasket.add([item.name])} style={[styles.addOne, done && styles.doneButton]}>
                  <T w="b" size={11} color={done ? colors.sub : colors.mintInk}>
                    {busy ? '추가 중…' : done ? '추가됨 ✓' : '+ 내 준비물에 추가'}
                  </T>
                </Pressable>
              </View>
            );
          })}
          {items.length > SHOWN ? (
            <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={styles.more}>
              <T w="m" size={13} color={colors.body}>{expanded ? '접기' : `아이템 ${items.length - SHOWN}개 더 보기`}</T>
              <Feather name={expanded ? 'chevron-up' : 'chevron-right'} size={14} color={colors.body} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <Pressable accessibilityRole="button" style={styles.cta}
        onPress={() => go({ pathname: '/magazine-write', params: { mode: 'basket' } })}>
        <T w="b" size={15} color={peach.ink}>나도 내 바구니 자랑하기</T>
        <Feather name="chevron-right" size={16} color={peach.ink} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 22 },
  fill: { flex: 1 },
  between: { justifyContent: 'space-between' },
  dim: { opacity: 0.6 },
  photo: { aspectRatio: 1, borderRadius: 28, overflow: 'hidden', backgroundColor: colors.soft },
  count: { position: 'absolute', left: 16, top: 16, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: '#111111B3' },
  pin: { position: 'absolute', width: 28, height: 28, marginLeft: -14, marginTop: -14, borderRadius: 14, borderWidth: 2, borderColor: colors.white, backgroundColor: '#111111D9', alignItems: 'center', justifyContent: 'center' },
  bubble: { position: 'absolute', marginTop: -18, maxWidth: 200, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 12, paddingRight: 8, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.white, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: avatarBg, alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: 40, height: 32 },
  sample: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: colors.chip },
  head: { gap: 8, marginTop: -4 },
  title: { lineHeight: 31 },
  interview: { gap: 18 },
  qa: { gap: 6 },
  answer: { lineHeight: 26 },
  quote: { flexDirection: 'row', gap: 12, padding: 18, borderRadius: 20, backgroundColor: colors.white },
  quoteBar: { width: 4, borderRadius: 2, backgroundColor: '#4DBE9E' },
  list: { gap: 12 },
  addAll: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.ink },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: colors.white },
  itemImage: { width: 64, height: 64, borderRadius: 14 },
  itemEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft },
  own: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: '#E2F4EB' },
  doneButton: { backgroundColor: colors.chip },
  addOne: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.mintBg },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.line },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 18, borderRadius: 20, backgroundColor: peach.bg },
});
