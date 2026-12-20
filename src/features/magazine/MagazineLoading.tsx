import { StyleSheet, View } from 'react-native';
import { Blob } from '@/components/Blob';
import { T } from '@/components/ui';
import { colors } from '@/theme';

/** 매거진 글을 불러오는 동안 보여 주는 캐릭터와 안내 문구. */
export function MagazineLoading() {
  return (
    <View style={styles.box} accessible accessibilityRole="progressbar" accessibilityLabel="글을 불러오는 중이에요">
      <Blob size={72} color="blue" towel />
      <T color={colors.sub}>글을 불러오는 중이에요</T>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: 10, paddingVertical: 24 },
});
