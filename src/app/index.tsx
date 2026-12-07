import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Blob } from '@/components/Blob';
import { Logo } from '@/components/Logo';
import { Chip, PillButton, Row, Screen, T, go } from '@/components/ui';
import { colors } from '@/theme';

const GROUPS = [
  { label: '목욕탕 분위기', items: ['레트로 감성', '모던·깔끔', '조용한', '뷰 맛집'] },
  { label: '물과 열기', items: ['냉탕 진심', '열탕 러버', '노천탕', '사우나'] },
  { label: '목욕탕에서', items: ['세신 맛집', '혼목 편한', '새벽·24시'] },
  { label: '집에서는', items: ['반신욕 루틴', '입욕제 수집', '욕조 없어요'] },
];

// 01 취향 온보딩
export default function Onboarding() {
  const [sel, setSel] = useState<string[]>(['레트로 감성', '냉탕 진심', '세신 맛집', '반신욕 루틴']);
  const toggle = (n: string) => setSel((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));
  return (
    <Screen bottomPad={24}>
      <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12 }}>
        <Logo />
        <Pressable onPress={() => go('/home')} style={{ paddingVertical: 12 }}><T size={14} color={colors.sub}>건너뛰기</T></Pressable>
      </Row>

      <View style={{ height: 130, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
        <Blob size={92} color="pink" eyes="dot" rotate={-10} style={{ marginTop: 30 }} />
        <Blob size={118} color="mint" towel eyes="dot" style={{ marginHorizontal: -6 }} />
        <Blob size={78} color="yellow" eyes="line" rotate={8} style={{ marginTop: 40 }} />
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 10 }}>
        <T w="x" size={26}>{'어떤 목욕을\n좋아하세요?'}</T>
        <T size={14} color={colors.sub} style={{ marginTop: 8 }}>목욕탕도, 집 반신욕도. 고른 취향으로 홈을 채워드릴게요</T>
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 18, gap: 14 }}>
        {GROUPS.map((g) => (
          <View key={g.label} style={{ gap: 8 }}>
            <T w="b" size={13} color="#3A3A3A">{g.label}</T>
            <Row gap={6} wrap>
              {g.items.map((n) => <Chip key={n} label={n} on={sel.includes(n)} onPress={() => toggle(n)} />)}
            </Row>
          </View>
        ))}
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 24 }}>
        <PillButton label={`${sel.length}개 선택 · 내 취향 저장하기`} onPress={() => go('/home')} />
      </View>
    </Screen>
  );
}
