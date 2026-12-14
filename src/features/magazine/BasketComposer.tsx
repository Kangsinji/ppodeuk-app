import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Chip, Row, SoftChip, T } from '@/components/ui';
import { colors, fonts } from '@/theme';
import { basketQuestions, type BasketPostData, type BasketPostItem } from './community';

// 매거진 글쓰기의 "바구니 자랑" 모드 입력 칸이에요.

export const BASKET_LIMITS = { items: 20, name: 30, memo: 40, answer: 300, quote: 80, minAnswers: 2 };

export function newBasketData(names: string[] = []): BasketPostData {
  return {
    items: names.slice(0, BASKET_LIMITS.items).map((name) => ({ name })),
    pins: [],
    qna: basketQuestions.map((q) => ({ q, a: '' })),
  };
}

/** 글쓰기에서 사진 하나를 빼면 아이템 사진 번호와 핀을 맞춰 줘요. 첫 사진(바구니 사진)이 빠지면 핀도 지워요. */
export function removeBasketPhoto(basket: BasketPostData, removed: number): BasketPostData {
  return {
    ...basket,
    pins: removed === 0 ? [] : basket.pins,
    items: basket.items.map(({ photo, ...item }) => photo === undefined || photo === removed ? item
      : { ...item, photo: photo > removed ? photo - 1 : photo }),
  };
}

/** 저장할 때 빈 칸을 정리해요. */
export function cleanBasketData(basket: BasketPostData, years: string): BasketPostData {
  const items = basket.items.map((item) => ({ ...item, name: item.name.trim(), memo: item.memo?.trim() || undefined }))
    .filter((item) => item.name);
  const keep = basket.items.flatMap((item, index) => item.name.trim() ? [index] : []);
  const yearNumber = Number(years);
  return {
    years: yearNumber > 0 ? yearNumber : undefined,
    items,
    pins: basket.pins.flatMap((pin) => keep.includes(pin.item) ? [{ ...pin, item: keep.indexOf(pin.item) }] : []),
    qna: basket.qna.map((entry) => ({ q: entry.q, a: entry.a.trim() })).filter((entry) => entry.a),
    quote: basket.quote?.trim() || undefined,
  };
}

/** 검색과 예전 앱을 위해 본문(body)에도 같은 내용을 글로 적어 둬요. */
export function basketBody(basket: BasketPostData) {
  return [
    ...basket.qna.map((entry) => `Q. ${entry.q}\n${entry.a}`),
    basket.quote ? `“${basket.quote}”` : '',
    basket.items.length ? `바구니 속 아이템 ${basket.items.length}개\n`
      + basket.items.map((item) => `· ${item.name}${item.memo ? ` — ${item.memo}` : ''}`).join('\n') : '',
  ].filter(Boolean).join('\n\n');
}

export function BasketComposer({ basket, onChange, years, onYears, photos, disabled }: {
  basket: BasketPostData;
  onChange: (next: BasketPostData) => void;
  years: string;
  onYears: (value: string) => void;
  /** 글에 넣은 사진 주소. 첫 사진이 바구니 사진이에요. */
  photos: string[];
  disabled: boolean;
}) {
  const [newItem, setNewItem] = useState('');
  const [pinItem, setPinItem] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const items = basket.items;

  function setItem(index: number, change: Partial<BasketPostItem>) {
    onChange({ ...basket, items: items.map((item, i) => i === index ? { ...item, ...change } : item) });
  }
  function removeItem(index: number) {
    onChange({
      ...basket,
      items: items.filter((_, i) => i !== index),
      pins: basket.pins.filter((pin) => pin.item !== index).map((pin) => pin.item > index ? { ...pin, item: pin.item - 1 } : pin),
    });
    setPinItem(0);
  }
  function addItem() {
    const name = newItem.trim();
    if (!name || items.length >= BASKET_LIMITS.items || items.some((item) => item.name.trim() === name)) return;
    onChange({ ...basket, items: [...items, { name }] });
    setNewItem('');
  }
  function placePin(x: number, y: number) {
    if (!items[pinItem] || !size.width || !size.height) return;
    const pin = { item: pinItem, x: Math.min(0.95, Math.max(0.05, x / size.width)), y: Math.min(0.95, Math.max(0.05, y / size.height)) };
    onChange({ ...basket, pins: [...basket.pins.filter((p) => p.item !== pinItem), pin] });
  }

  return (
    <View style={styles.box}>
      <T w="x" size={18}>바구니 자랑</T>

      <View style={styles.field}>
        <T w="b">목욕 몇 년차예요?</T>
        <Row gap={8}>
          <TextInput accessibilityLabel="목욕 경력(년)" placeholder="예: 15" keyboardType="number-pad" maxLength={2}
            editable={!disabled} value={years} onChangeText={(value) => onYears(value.replace(/\D/g, ''))}
            style={[styles.input, styles.years]} />
          <T color={colors.sub}>년차 (적지 않아도 돼요)</T>
        </Row>
      </View>

      <View style={styles.field}>
        <T w="b">바구니 속 아이템 ({items.length}/{BASKET_LIMITS.items})</T>
        <T size={12} color={colors.sub}>내 목욕바구니에서 불러왔어요. 메모와 사진은 골라서 넣어 주세요.</T>
        {items.map((item, index) => (
          <View key={index} style={styles.item}>
            <Row gap={8}>
              <TextInput accessibilityLabel={`아이템 ${index + 1} 이름`} maxLength={BASKET_LIMITS.name} editable={!disabled}
                value={item.name} onChangeText={(name) => setItem(index, { name })} style={[styles.input, styles.fill, styles.name]} />
              <Pressable accessibilityRole="button" accessibilityLabel={`${item.name} 빼기`} hitSlop={8} disabled={disabled}
                onPress={() => removeItem(index)}><Feather name="x" size={20} color={colors.sub} /></Pressable>
            </Row>
            <TextInput accessibilityLabel={`${item.name} 한 줄 메모`} placeholder="한 줄 메모 (예: 15년째 같은 거 써요)"
              maxLength={BASKET_LIMITS.memo} editable={!disabled} value={item.memo ?? ''}
              onChangeText={(memo) => setItem(index, { memo })} style={[styles.input, styles.memo]} />
            <Row gap={6} wrap>
              <Chip size="s" tone="mint" label="내돈내산" on={!!item.self_paid}
                onPress={() => !disabled && setItem(index, { self_paid: !item.self_paid })} />
              {photos.length ? <T size={12} color={colors.sub}>· 사진</T> : null}
              {photos.map((uri, photo) => (
                <Pressable key={uri + photo} accessibilityRole="button" accessibilityLabel={`${item.name} 사진으로 ${photo + 1}번 사진 쓰기`}
                  accessibilityState={{ selected: item.photo === photo }} disabled={disabled}
                  onPress={() => setItem(index, { photo: item.photo === photo ? undefined : photo })}>
                  <Image source={uri} cachePolicy="none" style={[styles.thumb, item.photo === photo && styles.thumbOn]} />
                </Pressable>
              ))}
            </Row>
          </View>
        ))}
        {items.length < BASKET_LIMITS.items ? (
          <Row gap={8}>
            <TextInput accessibilityLabel="아이템 추가" placeholder="아이템 이름" maxLength={BASKET_LIMITS.name} editable={!disabled}
              value={newItem} onChangeText={setNewItem} onSubmitEditing={addItem} style={[styles.input, styles.fill]} />
            <SoftChip label="+ 추가" onPress={addItem} />
          </Row>
        ) : null}
      </View>

      <View style={styles.field}>
        <T w="b">사진에 아이템 표시하기</T>
        {!photos[0] ? <T size={12} color={colors.sub}>사진을 넣으면 첫 사진(바구니 사진) 위에 아이템 위치를 찍을 수 있어요.</T> : (
          <>
            <T size={12} color={colors.sub}>아이템을 고르고 사진에서 그 물건이 있는 곳을 눌러 주세요. 다시 누르면 옮겨져요.</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pinChips}>
              {items.map((item, index) => (
                <Chip key={index} size="s" label={(basket.pins.some((pin) => pin.item === index) ? '📍 ' : '') + (item.name || `아이템 ${index + 1}`)}
                  on={pinItem === index} onPress={() => setPinItem(index)} />
              ))}
            </ScrollView>
            <Pressable accessibilityRole="button" accessibilityLabel={`${items[pinItem]?.name ?? '아이템'} 위치를 사진에 표시하기`}
              disabled={disabled || !items.length} style={styles.photo}
              onLayout={(event) => setSize({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
              onPress={(event) => placePin(event.nativeEvent.locationX, event.nativeEvent.locationY)}>
              <Image source={photos[0]} cachePolicy="none" contentFit="cover" style={StyleSheet.absoluteFill} pointerEvents="none" />
              {basket.pins.map((pin) => (
                <View key={pin.item} pointerEvents="none"
                  style={[styles.pin, pin.item === pinItem && styles.pinOn, { left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }]}>
                  <Feather name="plus" size={12} color={colors.white} />
                </View>
              ))}
            </Pressable>
            {basket.pins.some((pin) => pin.item === pinItem) ? (
              <Pressable accessibilityRole="button" disabled={disabled} style={styles.clear}
                onPress={() => onChange({ ...basket, pins: basket.pins.filter((pin) => pin.item !== pinItem) })}>
                <T size={12} color={colors.sub}>이 아이템 표시 지우기</T>
              </Pressable>
            ) : null}
          </>
        )}
      </View>

      <View style={styles.field}>
        <T w="b">인터뷰 (2개 이상 답해 주세요)</T>
        {basket.qna.map((entry, index) => (
          <View key={entry.q} style={styles.qa}>
            <T w="b" size={13}>Q. {entry.q}</T>
            <TextInput accessibilityLabel={entry.q} placeholder="답을 적어 주세요" multiline maxLength={BASKET_LIMITS.answer}
              editable={!disabled} value={entry.a}
              onChangeText={(a) => onChange({ ...basket, qna: basket.qna.map((item, i) => i === index ? { ...item, a } : item) })}
              style={[styles.input, styles.answer]} />
          </View>
        ))}
      </View>

      <View style={styles.field}>
        <T w="b">한 줄 자랑 (선택)</T>
        <TextInput accessibilityLabel="한 줄 자랑" placeholder="예: 바구니는 가벼울수록 목욕탕에 자주 가게 돼요." maxLength={BASKET_LIMITS.quote}
          editable={!disabled} value={basket.quote ?? ''} onChangeText={(quote) => onChange({ ...basket, quote })} style={styles.input} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 18, padding: 16, borderRadius: 22, backgroundColor: colors.white },
  field: { gap: 8 },
  fill: { flex: 1 },
  input: { backgroundColor: colors.bg, borderRadius: 14, padding: 12, color: colors.ink },
  years: { width: 80, textAlign: 'center' },
  item: { gap: 8, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.line },
  name: { fontFamily: fonts.b },
  memo: { paddingVertical: 10 },
  thumb: { width: 34, height: 34, borderRadius: 8, opacity: 0.55 },
  thumbOn: { opacity: 1, borderWidth: 2, borderColor: colors.mintInk },
  pinChips: { gap: 6 },
  photo: { aspectRatio: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.soft },
  pin: { position: 'absolute', width: 24, height: 24, marginLeft: -12, marginTop: -12, borderRadius: 12, borderWidth: 2, borderColor: colors.white, backgroundColor: '#111111D9', alignItems: 'center', justifyContent: 'center' },
  pinOn: { backgroundColor: colors.mintInk },
  clear: { alignSelf: 'flex-start', paddingVertical: 4 },
  qa: { gap: 6 },
  answer: { minHeight: 70, textAlignVertical: 'top' },
});
