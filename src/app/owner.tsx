import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { OwnerNav } from '@/components/OwnerNav';
import { Card, Row, Screen, T, go } from '@/components/ui';
import { colors } from '@/theme';

const HELP: Record<string, string> = {
  '정상 영업': '모든 시설 정상 운영 중으로 표시돼요',
  '냉탕 점검': '상세 페이지에 "오늘 냉탕 점검 중" 배너가 떠요',
  '임시 휴무': '오늘은 추천과 지도에서 휴무로 표시돼요',
};
const KW: [string, number][] = [['냉탕 진심', 87], ['레트로 감성', 64], ['세신 맛집', 41]];

// 17 사장님 홈
export default function OwnerHome() {
  const [st, setSt] = useState('정상 영업');
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={110}>
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12 }}>
          <View>
            <View style={{ alignSelf: 'flex-start', height: 24, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}><T w="b" size={11} color={colors.white}>사장님 모드</T></View>
            <T w="x" size={24} style={{ marginTop: 6 }}>을지로 청수탕</T>
          </View>
          <Row gap={6}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.mintInk }} /><T w="b" size={13} color={colors.mintInk}>영업 중</T></Row>
        </Row>

        <Card style={{ marginHorizontal: 24, marginTop: 16 }}>
          <T w="b" size={13}>오늘 손님에게 보이는 상태</T>
          <Row gap={6} style={{ marginTop: 10 }}>
            {Object.keys(HELP).map((n) => (
              <Pressable key={n} onPress={() => setSt(n)} accessibilityState={{ selected: st === n }} style={{ flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: st === n ? colors.ink : colors.soft }}>
                <T w={st === n ? 'b' : 'm'} size={13} color={st === n ? colors.white : colors.body}>{n}</T>
              </Pressable>
            ))}
          </Row>
          <T size={12} color={colors.sub} style={{ marginTop: 8 }}>{HELP[st]}</T>
        </Card>

        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, marginTop: 18 }}>
          <T w="b" size={15}>이번 주 우리 목욕탕</T>
          <T size={12} color={colors.sub}>11.30 – 12.06</T>
        </Row>
        <Row gap={8} style={{ paddingHorizontal: 24, marginTop: 10 }}>
          <Card style={{ flex: 1, padding: 14 }}><T size={12} color={colors.sub}>앱 방문 인증</T><T w="x" size={24}>86 <T w="b" size={12} color={colors.mintInk}>+12</T></T></Card>
          <Card style={{ flex: 1, padding: 14 }}><T size={12} color={colors.sub}>쿠폰 사용</T><T w="x" size={24}>14</T></Card>
        </Row>

        <Pressable onPress={() => go('/owner/edit')} style={{ marginHorizontal: 24, marginTop: 10, padding: 12, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#FFF4D6', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <T w="b" size={12} color="#7A5200">손님 제보 1건</T>
            <T size={13}>&quot;드라이기 이제 무료예요&quot; · 정보 확인하기</T>
          </View>
          <Feather name="chevron-right" size={18} color={colors.ink} />
        </Pressable>

        <Card style={{ marginHorizontal: 24, marginTop: 10 }}>
          <T w="b" size={13}>손님들이 꼽은 우리 가게 키워드</T>
          <View style={{ gap: 8, marginTop: 10 }}>
            {KW.map(([k, n]) => (
              <Row key={k} gap={10}>
                <T size={12} style={{ width: 76 }}>{k}</T>
                <View style={{ flex: 1, height: 8, borderRadius: 8, backgroundColor: colors.soft }}><View style={{ width: `${n}%`, height: 8, borderRadius: 8, backgroundColor: '#4FC2A5' }} /></View>
                <T size={12} style={{ width: 24, textAlign: 'right' }}>{n}</T>
              </Row>
            ))}
          </View>
        </Card>

        <Card style={{ marginHorizontal: 24, marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }}>
          <View style={{ flex: 1 }}>
            <T size={12} color={colors.sub}>새 공개 기록 3개 · 답글 기다리는 중</T>
            <T size={13} lines={1}>&quot;냉탕 물이 정말 차가워서 머리가 맑아져요&quot;</T>
          </View>
          <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}><T w="b" size={12} color={colors.white}>답글</T></View>
        </Card>

        <Pressable onPress={() => go('/home')} style={{ alignSelf: 'center', marginTop: 16, padding: 10 }}>
          <T size={13} color={colors.sub} style={{ textDecorationLine: 'underline' }}>손님 화면으로 돌아가기</T>
        </Pressable>
      </Screen>
      <OwnerNav active="home" />
    </View>
  );
}
