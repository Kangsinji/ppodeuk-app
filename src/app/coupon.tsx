import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Card, Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { colors } from '@/theme';

// 데모용 매장 확인 코드. 실제 앱에서는 서버에서 검증해요.
const STORE_CODE = '4821';
const STAMPS = ['09.14', '10.12', '11.09', '11.30', '12.06'];
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

// 12 입장권 쿠폰
export default function Coupon() {
  const [pin, setPin] = useState('');
  const [used, setUsed] = useState(false);
  const [wrong, setWrong] = useState(false);
  const press = (k: string) => {
    if (!k) return;
    if (k === 'del') { setPin((p) => p.slice(0, -1)); setWrong(false); return; }
    const next = (pin + k).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      if (next === STORE_CODE) setUsed(true);
      else { setWrong(true); setPin(''); }
    }
  };
  return (
    <Page>
      <TopBar title="쿠폰 사용 예시" sub="실제 쿠폰에는 반영되지 않아요" />
      <Card style={{ marginHorizontal: 24, marginTop: 16, padding: 18, borderRadius: 24 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T w="b" size={14}>청수탕 입장권 5장 모으면</T>
          <T size={12} color={colors.sub}>2027.03.31까지</T>
        </Row>
        <Row gap={8} style={{ marginTop: 14 }}>
          {STAMPS.map((d) => (
            <View key={d} style={{ flex: 1, aspectRatio: 1, borderRadius: 999, backgroundColor: '#BFE9DD', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.mintInk, alignItems: 'center', justifyContent: 'center' }}>
              <T w="b" size={10} color="#1F5E4E">{d}</T>
            </View>
          ))}
        </Row>
      </Card>

      {!used ? (
        <>
          <Row gap={14} style={{ marginHorizontal: 24, marginTop: 12, padding: 18, borderRadius: 24, backgroundColor: colors.ink }}>
            <View style={{ width: 44, height: 60, borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, backgroundColor: '#F4C430' }} />
            <View>
              <T size={12} color="#B8B8B8">사장님이 준비한 쿠폰</T>
              <T w="x" size={18} color={colors.white}>바나나우유 1개</T>
            </View>
          </Row>
          <View style={{ alignItems: 'center', paddingHorizontal: 24, marginTop: 18 }}>
            <T w="b" size={15}>카운터에서 이 화면을 보여주세요</T>
            <T size={12} color={wrong ? '#B8412A' : colors.sub} style={{ marginTop: 4 }}>
              {wrong ? '코드가 맞지 않아요. 다시 눌러 주세요' : '사장님이 매장 확인 코드 4자리를 눌러주면 사용돼요'}
            </T>
            <Row gap={12} style={{ marginTop: 14 }}>
              {[0, 1, 2, 3].map((i) => (
                <View key={i} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: i < pin.length ? colors.ink : 'transparent', borderWidth: i < pin.length ? 0 : 2, borderColor: '#CFCBC3' }} />
              ))}
            </Row>
          </View>
          <View style={{ marginTop: 'auto', paddingHorizontal: 40, paddingTop: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {KEYS.map((k, i) => (
              <Pressable key={i} onPress={() => press(k)} disabled={!k} accessibilityLabel={k === 'del' ? '지우기' : k || undefined}
                style={({ pressed }) => ({ width: '31.5%', height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: k ? (pressed ? colors.chip : colors.white) : 'transparent' })}>
                {k === 'del' ? <Feather name="delete" size={20} color={colors.ink} /> : <T w="b" size={20}>{k}</T>}
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <>
          <View style={{ marginHorizontal: 24, marginTop: 12, paddingVertical: 28, paddingHorizontal: 18, borderRadius: 24, backgroundColor: colors.mintBg, alignItems: 'center' }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="check" size={26} color={colors.white} />
            </View>
            <T w="x" size={20} style={{ marginTop: 12 }}>코드 입력 예시 완료</T>
            <T size={13} color={colors.body} style={{ marginTop: 4 }}>바나나우유 1개 · 12.06 15:48</T>
            <T size={12} color="#3A3A3A" style={{ marginTop: 10 }}>입장권은 아카이브에 그대로, 쿠폰 카운트만 새로 시작해요</T>
          </View>
          <View style={{ marginTop: 'auto', paddingHorizontal: 24 }}>
            <PillButton label="아카이브로" onPress={() => go('/calendar')} />
          </View>
        </>
      )}
    </Page>
  );
}
