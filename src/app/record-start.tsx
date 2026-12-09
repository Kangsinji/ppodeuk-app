import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Blob } from '@/components/Blob';
import { Page, PillButton, RoundButton, T, Tile, go } from '@/components/ui';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { parseRecordDate, recordDateError, todayLabel } from '@/lib/records';
import { colors } from '@/theme';

// 06 기록 시작
export default function RecordStart() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const dateError = recordDateError(date);
  if (dateError) {
    return (
      <Page>
        <View style={{ padding: 24, gap: 12 }}>
          <T>{dateError}</T>
          <PillButton kind="outline" label="캘린더로 돌아가기" onPress={() => go('/calendar')} />
        </View>
      </Page>
    );
  }
  const selectedDate = parseRecordDate(date);
  const dateParams = selectedDate ? { date } : {};
  return (
    <Page>
      <View style={{ alignItems: 'flex-end', paddingHorizontal: 16, paddingTop: 8 }}>
        <RoundButton icon="x" label="닫기" />
      </View>
      <View style={{ paddingHorizontal: 24, paddingTop: 4 }}>
        <T w="x" size={26}>{selectedDate ? `${todayLabel(selectedDate)}\n어떤 목욕을 했나요?` : '오늘은 어떤\n목욕을 했나요?'}</T>
        <T size={14} color={colors.sub} style={{ marginTop: 6 }}>필수는 기분 하나. 10초면 끝나요</T>
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 20, gap: 12 }}>
        <PillButton kind="outline" label={exhibitionMode ? '전시 방문 인증으로 목욕탕 기록하기' : 'QR 방문 인증으로 목욕탕 기록하기'}
          onPress={() => go({ pathname: '/search', params: { ...dateParams, mode: 'verify-record' } })} />
        <Pressable accessibilityRole="button" accessibilityLabel="목욕탕 기록"
          onPress={() => go({ pathname: '/search', params: { ...dateParams, mode: 'record' } })}>
          <Tile color="#BFE9DD" cell={20} radius={28} style={{ height: 150, padding: 20 }}>
            <T w="x" size={21}>목욕탕</T>
            <T size={13} color={colors.mintDeep} style={{ marginTop: 4 }}>{'다녀온 목욕탕을 찾아\n그날의 기분을 남겨요'}</T>
            <View style={{ position: 'absolute', left: 20, bottom: 18, height: 26, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.ink, justifyContent: 'center' }}>
              <T w="b" size={11} color={colors.white}>목욕탕 검색</T>
            </View>
            <Blob size={92} color="mint" towel style={{ position: 'absolute', right: 24, top: 34 }} />
          </Tile>
        </Pressable>

        <Pressable accessibilityRole="button" accessibilityLabel="반신욕 기록"
          onPress={() => go({ pathname: '/half-bath', params: dateParams })} style={{ height: 150, borderRadius: 28, backgroundColor: '#FFE6D6', padding: 20, overflow: 'hidden' }}>
          <T w="x" size={21}>반신욕</T>
          <T size={13} color="#5A3B2A" style={{ marginTop: 4 }}>{'물 온도, 시간,\n오늘 쓴 템까지'}</T>
          <Blob size={74} color="apricot" eyes="line" style={{ position: 'absolute', right: 48, bottom: 40 }} />
          <View style={{ position: 'absolute', right: 20, bottom: 20, width: 130, height: 46, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, backgroundColor: '#F4EFE6' }} />
        </Pressable>

        <Pressable accessibilityRole="button" accessibilityLabel="집 목욕 기록"
          onPress={() => go({ pathname: '/half-bath', params: { ...dateParams, cat: 'home' } })} style={{ height: 110, borderRadius: 28, backgroundColor: '#E7DDF7', padding: 20 }}>
          <T w="x" size={21}>집 목욕</T>
          <T size={13} color="#3C2E5C" style={{ marginTop: 4 }}>샤워, 바디케어 루틴</T>
          <Blob size={60} color="lavender" style={{ position: 'absolute', right: 34, top: 24 }} />
        </Pressable>
      </View>
    </Page>
  );
}
