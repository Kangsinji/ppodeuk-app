import { Pressable, ScrollView, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Blob } from '@/components/Blob';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { Logo } from '@/components/Logo';
import { Row, Screen, SectionTitle, T, Tile, go } from '@/components/ui';
import { DATA, bathDetailHref, won } from '@/data/baths';
import { BlobColor, colors } from '@/theme';

const PICKS = DATA.curated.slice(0, 3);
const LIST = DATA.curated.slice(3);
const COVERS: { tile: string; blob: BlobColor }[] = [
  { tile: '#BFE9DD', blob: 'mint' }, { tile: '#FCD9EA', blob: 'pink' }, { tile: '#FFF0B8', blob: 'yellow' },
];

// 02 홈
export default function Home() {
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12 }}>
          <Logo />
          <Pressable onPress={() => go('/search')} accessibilityLabel="전국 목욕탕 검색"
            style={{ height: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Feather name="search" size={18} color={colors.ink} />
            <T size={13} color={colors.sub}>전국 목욕탕 검색</T>
          </Pressable>
        </Row>

        <View style={{ paddingHorizontal: 24, paddingTop: 18 }}>
          <T w="x" size={24}>{'오늘은 어떤 목욕\n하러 가볼까요?'}</T>
        </View>

        <SectionTitle title="에디터가 조사한 목욕탕" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }} snapToInterval={248} decelerationRate="fast">
          {PICKS.map((place, index) => (
            <Pressable key={place.id} onPress={() => go(bathDetailHref('curated', place.id))} style={{ width: 236, borderRadius: 24, backgroundColor: colors.white, overflow: 'hidden' }}>
              <Tile color={COVERS[index].tile} style={{ height: 128 }}>
                <Blob size={74} color={COVERS[index].blob} style={{ position: 'absolute', right: 16, bottom: -6 }} />
              </Tile>
              <View style={{ padding: 16, paddingTop: 14 }}>
                <T w="b" size={16}>{place.name}</T>
                <T size={12} color={colors.sub}>{place.area} · {won(place.min)}</T>
                <T size={12} color={colors.body} style={{ marginTop: 6 }}>{place.type}</T>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable onPress={() => go('/half-bath')} style={{ marginHorizontal: 24, marginTop: 16, padding: 14, borderRadius: 20, backgroundColor: '#FFE6D6', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Blob size={46} color="apricot" eyes="line" />
          <View style={{ flex: 1 }}>
            <T w="b" size={14}>오늘 밤 반신욕 했나요?</T>
            <T size={12} color="#5A3B2A">기분만 골라도 기록할 수 있어요</T>
          </View>
          <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}><T w="b" size={12} color={colors.white}>기록</T></View>
        </Pressable>

        <View style={{ paddingHorizontal: 24, paddingTop: 18 }}>
          <T w="b" size={17}>다른 목욕탕 둘러보기</T>
          {LIST.map((place) => (
            <Pressable key={place.id} onPress={() => go(bathDetailHref('curated', place.id))} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E7E4DE' }}>
              <Tile color="#CDE6FA" cell={14} radius={16} style={{ width: 56, height: 56 }} />
              <View style={{ flex: 1 }}>
                <T w="b" size={15}>{place.name}</T>
                <T size={12} color={colors.sub}>{place.area} · {place.type}</T>
              </View>
              <Feather name="chevron-right" size={18} color={colors.sub} />
            </Pressable>
          ))}
        </View>
      </Screen>
      <BottomNav active="home" />
    </View>
  );
}
