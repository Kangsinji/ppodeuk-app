import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import BathCharacter from '@/components/graphics/BathCharacter';
import { Card, Page, PillButton, T, TopBar, go } from '@/components/ui';
import { useAsyncData } from '@/hooks/use-async-data';
import { loadLocationVisit, saveLocationVisit } from '@/lib/locationVisits';
import { getBathById, getCuratedBathById } from '@/services/bathService';
import { checkVisitProximity, getCuratedVisitPoint, isVisitPoint, VISIT_RADIUS_METERS } from '@/services/visitProximity';
import { useAccountUser } from '@/hooks/use-account-user';
import { getCuratedReviewBathId, reviewPlace, startGuestLocationReview } from '@/services/visitReviewService';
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
  const { id, curatedId, test, purpose } = useLocalSearchParams<{ id?: string; curatedId?: string; test?: string; purpose?: string }>();
  const testMode = __DEV__ && test === '1' && !id && !curatedId;
  return <VerifyLocation key={testMode ? 'test' : `${id ?? ''}:${curatedId ?? ''}:${purpose ?? ''}`}
    bathId={id} curatedId={curatedId} reviewFlow={purpose === 'review' && !testMode} testMode={testMode} />;
}

function VerifyLocation({ bathId, curatedId, reviewFlow, testMode }: {
  bathId?: string; curatedId?: string; reviewFlow: boolean; testMode: boolean;
}) {
  const user = useAccountUser();
  const visitId = curatedId ? `curated:${curatedId}` : bathId;
  const load = useCallback(async () => {
    if (!visitId) return null;
    const curatedPoint = curatedId ? getCuratedVisitPoint(curatedId) : undefined;
    const publicId = curatedId ? (curatedPoint ? undefined : await getCuratedReviewBathId(curatedId)) : bathId;
    const [bath, curated, visit] = await Promise.all([
      publicId ? getBathById(publicId) : null,
      curatedId ? getCuratedBathById(curatedId) : null,
      loadLocationVisit(visitId),
    ]);
    const name = curatedId ? curated?.name : bath?.name;
    const venue = name ? curatedPoint ?? (bath && isVisitPoint(bath) ? bath : undefined) : undefined;
    return { name, venue, visit };
  }, [bathId, curatedId, visitId]);
  const { data, loading, error, retry } = useAsyncData(load);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState(false);
  const [verifiedAt, setVerifiedAt] = useState<string>();
  const [testPassed, setTestPassed] = useState(false);
  const checking = useRef(false);
  const startingReview = useRef(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const venue = data?.venue;
  const confirmedAt = verifiedAt ?? data?.visit?.verifiedAt;

  const check = async () => {
    if (checking.current || (!testMode && !venue)) return;
    checking.current = true;
    setBusy(true);
    setStatus('');
    setSettings(false);
    setTestPassed(false);
    setVerifiedAt(undefined);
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
      } else if (venue && visitId) {
        try {
          const visit = await saveLocationVisit(visitId);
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

  async function writeReview() {
    const place = curatedId ? reviewPlace(undefined, curatedId) : reviewPlace(bathId, undefined);
    if (!verifiedAt || !place || startingReview.current) return;
    startingReview.current = true;
    try {
      const reviewId = await startGuestLocationReview(place);
      if (!reviewId || !active.current) return;
      router.replace({ pathname: '/review-write', params: { purpose: 'review', visitId: reviewId,
        ...(curatedId ? { curatedId } : bathId ? { bathId } : {}) } });
    } catch (error) {
      if (active.current) setStatus(error instanceof Error ? error.message : '후기 화면을 열지 못했어요.');
    } finally {
      startingReview.current = false;
    }
  }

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
        <T w="x" size={22}>{data?.name ?? (testMode ? '휴대폰 위치 테스트' : '목욕탕 위치 확인')}</T>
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
        {reviewFlow && verifiedAt && user?.is_anonymous ? (
          <PillButton kind="outline" label="이 기기에 후기 남기기" onPress={() => void writeReview()} />
        ) : null}
        {reviewFlow && !user?.is_anonymous ? <T color={colors.sub}>위치로 확인한 후기는 게스트로 작성할 수 있어요.</T> : null}
        {settings ? <PillButton kind="outline" label="설정 열기" onPress={() => {
          void Linking.openSettings().catch(() => setStatus('휴대폰 설정에서 위치 권한을 확인해 주세요.'));
        }} /> : null}
      </View>
    </Page>
  );
}
