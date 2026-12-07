import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { OwnerNav } from '@/components/OwnerNav';
import { Card, Row, Screen, T } from '@/components/ui';
import { colors, fonts } from '@/theme';

const USES = [['냉탕요정 · 바나나우유', '오늘 15:48'], ['세신러버 · 바나나우유', '12.04 08:12'], ['새벽목욕 · 바나나우유', '12.01 06:40']];

// 19 쿠폰 설정 · 확인 코드
export default function OwnerCoupon() {
  const [n, setN] = useState('5장');
  const [gift, setGift] = useState('바나나우유 1개');
  const [code, setCode] = useState('4821');
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={110}>
        <View style={{ paddingHorizontal: 24, paddingTop: 12 }}>
          <T w="x" size={24}>입장권 쿠폰</T>
          <T size={13} color={colors.sub} style={{ marginTop: 4 }}>앱 입장권이 모이면 손님에게 쿠폰이 열려요. 결제는 지금처럼 카운터에서.</T>
        </View>

        <Card style={{ marginHorizontal: 24, marginTop: 16 }}>
          <T w="b" size={13}>입장권 몇 장 모이면 줄까요?</T>
          <Row gap={6} style={{ marginTop: 8 }}>
            {['5장', '7장', '10장'].map((x) => (
              <Pressable key={x} onPress={() => setN(x)} accessibilityState={{ selected: n === x }} style={{ flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: n === x ? colors.ink : colors.soft }}>
                <T w={n === x ? 'b' : 'r'} size={14} color={n === x ? colors.white : colors.body}>{x}</T>
              </Pressable>
            ))}
          </Row>
          <T w="b" size={13} style={{ marginTop: 12 }}>혜택</T>
          <TextInput accessibilityLabel="혜택" value={gift} onChangeText={setGift} style={{ marginTop: 6, height: 42, borderRadius: 10, backgroundColor: colors.soft, paddingHorizontal: 12, fontSize: 15, color: colors.ink, fontFamily: fonts.r }} />
          <T size={12} color={colors.sub} style={{ marginTop: 8 }}>유효기간 2027.03.31 · 지금 모으는 손님 52명</T>
        </Card>

        <View style={{ marginHorizontal: 24, marginTop: 10, padding: 16, borderRadius: 20, backgroundColor: colors.ink }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T w="b" size={13} color={colors.white}>매장 확인 코드</T>
            <Pressable onPress={() => setCode(String(1000 + Math.floor(Math.random() * 9000)))} style={{ height: 30, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.16)', justifyContent: 'center' }}>
              <T size={12} color={colors.white}>새 코드 만들기</T>
            </Pressable>
          </Row>
          <T w="x" size={36} color={colors.white} style={{ letterSpacing: 14, lineHeight: 48, marginTop: 6 }}>{code}</T>
          <T size={12} color="#B8B8B8">손님 화면에 이 코드를 눌러주면 쿠폰이 사용돼요</T>
        </View>

        <Card style={{ marginHorizontal: 24, marginTop: 10 }}>
          <T w="b" size={13}>최근 사용 내역</T>
          {USES.map(([w, t]) => (
            <Row key={w} style={{ justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.soft }}>
              <T size={13}>{w}</T><T size={13} color={colors.sub}>{t}</T>
            </Row>
          ))}
        </Card>
      </Screen>
      <OwnerNav active="coupon" />
    </View>
  );
}
