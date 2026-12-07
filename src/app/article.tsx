import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Basket } from '@/components/Basket';
import { Blob } from '@/components/Blob';
import { Row, RoundButton, T, Tile, go } from '@/components/ui';
import { colors } from '@/theme';

const ITEMS = [
  { name: '초록 이태리 때타월', note: '세신 전 불림 10분이 핵심', c: '#6CD6B6' },
  { name: '약산성 바디워시', note: '냉탕 후 당김이 덜해요', c: '#6FB4EC' },
  { name: '고보습 바디크림', note: '탈의실에서 바로 바르기', c: '#EDE8DD' },
];

// 15 매거진 글
export default function Article() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }} showsVerticalScrollIndicator={false}>
        <View style={{ height: 200 + insets.top, paddingTop: insets.top, backgroundColor: '#FFF1F7', borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' }}>
          <Row style={{ justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10 }}>
            <RoundButton icon="chevron-left" label="뒤로" />
            <RoundButton icon="bookmark" label="저장" onPress={() => {}} />
          </Row>
          <View style={{ position: 'absolute', bottom: 6, left: 0, right: 0, alignItems: 'center' }}><Basket width={200} /></View>
        </View>

        <View style={{ paddingHorizontal: 24, paddingTop: 18 }}>
          <T w="b" size={12} color={colors.mintInk}>목욕바구니</T>
          <T w="x" size={22} style={{ marginTop: 4 }}>{'겨울 냉탕러의 목욕바구니,\n7가지 필수템'}</T>
          <Row gap={10} style={{ marginTop: 12 }}>
            <Blob size={34} color="yellow" eyes="none" />
            <View style={{ flex: 1 }}>
              <T w="b" size={13}>세신러버</T>
              <T size={11} color={colors.sub}>공개 기록 86개 · 조회 1.2만</T>
            </View>
            <Pressable onPress={() => go('/profile')} style={{ height: 34, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: colors.ink, justifyContent: 'center' }}>
              <T w="b" size={12}>프로필</T>
            </Pressable>
          </Row>
          <T size={14} color={colors.body} style={{ marginTop: 14, lineHeight: 24 }}>
            냉탕 세 바퀴 돌고 나면 피부가 바짝 당기더라고요. 그래서 겨울엔 바구니 구성을 &apos;보습&apos; 위주로 바꿨어요.
          </T>
        </View>

        <View style={{ paddingHorizontal: 24, paddingTop: 16 }}>
          <T w="b" size={14}>바구니 속 아이템</T>
          <View style={{ gap: 8, marginTop: 10 }}>
            {ITEMS.map((it) => (
              <Row key={it.name} gap={12} style={{ padding: 10, borderRadius: 16, backgroundColor: colors.white }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: it.c }} />
                <View style={{ flex: 1 }}>
                  <T w="b" size={14}>{it.name}</T>
                  <T size={11} color={colors.sub}>{it.note}</T>
                </View>
                <View style={{ height: 30, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.chip, justifyContent: 'center' }}><T w="b" size={12}>구매</T></View>
              </Row>
            ))}
          </View>
          <T size={11} color={colors.sub} style={{ marginTop: 8 }}>구매 링크는 제휴 링크로, 판매 수익 일부가 에디터에게 돌아가요</T>
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={{ position: 'absolute', left: 24, right: 24, bottom: 12 }}>
        <Pressable onPress={() => go('/detail')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 14, borderRadius: 20, backgroundColor: colors.ink }}>
          <Tile color="#BFE9DD" cell={10} radius={12} style={{ width: 40, height: 40 }} />
          <View style={{ flex: 1 }}>
            <T size={11} color="#B8B8B8">이 바구니를 들고 간 곳</T>
            <T w="b" size={14} color={colors.white}>을지로 청수탕</T>
          </View>
          <Feather name="chevron-right" size={18} color={colors.white} />
        </Pressable>
      </SafeAreaView>
    </View>
  );
}
