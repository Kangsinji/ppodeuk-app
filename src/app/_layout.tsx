import { Stack } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NotoSansKR_400Regular } from '@expo-google-fonts/noto-sans-kr/400Regular';
import { NotoSansKR_500Medium } from '@expo-google-fonts/noto-sans-kr/500Medium';
import { NotoSansKR_700Bold } from '@expo-google-fonts/noto-sans-kr/700Bold';
import { NotoSansKR_900Black } from '@expo-google-fonts/noto-sans-kr/900Black';
import { colors } from '@/theme';
import { GuestResetGate } from '@/components/GuestResetGate';
import { ToastHost } from '@/components/Toast';
import { BathFavoritesProvider } from '@/components/BathFavoritesProvider';
import { getGuestResetSnapshot, restoreGuestReset, subscribeGuestReset } from '@/lib/guestReset';

// 하단 메뉴로 오가는 화면들. 밀려 들어오는 효과 없이 바로 바뀌어요. (상세 화면은 기존 효과 그대로)
const TAB_SCREENS = new Set(['home', 'calendar', 'archive', 'magazine', 'profile']);

export default function RootLayout() {
  // 필요한 굵기 4개만 불러와요 (전체를 불러오면 50MB가 넘어요)
  const [loaded, fontError] = useFonts({ NotoSansKR_400Regular, NotoSansKR_500Medium, NotoSansKR_700Bold, NotoSansKR_900Black });
  const guestReset = useSyncExternalStore(subscribeGuestReset, getGuestResetSnapshot, getGuestResetSnapshot);
  useEffect(() => { void restoreGuestReset(); }, []);
  if ((!loaded && !fontError) || guestReset.phase === 'loading') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <BathFavoritesProvider>
        <Stack screenOptions={({ route }) => ({
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          ...(TAB_SCREENS.has(route.name) ? { animation: 'none', gestureEnabled: false } : null),
        })} />
      </BathFavoritesProvider>
      <ToastHost />
      <GuestResetGate phase={guestReset.phase} message={guestReset.message} />
    </SafeAreaProvider>
  );
}
