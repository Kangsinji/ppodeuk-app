import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { PillButton, Row, Screen, T, TopBar, Tag } from '@/components/ui';
import { colors } from '@/theme';
import { router, useLocalSearchParams } from 'expo-router';

const ITEMS = [
  { name: '샴푸·린스', why: '청수탕엔 없어요' },
  { name: '때타월', why: '내 바구니 필수템' },
  { name: '현금 1,000원', why: '드라이기가 유료예요' },
  { name: '바디로션', why: '냉탕 후 당김 방지 · 내 바구니' },
  { name: '머리끈', why: '내 바구니 필수템' },
];

// 04 바구니 체크리스트
export default function Checklist() {
  const { bath } = useLocalSearchParams<{ bath?: string }>();
  const [done, setDone] = useState<string[]>(bath ? [] : ['때타월']);
  const items = bath ? ITEMS.filter((item) => item.name !== '현금 1,000원') : ITEMS;
  const toggle = (n: string) => setDone((d) => (d.includes(n) ? d.filter((x) => x !== n) : [...d, n]));
  return (
    <Screen>
      <TopBar title="바구니 챙기기" />
      <View style={{ marginHorizontal: 24, marginTop: 14, padding: 18, borderRadius: 24, backgroundColor: '#FFF1F7', overflow: 'hidden', minHeight: 100 }}>
        <View style={{ maxWidth: 190 }}>
          <T w="x" size={20}>{`${bath || '을지로 청수탕'}\n갈 준비`}</T>
          <T size={12} color="#5A3446" style={{ marginTop: 6 }}>{bath ? '방문할 때 챙겨갈 준비물을 확인해요' : '비치품 정보를 보고 내 바구니에서 골랐어요'}</T>
        </View>
        <View style={{ position: 'absolute', right: 16, bottom: 14, width: 104, height: 52, borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomLeftRadius: 22, borderBottomRightRadius: 22, backgroundColor: '#F48BC0' }} />
        <View style={{ position: 'absolute', right: 58, bottom: 52, width: 20, height: 44, borderRadius: 7, backgroundColor: '#6FB4EC', transform: [{ rotate: '-8deg' }] }} />
        <View style={{ position: 'absolute', right: 30, bottom: 50, width: 24, height: 40, borderRadius: 8, backgroundColor: '#6CD6B6', transform: [{ rotate: '10deg' }] }} />
      </View>

      <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, marginTop: 18 }}>
        <T w="b" size={15}>챙겨갈 것</T>
        <T w="b" size={12} color={colors.mintInk}>{done.length} / {items.length} 챙김</T>
      </Row>
      <View style={{ paddingHorizontal: 24, marginTop: 8, gap: 6 }}>
        {items.map((it) => {
          const on = done.includes(it.name);
          return (
            <Pressable key={it.name} onPress={() => toggle(it.name)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.white }}>
              <View style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.ink : colors.white, borderWidth: on ? 0 : 2, borderColor: '#CFCBC3' }}>
                {on ? <Feather name="check" size={14} color={colors.white} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <T w="b" size={14}>{it.name}</T>
                <T size={11} color={colors.sub}>{bath ? '개인 준비물' : it.why}</T>
              </View>
            </Pressable>
          );
        })}
      </View>

      {!bath ? <View style={{ paddingHorizontal: 24, marginTop: 16 }}>
        <T w="b" size={15}>두고 가도 돼요</T>
        <Row gap={6} wrap style={{ marginTop: 8 }}>
          <Tag label="수건 · 2장 제공" bg={colors.chip} color="#3A3A3A" />
          <Tag label="바디워시 · 비치" bg={colors.chip} color="#3A3A3A" />
          <Tag label="카드 결제 가능" bg={colors.chip} color="#3A3A3A" />
        </Row>
      </View> : null}
      <View style={{ paddingHorizontal: 24, marginTop: 24 }}>
        <PillButton label="다 챙겼어요" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
