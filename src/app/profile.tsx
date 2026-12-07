import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Blob } from '@/components/Blob';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { Card, Row, Screen, T, Tag, go } from '@/components/ui';
import { NOV_2026 } from '@/data/records';
import { colors } from '@/theme';

const DOT = { bath: '#6CCBB0', half: '#F2A57E', home: '#B9A3E3' } as const;

// 13 진심러 프로필 (마이)
export default function Profile() {
  const byDay = new Map(NOV_2026.map((r) => [r.day, r.cat]));
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={NAV_SPACE}>
        <Row gap={16} style={{ paddingHorizontal: 24, paddingTop: 16 }}>
          <Blob size={76} color="blue" towel />
          <View style={{ flex: 1 }}>
            <T w="x" size={22}>냉탕요정</T>
            <T size={13} color="#3A3A3A">목욕 진심 3년차 · 새벽 냉탕파</T>
            <T size={12} color={colors.sub} style={{ marginTop: 4 }}>팔로워 214 · 팔로잉 88</T>
          </View>
        </Row>

        <Card style={{ marginHorizontal: 24, marginTop: 16, flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 0 }}>
          {[['132', '올해 목욕'], ['18', '다녀온 목욕탕'], ['97', '반신욕']].map(([n, l], i) => (
            <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderColor: '#EFEDE8' }}>
              <T w="x" size={22}>{n}</T><T size={11} color={colors.sub}>{l}</T>
            </View>
          ))}
        </Card>

        <Pressable onPress={() => go('/year-end')} style={{ marginHorizontal: 24, marginTop: 10, padding: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <T w="b" size={14} color={colors.white}>2026 목욕 결산이 나왔어요</T>
            <T size={12} color="#B8B8B8">올해 나는 어떤 목욕을 했을까?</T>
          </View>
          <Feather name="chevron-right" size={18} color={colors.white} />
        </Pressable>

        <View style={{ paddingHorizontal: 24, marginTop: 18 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T w="b" size={15}>나의 목욕바구니</T>
            <T size={12} color={colors.sub}>체크리스트에 쓰여요</T>
          </Row>
          <Row gap={6} wrap style={{ marginTop: 8 }}>
            {['초록 때타월', '바디로션', '머리끈', '라벤더 입욕제'].map((n) => <Tag key={n} label={n} bg="#FFF1F7" />)}
          </Row>
        </View>

        <Card onPress={() => go('/calendar')} style={{ marginHorizontal: 24, marginTop: 16, padding: 14 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T w="b" size={15}>11월의 목욕</T>
            <T size={12} color={colors.sub}>아카이브 보기</T>
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
            {Array.from({ length: 35 }, (_, i) => i + 1).map((d) => {
              const c = byDay.get(d);
              return (
                <View key={d} style={{ width: `${100 / 7}%`, padding: 2 }}>
                  <View style={{ height: 22, borderRadius: 6, backgroundColor: d > 30 ? 'transparent' : c ? DOT[c] : colors.soft }} />
                </View>
              );
            })}
          </View>
          <Row gap={12} style={{ marginTop: 10 }}>
            {([['bath', '목욕탕'], ['half', '반신욕'], ['home', '집 목욕']] as const).map(([k, l]) => (
              <Row key={k} gap={4}><View style={{ width: 8, height: 8, borderRadius: 3, backgroundColor: DOT[k] }} /><T size={11} color="#3A3A3A">{l}</T></Row>
            ))}
          </Row>
        </Card>

        <View style={{ marginHorizontal: 24, marginTop: 16, gap: 6 }}>
          <Pressable onPress={() => go('/owner')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, backgroundColor: colors.white }}>
            <T w="m" size={14}>사장님 모드로 보기</T><Feather name="chevron-right" size={18} color={colors.sub} />
          </Pressable>
          <Pressable onPress={() => go('/screens')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, backgroundColor: colors.white }}>
            <T w="m" size={14}>전체 화면 목록 (개발용)</T><Feather name="chevron-right" size={18} color={colors.sub} />
          </Pressable>
        </View>
      </Screen>
      <BottomNav active="profile" />
    </View>
  );
}
