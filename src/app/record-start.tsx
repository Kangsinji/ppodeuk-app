import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { CAT_INFO } from '@/data/records';
import { Page, PillButton, RoundButton, T, Tile, go } from '@/components/ui';
import { parseRecordDate, recordDateError, todayLabel } from '@/lib/records';
import { colors } from '@/theme';

// 06 기록 시작
export default function RecordStart() {
  const { width } = useWindowDimensions();
  const artSlotWidth = Math.min(220, Math.round(Math.max(0, width - 48) * 0.46));
  const artWidth = Math.round(artSlotWidth * 0.92);
  const compactArtWidth = Math.round(artWidth * 0.9);
  const cardSize = { minHeight: Math.max(150, Math.round(artSlotWidth * 515 / 600) + 18) };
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
        {selectedDate ? <T w="x" size={26}>{todayLabel(selectedDate)}</T> : null}
        <T w="x" size={26}>오늘의 목욕은 어땠나요?</T>
        <T size={14} color={colors.sub} style={{ marginTop: 6 }}>오늘의 개운했던 순간을 남겨보세요.</T>
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 20, gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="목욕탕 기록" accessibilityHint="다녀온 목욕탕을 검색해요"
          onPress={() => go({ pathname: '/search', params: { ...dateParams, mode: 'record' } })}>
          <Tile color={CAT_INFO.bath.tile} lineColor="#E4F4EE" cell={34} radius={28} style={[styles.card, cardSize]}>
            <RecordArtwork width={artWidth} offsetY={7} source={require('@/assets/record-ui/record-type-bathhouse.png')} />
            <T w="x" size={21}>목욕탕</T>
            <T size={13} color={colors.mintDeep} style={{ marginTop: 4 }}>{'다녀온 목욕탕을 찾아\n그날의 기분을 남겨 보세요'}</T>
          </Tile>
        </Pressable>

        <Pressable accessibilityRole="button" accessibilityLabel="반신욕 기록"
          onPress={() => go({ pathname: '/half-bath', params: dateParams })} style={[styles.card, cardSize, { backgroundColor: CAT_INFO.half.tile }]}>
          <RecordArtwork width={compactArtWidth} source={require('@/assets/record-ui/record-type-halfbath.png')} />
          <T w="x" size={21}>반신욕</T>
          <T size={13} color={CAT_INFO.half.dot} style={{ marginTop: 4 }}>{'물 온도, 시간, 목욕템까지\n기록해 보세요'}</T>
        </Pressable>

        <Pressable accessibilityRole="button" accessibilityLabel="집 목욕 기록"
          onPress={() => go({ pathname: '/half-bath', params: { ...dateParams, cat: 'home' } })} style={[styles.card, cardSize, { backgroundColor: CAT_INFO.home.tile }]}>
          <RecordArtwork width={compactArtWidth} source={require('@/assets/record-ui/record-type-homebath.png')} />
          <T w="x" size={21}>집 목욕</T>
          <T size={13} color={CAT_INFO.home.dot} style={{ marginTop: 4 }}>{'샤워, 바디케어 루틴을\n기록해 보세요'}</T>
        </Pressable>
      </View>
    </Page>
  );
}

function RecordArtwork({ source, width, offsetY = 0 }: { source: ImageSource | number; width: number; offsetY?: number }) {
  const height = Math.round(width * 515 / 600);
  return (
    <View pointerEvents="none" style={[styles.artArea, { width, transform: [{ translateY: offsetY }] }]}>
      <Image source={source} contentFit="contain" style={{ width, height }} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 150, borderRadius: 28, padding: 20, paddingRight: '50%', justifyContent: 'center', overflow: 'hidden' },
  artArea: { position: 'absolute', right: '6%', top: 0, bottom: 0, justifyContent: 'center' },
});
