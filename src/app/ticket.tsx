import { View } from 'react-native';
import { Blob } from '@/components/Blob';
import { Page, PillButton, Row, T, Tile, go } from '@/components/ui';
import { colors } from '@/theme';

// 07 입장권 발급
function TicketCard() {
  return (
    <View style={{ width: 300, transform: [{ rotate: '-3deg' }], shadowColor: '#2E8F74', shadowOpacity: 0.22, shadowRadius: 18, shadowOffset: { width: 0, height: 14 }, elevation: 6 }}>
      <Tile color="#BFE9DD" cell={20} style={{ borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 22, paddingBottom: 18 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <T w="b" size={11} color="#1F5E4E" style={{ letterSpacing: 1 }}>입욕권</T>
            <T w="x" size={22}>을지로 청수탕</T>
            <T size={12} color="#1F4A3F">서울 중구 을지로3가</T>
          </View>
          <View style={{ width: 58, height: 58, borderRadius: 29, borderWidth: 2, borderStyle: 'dashed', borderColor: '#1F5E4E', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '12deg' }] }}>
            <T w="x" size={11} color="#1F5E4E" style={{ textAlign: 'center', lineHeight: 13 }}>{'청수탕\n5번째'}</T>
          </View>
        </Row>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 20, rowGap: 10 }}>
          {[['날짜', '2026.12.06 (일)'], ['입장', '14:32'], ['인증', '카운터 QR'], ['No.', '0042']].map(([k, v]) => (
            <View key={k} style={{ width: '50%' }}><T size={11} color="#1F4A3F">{k}</T><T w="b" size={14}>{v}</T></View>
          ))}
        </View>
      </Tile>
      <View style={{ height: 2, borderTopWidth: 2, borderStyle: 'dashed', borderColor: '#8FCDBB', backgroundColor: colors.white }}>
        <View style={{ position: 'absolute', left: -12, top: -12, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.bg }} />
        <View style={{ position: 'absolute', right: -12, top: -12, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.bg }} />
      </View>
      <Row gap={14} style={{ backgroundColor: colors.white, borderBottomLeftRadius: 22, borderBottomRightRadius: 22, padding: 16, paddingHorizontal: 22 }}>
        <Row gap={2} style={{ flex: 1, height: 38, overflow: 'hidden' }}>
          {Array.from({ length: 34 }, (_, i) => <View key={i} style={{ width: [2, 1, 3, 1][i % 4], height: 38, backgroundColor: colors.ink }} />)}
        </Row>
        <Blob size={52} color="mint" eyes="line" />
      </Row>
    </View>
  );
}

export default function Ticket() {
  return (
    <Page>
      <View style={{ paddingTop: 48, alignItems: 'center' }}>
        <T w="b" size={13} color={colors.mintInk}>방문 인증 완료</T>
        <T w="x" size={26} style={{ textAlign: 'center', marginTop: 6 }}>{'오늘의 입장권이\n발급됐어요'}</T>
      </View>
      <View style={{ alignItems: 'center', marginTop: 28 }}><TicketCard /></View>
      <T size={14} color="#3A3A3A" style={{ textAlign: 'center', marginTop: 28, paddingHorizontal: 32 }}>
        {'오늘 기록은 아카이브에 입장권 표지로 남아요.\n청수탕 입장권 5장째, 쿠폰이 열렸어요!'}
      </T>
      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 24, gap: 6 }}>
        <PillButton label="기분 남기고 기록 마치기" onPress={() => go('/record')} />
        <PillButton kind="ghost" label="이대로 저장할게요" onPress={() => go('/calendar')} />
      </View>
    </Page>
  );
}
