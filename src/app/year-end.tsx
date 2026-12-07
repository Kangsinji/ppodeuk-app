import { View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { Blob } from '@/components/Blob';
import { Page, PillButton, Row, T, TopBar } from '@/components/ui';
import { colors } from '@/theme';

// 16 연말 결산 공유 카드
export default function YearEnd() {
  return (
    <Page>
      <TopBar title="2026 목욕 결산 예시" />
      <View style={{ marginHorizontal: 24, marginTop: 14, borderRadius: 32, backgroundColor: colors.ink, padding: 22 }}>
        <View style={{ height: 120, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' }}>
          <Blob size={70} color="apricot" eyes="line" rotate={-10} />
          <Blob size={100} color="mint" towel style={{ marginBottom: 14 }} />
          <Blob size={62} color="lavender" rotate={8} />
        </View>
        <T size={13} color="#BDBDBD" style={{ marginTop: 8 }}>냉탕요정의 2026년</T>
        <Row gap={8} style={{ alignItems: 'flex-end' }}>
          <T w="x" size={56} color={colors.white} style={{ lineHeight: 62, letterSpacing: -2 }}>132</T>
          <T w="b" size={18} color={colors.white} style={{ marginBottom: 8 }}>번 목욕했어요</T>
        </Row>
        <View style={{ flexDirection: 'row', height: 10, borderRadius: 10, overflow: 'hidden', marginTop: 14 }}>
          <View style={{ flex: 73, backgroundColor: '#F2A57E' }} /><View style={{ flex: 21, backgroundColor: '#6CCBB0' }} /><View style={{ flex: 6, backgroundColor: '#B9A3E3' }} />
        </View>
        <Row gap={12} style={{ marginTop: 8 }}>
          {['반신욕 97', '목욕탕 27', '집 목욕 8'].map((x) => <T key={x} size={12} color="#E5E5E5">{x}</T>)}
        </Row>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 20, rowGap: 14 }}>
          {[['가장 많이 간 곳', '을지로 청수탕 · 12번'], ['가장 많이 쓴 템', '라벤더 입욕제'], ['나의 목욕 타입', '새벽 냉탕파'], ['모은 입장권', '27장 · 18곳']].map(([k, v]) => (
            <View key={k} style={{ width: '50%', paddingRight: 8 }}>
              <T size={11} color="#BDBDBD">{k}</T>
              <T w="b" size={15} color={colors.white}>{v}</T>
            </View>
          ))}
        </View>
        <Row style={{ justifyContent: 'space-between', marginTop: 20, paddingTop: 14, borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.25)' }}>
          <Row gap={6}>
            <Svg width={22} height={14} viewBox="0 0 26 16"><Ellipse cx={13} cy={8} rx={11} ry={5.5} fill="none" stroke="#fff" strokeWidth={2.6} /></Svg>
            <T w="x" size={15} color={colors.white}>뽀득</T>
          </Row>
          <T size={11} color="#BDBDBD">목욕 진심러의 기록</T>
        </Row>
      </View>
      <Row gap={8} style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 20 }}>
        <PillButton kind="outline" label="이미지 저장" style={{ flex: 1 }} />
        <PillButton label="스토리에 공유" style={{ flex: 1 }} />
      </Row>
    </Page>
  );
}
