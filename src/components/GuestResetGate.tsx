import { useEffect, useRef } from 'react';
import { router, usePathname } from 'expo-router';
import { ActivityIndicator, Modal, View } from 'react-native';
import { Page, PillButton, T } from '@/components/ui';
import { finishGuestResetNavigation, retryGuestReset } from '@/lib/guestReset';
import { colors } from '@/theme';

export function GuestResetGate({ phase, message }: { phase: string; message?: string }) {
  const pathname = usePathname();
  const redirected = useRef(false);
  useEffect(() => {
    if (phase !== 'done') {
      redirected.current = false;
      return;
    }
    if (!redirected.current) {
      redirected.current = true;
      if (router.canDismiss()) router.dismissAll();
      router.replace('/');
      if (pathname !== '/') return;
    }
    if (pathname === '/') finishGuestResetNavigation();
  }, [phase, pathname]);

  return (
    <Modal visible={phase === 'running' || phase === 'failed' || phase === 'done'} onRequestClose={() => {}}>
      <Page>
        <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 16 }}>
          <T w="x" size={23}>{phase === 'failed' ? '체험 초기화가 끝나지 않았어요' : '체험을 정리하고 있어요'}</T>
          {phase === 'failed' ? (
            <>
              <T color={colors.sub}>{message}</T>
              <PillButton label="초기화 다시 시도" onPress={() => void retryGuestReset()} />
            </>
          ) : <ActivityIndicator color={colors.ink} accessibilityLabel="게스트 초기화 중" />}
        </View>
      </Page>
    </Modal>
  );
}
