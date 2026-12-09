import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import BathCharacter from '@/components/graphics/BathCharacter';
import { Card, Page, PillButton, T, TopBar, go } from '@/components/ui';
import { useAsyncData } from '@/hooks/use-async-data';
import { loadLocationVisit, saveLocationVisit } from '@/lib/locationVisits';
import { getBathById } from '@/services/bathService';
import { checkVisitProximity, isVisitPoint, VISIT_RADIUS_METERS } from '@/services/visitProximity';
import { colors } from '@/theme';

async function currentPosition() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const options = {
    accuracy: Location.Accuracy.High,
    ...(Platform.OS === 'web' ? { maximumAge: 0 } : {}),
  };
  try {
    return await Promise.race([
      Location.getCurrentPositionAsync(options),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Location timed out')), 18_000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export default function VerifyLocationRoute() {
  const { id, test } = useLocalSearchParams<{ id?: string; test?: string }>();
  const testMode = __DEV__ && test === '1' && !id;
  return <VerifyLocation key={testMode ? 'test' : id} bathId={id} testMode={testMode} />;
}

function VerifyLocation({ bathId, testMode }: { bathId?: string; testMode: boolean }) {
  const load = useCallback(async () => {
    if (!bathId) return null;
    const [bath, visit] = await Promise.all([getBathById(bathId), loadLocationVisit(bathId)]);
    return { bath, visit };
  }, [bathId]);
  const { data, loading, error, retry } = useAsyncData(load);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState(false);
  const [verifiedAt, setVerifiedAt] = useState<string>();
  const [testPassed, setTestPassed] = useState(false);
  const checking = useRef(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const bath = data?.bath;
  const venue = bath && isVisitPoint(bath) ? bath : null;
  const confirmedAt = verifiedAt ?? data?.visit?.verifiedAt;

  const check = async () => {
    if (checking.current || (!testMode && !venue)) return;
    checking.current = true;
    setBusy(true);
    setStatus('');
    setSettings(false);
    setTestPassed(false);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!active.current) return;
      if (!permission.granted) {
        setStatus('위치 권한이 필요해요. 위치 사용을 허용해 주세요.');
        setSettings(!permission.canAskAgain && Platform.OS !== 'web');
        return;
      }
      if (!await Location.hasServicesEnabledAsync()) {
        if (active.current) setStatus('휴대폰의 위치 서비스를 켜고 다시 시도해 주세요.');
        return;
      }
      const position = await currentPosition();
      if (!active.current) return;
      const result = checkVisitProximity(venue ?? position.coords, position.coords);
      if (position.mocked || Date.now() - position.timestamp > 30_000 || result === 'inaccurate') {
        setStatus('위치를 정확히 확인하기 어려워요. 정밀 위치를 켜거나 창가에서 다시 시도해 주세요.');
      } else if (result === 'outside') {
        setStatus('목욕탕 근처에서 다시 시도해 주세요.');
      } else if (testMode) {
        setTestPassed(true);
      } else if (venue) {
        try {
          const visit = await saveLocationVisit(venue.id);
          if (active.current) setVerifiedAt(visit.verifiedAt);
        } catch {
          if (active.current) setStatus('방문 확인을 기기에 저장하지 못했어요. 다시 시도해 주세요.');
        }
      }
    } catch {
      if (active.current) setStatus('현재 위치를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      checking.current = false;
      if (active.current) setBusy(false);
    }
  };

  const close = () => {
    if (router.canGoBack()) router.back();
    else go(testMode ? '/screens' : '/search');
  };
  return (
    <Page>
      <TopBar title={testMode ? '개발용 위치 확인' : '위치로 방문 인증'} onBack={close} />
      <View style={{ padding: 24, gap: 16 }}>
        <View style={{ alignItems: 'center', paddingVertical: 12 }}>
          <BathCharacter color="mint" size={106} towel />
        </View>
        <T w="x" size={22}>{bath?.name ?? (testMode ? '휴대폰 위치 테스트' : '목욕탕 위치 확인')}</T>
        {testMode ? (
          <T color={colors.sub}>현재 위치를 테스트 장소로 사용해요. 방문 기록은 저장되지 않아요.</T>
        ) : venue ? (
          <T color={colors.sub}>목욕탕에서 {VISIT_RADIUS_METERS}m 안에 있을 때 확인할 수 있어요. 방문 확인 결과는 이 기기에 저장돼요.</T>
        ) : null}
        {!testMode && loading ? <T color={colors.sub}>목욕탕 위치를 불러오는 중이에요.</T> : null}
        {!testMode && error ? (
          <>
            <T color={colors.warnInk}>목욕탕 정보를 불러오지 못했어요.</T>
            <PillButton kind="outline" label="다시 불러오기" onPress={retry} />
          </>
        ) : null}
        {!testMode && !loading && !error && !venue ? (
          <T color={colors.warnInk}>위치 정보가 등록된 목욕탕에서 인증을 시작해 주세요.</T>
        ) : null}
        {confirmedAt || testPassed ? (
          <Card style={{ gap: 4, backgroundColor: colors.mintBg }}>
            <T w="b" color={colors.mintDeep}>{testPassed ? '휴대폰 위치를 확인했어요!' : '위치 방문 확인 완료'}</T>
            {confirmedAt ? <T size={12} color={colors.mintDeep}>{new Date(confirmedAt).toLocaleString('ko-KR')}</T> : null}
          </Card>
        ) : null}
        {status ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="polite">
            <T color={colors.warnInk}>{status}</T>
          </View>
        ) : null}
        {testMode || venue ? (
          <PillButton disabled={busy}
            label={busy ? '위치 확인 중…' : status || confirmedAt || testPassed ? '다시 위치 확인' : '현재 위치 확인'}
            onPress={() => void check()} />
        ) : null}
        {settings ? <PillButton kind="outline" label="설정 열기" onPress={() => {
          void Linking.openSettings().catch(() => setStatus('휴대폰 설정에서 위치 권한을 확인해 주세요.'));
        }} /> : null}
      </View>
    </Page>
  );
}
