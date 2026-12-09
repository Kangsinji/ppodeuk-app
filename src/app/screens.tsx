import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { Href } from 'expo-router';
import { PillButton, Screen, T, TopBar, go } from '@/components/ui';
import { colors } from '@/theme';

// 개발·시연용 전체 화면 목록 (캔버스 화면 번호와 같아요)
const GROUPS: [string, [string, string, Extract<Href, string>][]][] = [
  ['밖에서', [['01', '취향 온보딩', '/onboarding'], ['계정', '로그인', '/login'], ['02', '홈', '/home'], ['02-B', '전국 목욕탕 검색', '/search'], ['03', '목욕탕 상세 예시', '/detail'], ['04', '바구니 체크리스트', '/checklist'], ['05', '방문 인증 예시', '/verify']]],
  ['기록 · 아카이브', [['06', '기록 시작', '/record-start'], ['07', '입장권 발급 예시', '/ticket'], ['08', '목욕탕 기록', '/record'], ['09', '반신욕 · 집 목욕 기록', '/half-bath'], ['10', '아카이브 캘린더', '/calendar'], ['11', '아카이브 목록', '/archive'], ['12', '입장권 쿠폰 예시', '/coupon']]],
  ['사람', [['13', '진심러 프로필', '/profile'], ['14', '목욕 매거진', '/magazine'], ['15', '매거진 글', '/article'], ['16', '연말 결산', '/year-end']]],
  ['사장님', [['17', '사장님 홈', '/owner'], ['18', '가게 정보 수정', '/owner/edit'], ['19', '쿠폰 설정', '/owner/coupon']]],
];

export default function Screens() {
  return (
    <Screen>
      <TopBar title="전체 화면 목록" sub="개발·시연용" />
      {__DEV__ ? (
        <View style={{ paddingHorizontal: 24, marginTop: 18 }}>
          <PillButton kind="outline" label="개발용 위치 확인"
            onPress={() => go({ pathname: '/verify-location', params: { test: '1' } })} />
        </View>
      ) : null}
      {GROUPS.map(([g, items]) => (
        <View key={g} style={{ paddingHorizontal: 24, marginTop: 18 }}>
          <T w="b" size={12} color={colors.mintInk}>{g}</T>
          <View style={{ gap: 6, marginTop: 6 }}>
            {items.map(([n, label, href]) => (
              <Pressable key={href} onPress={() => go(href)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.white }}>
                <T w="b" size={12} color={colors.sub} style={{ width: 34 }}>{n}</T>
                <T w="m" size={15} style={{ flex: 1 }}>{label}</T>
                <Feather name="chevron-right" size={18} color={colors.sub} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}
