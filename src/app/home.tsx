import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Blob } from '@/components/Blob';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { Logo } from '@/components/Logo';
import { Row, RoundButton, Screen, SectionTitle, SoftChip, T, Tag, Tile, go } from '@/components/ui';
import { BlobColor, colors } from '@/theme';

const PICKS: { name: string; where: string; tags: string; match: string; tile: string; blob: BlobColor }[] = [
  { name: '을지로 청수탕', where: '을지로3가 · 0.8km · 06:00–21:00', tags: '#레트로 감성  #냉탕 진심', match: '키워드 3개 일치', tile: '#BFE9DD', blob: 'mint' },
  { name: '온담 사우나', where: '성수동 · 2.1km · 24시간', tags: '#세신 맛집  #사우나', match: '키워드 2개 일치', tile: '#FCD9EA', blob: 'pink' },
  { name: '금호 해수탕', where: '금호동 · 2.6km · 05:30–22:00', tags: '#동네 노포  #열탕 러버', match: '키워드 2개 일치', tile: '#FFF0B8', blob: 'yellow' },
];
const LIST = [
  { name: '망원 금성탕', meta: '망원동 · 대중목욕탕 · 기록 128', rate: '4.7', c: '#CDE6FA' },
  { name: '서촌 한옥 스파', meta: '서촌 · 온천·스파 · 기록 342', rate: '4.6', c: '#E7DDF7' },
];

// 02 홈
export default function Home() {
  const [tab, setTab] = useState('전체');
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12 }}>
          <Logo />
          <Row gap={6}>
            <Pressable onPress={() => go('/search')} accessibilityLabel="전국 목욕탕 검색"
              style={{ height: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Feather name="search" size={18} color={colors.ink} />
              <T size={13} color={colors.sub}>전국 목욕탕 검색</T>
            </Pressable>
            <RoundButton icon="bell" label="알림" onPress={() => {}} />
          </Row>
        </Row>

        <View style={{ paddingHorizontal: 24, paddingTop: 18 }}>
          <T w="x" size={24}>{'오늘은 어떤 목욕\n하러 가볼까요?'}</T>
          <Row gap={6} wrap style={{ marginTop: 12 }}>
            <Tag label="레트로 감성" /><Tag label="냉탕 진심" /><Tag label="세신 맛집" />
            <Pressable onPress={() => go('/')}><T size={13} color={colors.sub} style={{ textDecorationLine: 'underline', paddingHorizontal: 6 }}>취향 수정</T></Pressable>
          </Row>
        </View>

        <SectionTitle title="내 취향에 딱 맞는 곳" right="성동·중구 근처" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }} snapToInterval={248} decelerationRate="fast">
          {PICKS.map((p) => (
            <Pressable key={p.name} onPress={() => go('/detail')} style={{ width: 236, borderRadius: 24, backgroundColor: colors.white, overflow: 'hidden' }}>
              <Tile color={p.tile} style={{ height: 128 }}>
                <View style={{ position: 'absolute', left: 14, top: 14, height: 26, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}>
                  <T w="b" size={12} color={colors.white}>{p.match}</T>
                </View>
                <Blob size={74} color={p.blob} style={{ position: 'absolute', right: 16, bottom: -6 }} />
              </Tile>
              <View style={{ padding: 16, paddingTop: 14 }}>
                <T w="b" size={16}>{p.name}</T>
                <T size={12} color={colors.sub}>{p.where}</T>
                <T size={12} color={colors.body} style={{ marginTop: 6 }}>{p.tags}</T>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable onPress={() => go('/half-bath')} style={{ marginHorizontal: 24, marginTop: 16, padding: 14, borderRadius: 20, backgroundColor: '#FFE6D6', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Blob size={46} color="apricot" eyes="line" />
          <View style={{ flex: 1 }}>
            <T w="b" size={14}>오늘 밤 반신욕 했나요?</T>
            <T size={12} color="#5A3B2A">이번 주 반신욕 2번 · 기분만 눌러도 기록 끝</T>
          </View>
          <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}><T w="b" size={12} color={colors.white}>기록</T></View>
        </Pressable>

        <View style={{ paddingHorizontal: 24, paddingTop: 18 }}>
          <T w="b" size={17}>둘러보기</T>
          <Row gap={6} style={{ marginTop: 10 }}>
            {['전체', '대중목욕탕', '사우나', '온천·스파'].map((n) => <SoftChip key={n} label={n} on={tab === n} onPress={() => setTab(n)} />)}
          </Row>
          {LIST.map((l) => (
            <Pressable key={l.name} onPress={() => go('/detail')} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E7E4DE' }}>
              <Tile color={l.c} cell={14} radius={16} style={{ width: 56, height: 56 }} />
              <View style={{ flex: 1 }}>
                <T w="b" size={15}>{l.name}</T>
                <T size={12} color={colors.sub}>{l.meta}</T>
              </View>
              <Row gap={3}><Feather name="star" size={12} color={colors.ink} /><T w="b" size={12}>{l.rate}</T></Row>
            </Pressable>
          ))}
        </View>
      </Screen>
      <BottomNav active="home" />
    </View>
  );
}
