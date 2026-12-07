import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Basket } from '@/components/Basket';
import { Blob } from '@/components/Blob';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { Row, RoundButton, Screen, SoftChip, T, Tile, go } from '@/components/ui';
import { colors } from '@/theme';

const POSTS = [
  { series: '홈배스', title: '욕조 없는 원룸, 간이 욕조 3종 써봤어요', meta: '반신욕장인 · 조회 1.8만', c: '#FFE6D6', tile: false },
  { series: '목욕탕 산책', title: '을지로 노포 목욕탕 3곳, 냉탕 온도 비교', meta: '냉탕요정 · 조회 8,412', c: '#BFE9DD', tile: true },
  { series: '사라지는 목욕탕', title: '50년 된 동네 목욕탕의 마지막 영업일', meta: '동네기록가 · 조회 2.1만', c: '#EDE6DA', tile: true },
];

// 14 목욕 매거진
export default function Magazine() {
  const [tab, setTab] = useState('전체');
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12 }}>
          <T w="x" size={24}>목욕 매거진</T>
          <RoundButton icon="edit-2" label="글쓰기" bg={colors.ink} color={colors.white} onPress={() => {}} />
        </Row>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 24, paddingTop: 14 }}>
          {['전체', '목욕바구니', '홈배스', '목욕탕 산책', '사라지는 목욕탕'].map((n) => <SoftChip key={n} label={n} on={tab === n} onPress={() => setTab(n)} />)}
        </ScrollView>

        <Pressable onPress={() => go('/article')} style={{ marginHorizontal: 24, marginTop: 16, borderRadius: 28, backgroundColor: colors.white, overflow: 'hidden' }}>
          <View style={{ height: 196, backgroundColor: '#FFF1F7', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8 }}>
            <View style={{ position: 'absolute', left: 16, top: 16, height: 26, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}>
              <T w="b" size={12} color={colors.white}>이번 주 커버 · 목욕바구니</T>
            </View>
            <Basket width={210} />
          </View>
          <View style={{ padding: 16, paddingTop: 14 }}>
            <T w="x" size={17}>겨울 냉탕러의 목욕바구니, 7가지 필수템</T>
            <Row gap={8} style={{ marginTop: 8 }}>
              <Blob size={22} color="yellow" eyes="none" />
              <T w="b" size={12}>세신러버</T>
              <T size={12} color={colors.sub}>공개 기록 86개 · 조회 1.2만</T>
            </Row>
          </View>
        </Pressable>

        <View style={{ paddingHorizontal: 24, marginTop: 12, gap: 8 }}>
          {POSTS.map((p) => (
            <Pressable key={p.title} onPress={() => go('/article')} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 10, borderRadius: 18, backgroundColor: colors.white }}>
              {p.tile ? <Tile color={p.c} cell={14} radius={14} style={{ width: 64, height: 64 }} /> : <View style={{ width: 64, height: 64, borderRadius: 14, backgroundColor: p.c }} />}
              <View style={{ flex: 1 }}>
                <T w="b" size={11} color={colors.mintInk}>{p.series}</T>
                <T w="b" size={14}>{p.title}</T>
                <T size={11} color={colors.sub}>{p.meta}</T>
              </View>
            </Pressable>
          ))}
        </View>

        <Row gap={10} style={{ marginHorizontal: 24, marginTop: 10, padding: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.mintBg }}>
          <View style={{ flex: 1 }}>
            <T w="b" size={13} color="#1F2A27">에디터가 되어보세요</T>
            <T size={12} color="#1F2A27">공개 기록 10개 이상이면 글을 쓰고 제휴 수익을 나눠 받아요</T>
          </View>
          <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}><T w="b" size={12} color={colors.white}>신청</T></View>
        </Row>
      </Screen>
      <BottomNav active="magazine" />
    </View>
  );
}
