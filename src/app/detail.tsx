import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Blob } from '@/components/Blob';
import { Card, PillButton, Row, RoundButton, T, Tile, go } from '@/components/ui';
import { BlobColor, colors } from '@/theme';

const FAC: Record<string, string> = {
  '여탕': '냉탕 16℃ · 열탕 42℃ · 건식 사우나 · 세신',
  '남탕': '냉탕 15℃ · 열탕 43℃ · 습식 사우나 · 세신',
};
const AMEN: [string, boolean][] = [['수건 2장', true], ['바디워시', true], ['카드 결제', true], ['샴푸·린스 없음', false], ['드라이기 유료', false]];
const LOGS: { name: string; note: string; color: BlobColor; happy: boolean }[] = [
  { name: '냉탕요정', note: '냉탕 3세트 최고', color: 'mint', happy: true },
  { name: '세신러버', note: '세신 예약 필수', color: 'rose', happy: true },
  { name: '새벽목욕', note: '6시 전세 목욕', color: 'lemon', happy: false },
];

// 03 목욕탕 상세
export default function Detail() {
  const [g, setG] = useState<'여탕' | '남탕'>('여탕');
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <Tile color="#BFE9DD" cell={24} style={{ height: 200 + insets.top, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, paddingTop: insets.top }}>
          <Row style={{ justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10 }}>
            <RoundButton icon="chevron-left" label="뒤로" />
            <RoundButton icon="bookmark" label="가고 싶어요에 저장" onPress={() => {}} />
          </Row>
          <View style={{ alignItems: 'center', marginTop: 4 }}><Blob size={112} color="mint" towel /></View>
        </Tile>

        <View style={{ paddingHorizontal: 24, paddingTop: 16 }}>
          <T size={12} color={colors.sub}>대중목욕탕 · 을지로3가 · 0.8km</T>
          <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <T w="x" size={23}>을지로 청수탕</T>
            <T size={12} color={colors.body}>진심러 기록 <T w="b" size={12}>213</T></T>
          </Row>
        </View>

        <View style={{ marginHorizontal: 24, marginTop: 12, padding: 4, borderRadius: 999, backgroundColor: colors.chip, flexDirection: 'row' }}>
          {(['여탕', '남탕'] as const).map((n) => (
            <Pressable key={n} onPress={() => setG(n)} accessibilityState={{ selected: g === n }}
              style={{ flex: 1, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: g === n ? colors.white : 'transparent' }}>
              <T w={g === n ? 'b' : 'r'} size={13} color={g === n ? colors.ink : colors.sub}>{n}</T>
            </Pressable>
          ))}
        </View>
        <T size={13} color={colors.body} style={{ textAlign: 'center', marginTop: 8 }}>{FAC[g]}</T>

        <Card style={{ marginHorizontal: 24, marginTop: 12, flexDirection: 'row', paddingVertical: 12 }}>
          {[['영업', '06:00–21:00'], ['입욕료', '9,000원'], ['세신', '25,000원']].map(([k, v]) => (
            <View key={k} style={{ flex: 1 }}><T size={11} color={colors.sub}>{k}</T><T w="b" size={13}>{v}</T></View>
          ))}
        </Card>

        <View style={{ paddingHorizontal: 24, paddingTop: 14 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T w="b" size={14}>비치품 · 결제</T>
            <T size={11} color={colors.sub}>12.04 사장님 확인</T>
          </Row>
          <Row gap={6} wrap style={{ marginTop: 8 }}>
            {AMEN.map(([n, ok]) => (
              <View key={n} style={{ height: 30, paddingHorizontal: 11, borderRadius: 999, justifyContent: 'center', backgroundColor: ok ? colors.mintBg : colors.white, borderWidth: ok ? 0 : 1, borderColor: colors.line }}>
                <T size={12} color={ok ? colors.mintDeep : colors.sub}><T w="x" size={12} color={ok ? colors.mintDeep : colors.sub}>{ok ? '✓ ' : '✕ '}</T>{n}</T>
              </View>
            ))}
          </Row>
        </View>

        <View style={{ paddingHorizontal: 24, paddingTop: 14 }}>
          <T w="b" size={14}>이곳을 다녀간 진심러들</T>
          <Row gap={8} style={{ marginTop: 8, alignItems: 'stretch' }}>
            {LOGS.map((l) => (
              <Pressable key={l.name} onPress={() => go('/profile')} style={{ flex: 1, backgroundColor: colors.white, borderRadius: 16, padding: 8 }}>
                <Tile color="#BFE9DD" cell={10} radius={10} style={{ height: 50, alignItems: 'center', justifyContent: 'center' }}>
                  <Blob size={34} color={l.color} eyes={l.happy ? 'line' : 'dot'} />
                </Tile>
                <T w="b" size={12} style={{ marginTop: 6 }}>{l.name}</T>
                <T size={11} color={colors.sub} lines={1}>{l.note}</T>
              </Pressable>
            ))}
          </Row>
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.bg }}>
        <Row gap={8} style={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: 10 }}>
          <PillButton kind="outline" label="바구니 챙기기" onPress={() => go({ pathname: '/checklist', params: { demo: '1' } })} />
          <PillButton label="다녀왔어요 · 인증" onPress={() => go('/verify')} style={{ flex: 1 }} />
        </Row>
      </SafeAreaView>
    </View>
  );
}
