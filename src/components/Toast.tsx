import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { T } from './ui';

// 화면 아래에 잠깐 떴다 사라지는 공통 알림(토스트).
// 어디서든 showToast('담겼어요!')처럼 부르면 돼요. 화면 맨 위(_layout.tsx)의 <ToastHost />가 그려 줘요.

type ToastAction = { label: string; onPress: () => void };
type Toast = { id: number; message: string; action?: ToastAction };

const SHOW_MS = 2000;
let current: Toast | null = null;
let count = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function hideToast() {
  if (timer) clearTimeout(timer);
  current = null;
  emit();
}

/** 토스트를 띄워요. 이미 떠 있으면 새 문구로 바꾸고 시간을 다시 재요. */
export function showToast(message: string, action?: ToastAction) {
  if (timer) clearTimeout(timer);
  current = { id: ++count, message, action };
  emit();
  AccessibilityInfo.announceForAccessibility(message);
  timer = setTimeout(hideToast, SHOW_MS);
}

/** 앱 맨 위에 한 번만 두면 돼요. 하단 탭바·액션바보다 위에 떠요. */
export function ToastHost() {
  const toast = useSyncExternalStore(subscribe, () => current, () => current);
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 84 }]}>
      <View key={toast.id} accessibilityLiveRegion="polite" style={styles.toast}>
        <T w="b" size={14} color={colors.white} style={styles.message}>{toast.message}</T>
        {toast.action ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => {
            const action = toast.action;
            hideToast();
            action?.onPress();
          }}>
            <T w="b" size={13} color={colors.mintBg} style={styles.action}>{toast.action.label}</T>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: 420, width: '100%',
    paddingVertical: 14, paddingHorizontal: 18, borderRadius: 18, backgroundColor: colors.ink,
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  message: { flex: 1 },
  action: { textDecorationLine: 'underline' },
});
