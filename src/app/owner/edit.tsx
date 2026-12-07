import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Card, Chip, Page, PillButton, Row, T, TopBar } from '@/components/ui';
import { colors, fonts } from '@/theme';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const FAC = ['수건 제공', '샴푸·린스', '바디워시', '드라이기 무료', '카드 결제', '냉탕', '열탕', '건식 사우나', '세신', '수면실'];

function Field({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange}
      style={{ flex: 1, height: 40, borderRadius: 10, backgroundColor: colors.soft, paddingHorizontal: 10, fontSize: 15, color: colors.ink, fontFamily: fonts.r }} />
  );
}

// 18 가게 정보 수정
export default function OwnerEdit() {
  const [hours, setHours] = useState({ wo: '06:00', wc: '21:00', eo: '06:30', ec: '20:00' });
  const [price, setPrice] = useState({ adult: '9,000', kid: '5,000', scrub: '25,000' });
  const [off, setOff] = useState<string[]>(['월']);
  const [fac, setFac] = useState<string[]>(['수건 제공', '바디워시', '카드 결제', '드라이기 무료', '냉탕', '열탕', '건식 사우나', '세신']);
  const tog = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <Page>
      <TopBar title="가게 정보 수정" />
      <Card style={{ marginHorizontal: 24, marginTop: 14 }}>
        <T w="b" size={13}>영업시간</T>
        {([['평일', 'wo', 'wc'], ['주말', 'eo', 'ec']] as const).map(([d, o, c]) => (
          <Row key={d} gap={8} style={{ marginTop: 10 }}>
            <T size={13} color="#3A3A3A" style={{ width: 40 }}>{d}</T>
            <Field label={`${d} 시작`} value={hours[o]} onChange={(v) => setHours({ ...hours, [o]: v })} />
            <T color={colors.sub}>–</T>
            <Field label={`${d} 마감`} value={hours[c]} onChange={(v) => setHours({ ...hours, [c]: v })} />
          </Row>
        ))}
        <T w="b" size={13} style={{ marginTop: 14 }}>정기 휴무</T>
        <Row gap={4} style={{ marginTop: 8 }}>
          {DAYS.map((d) => (
            <Pressable key={d} onPress={() => tog(off, setOff, d)} accessibilityState={{ selected: off.includes(d) }}
              style={{ flex: 1, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: off.includes(d) ? colors.ink : colors.soft }}>
              <T w={off.includes(d) ? 'b' : 'r'} size={13} color={off.includes(d) ? colors.white : colors.body}>{d}</T>
            </Pressable>
          ))}
        </Row>
      </Card>

      <Card style={{ marginHorizontal: 24, marginTop: 10 }}>
        <T w="b" size={13}>가격</T>
        <Row gap={8} style={{ marginTop: 10 }}>
          {([['adult', '성인 입욕'], ['kid', '어린이'], ['scrub', '세신']] as const).map(([k, l]) => (
            <View key={k} style={{ flex: 1, gap: 4 }}>
              <T size={12} color={colors.sub}>{l}</T>
              <Row><Field label={l} value={price[k]} onChange={(v) => setPrice({ ...price, [k]: v })} /></Row>
            </View>
          ))}
        </Row>
      </Card>

      <Card style={{ marginHorizontal: 24, marginTop: 10 }}>
        <T w="b" size={13}>비치품 · 결제 · 시설 <T size={11} color={colors.sub}>손님 체크리스트에 쓰여요</T></T>
        <Row gap={6} wrap style={{ marginTop: 10 }}>
          {FAC.map((f) => <Chip key={f} label={f} size="s" on={fac.includes(f)} onPress={() => tog(fac, setFac, f)} />)}
        </Row>
      </Card>

      <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingTop: 20 }}>
        <T size={12} color={colors.sub}>입력 예시입니다. 시설 정보에는 반영되지 않아요.</T>
        <PillButton label="닫기" onPress={() => router.back()} />
      </View>
    </Page>
  );
}
