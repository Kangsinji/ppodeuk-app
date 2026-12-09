import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Blob } from '@/components/Blob';
import { T, Tile } from '@/components/ui';
import { colors } from '@/theme';

export default function StartScreen() {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="뽀득, 시작 화면으로 이동"
      onPress={() => router.push({ pathname: '/login', params: { from: 'start' } })}
      style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
      <Tile color={colors.cat.bath} radius={40}
        style={{ width: 210, height: 210, justifyContent: 'center', alignItems: 'center' }}>
        <Blob size={150} color="mint" towel />
      </Tile>
      <T w="x" size={48} style={{ marginTop: 14 }}>뽀득</T>
      <View style={{ height: 32, justifyContent: 'center' }}>
        <T size={13} color={colors.sub}>화면을 터치해서 시작</T>
      </View>
    </Pressable>
  );
}
