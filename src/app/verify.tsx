import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Blob } from '@/components/Blob';
import { Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { colors } from '@/theme';

const METHODS = [
  { id: 'qr', name: '카운터 QR 찍기', desc: '제휴 목욕탕 카운터에 붙어 있어요', badge: '추천' },
  { id: 'gps', name: '위치로 인증', desc: 'QR이 없는 목욕탕일 때', badge: '' },
  { id: 'receipt', name: '영수증 촬영', desc: '위치가 잡히지 않을 때', badge: '' },
];

// 05 방문 인증
export default function Verify() {
  const [m, setM] = useState('qr');
  return (
    <Page>
      <TopBar title="방문 인증" />
      <View style={{ paddingHorizontal: 24, paddingTop: 18 }}>
        <T w="x" size={24}>{'을지로 청수탕에\n다녀오셨군요!'}</T>
        <T size={14} color={colors.sub} style={{ marginTop: 6 }}>인증하면 오늘 기록이 입장권이 돼요</T>
      </View>

      <View style={{ height: 220, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(111,184,240,0.10)' }} />
        <View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(111,184,240,0.16)' }} />
        <View style={{ position: 'absolute', width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(111,184,240,0.24)' }} />
        <Blob size={78} color="blue" />
        <Row gap={6} style={{ position: 'absolute', bottom: 6, height: 32, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.ink }}>
          <Feather name="check" size={13} color="#7EE2C4" />
          <T w="m" size={13} color={colors.white}>목욕탕 반경 80m 안에 있어요</T>
        </Row>
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 16, gap: 8 }}>
        <T w="b" size={13} color="#3A3A3A">인증 방법</T>
        {METHODS.map((x) => {
          const on = m === x.id;
          return (
            <Pressable key={x.id} onPress={() => setM(x.id)} accessibilityRole="radio" accessibilityState={{ selected: on }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.white, borderWidth: 2, borderColor: on ? colors.ink : 'transparent' }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.ink : colors.white, borderWidth: on ? 0 : 2, borderColor: '#CFCBC3' }}>
                {on ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.white }} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <T w="b" size={15}>{x.name}</T>
                <T size={12} color={colors.sub}>{x.desc}</T>
              </View>
              <T w="b" size={11}>{x.badge}</T>
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingBottom: 12 }}>
        <T size={12} color={colors.sub} style={{ textAlign: 'center', marginBottom: 10 }}>방문 후 24시간 안에 인증할 수 있어요</T>
        <PillButton label="인증하고 입장권 받기" onPress={() => go('/ticket')} />
      </View>
    </Page>
  );
}
