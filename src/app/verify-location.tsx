import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import BathCharacter from '@/components/graphics/BathCharacter';
import LocationRadar from '@/components/graphics/LocationRadar';
import { Card, Page, PillButton, T, TopBar, go } from '@/components/ui';
import { useAsyncData } from '@/hooks/use-async-data';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { loadLocationVisit, saveLocationVisit } from '@/lib/locationVisits';
import { getBathById, getCuratedBathById } from '@/services/bathService';
import { checkVisitProximity, getCuratedVisitPoint, getExhibitionVisitPoint, isVisitPoint, VISIT_RADIUS_METERS } from '@/services/visitProximity';
import { useAccountUser } from '@/hooks/use-account-user';
import { getCuratedReviewBathId, reviewPlace, startGuestLocationVisit } from '@/services/visitReviewService';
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
  const { id, curatedId, test, purpose, date } = useLocalSearchParams<{ id?: string; curatedId?: string; test?: string; purpose?: string; date?: string }>();
  const testMode = __DEV__ && test === '1' && !id && !curatedId;
  const flow = !testMode && (purpose === 'review' || (exhibitionMode && purpose === 'record')) ? purpose : undefined;
  const user = useAccountUser();
  return <VerifyLocation key={JSON.stringify([testMode, id, curatedId, flow, user?.id])}
    bathId={id} curatedId={curatedId} flow={flow} date={date} testMode={testMode} user={user} />;
}

function VerifyLocation({ bathId, curatedId, flow, date, testMode, user }: {
  bathId?: string; curatedId?: string; flow?: 'review' | 'record'; date?: string; testMode: boolean;
  user: ReturnType<typeof useAccountUser>;
}) {
  const userId = user?.id;
  const booth = !testMode && (exhibitionMode || user?.is_anonymous === true);
  const visitId = curatedId ? `curated:${curatedId}` : bathId;
  const load = useCallback(async () => {
    if (!visitId) return null;
    const curatedPoint = !booth && curatedId ? getCuratedVisitPoint(curatedId) : undefined;
    const publicId = curatedId ? (booth || curatedPoint ? undefined : await getCuratedReviewBathId(curatedId)) : bathId;
    const [bath, curated, visit] = await Promise.all([
      publicId ? getBathById(publicId) : null,
      curatedId ? getCuratedBathById(curatedId) : null,
      userId ? loadLocationVisit(userId, visitId) : null,
    ]);
    const name = curatedId ? curated?.name : bath?.name;
    const venue = name ? (booth ? getExhibitionVisitPoint() : curatedPoint ?? (bath && isVisitPoint(bath) ? bath : undefined)) : undefined;
    return { name, venue, visit };
  }, [bathId, booth, curatedId, userId, visitId]);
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
  // A prior device-local success may have used a different reference point.
  const confirmedAt = verifiedAt ?? (!booth && !status ? data?.visit?.verifiedAt : undefined);

  const check = async () => {
    if (checking.current || (!testMode && (!venue || !userId))) return;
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
        setStatus(booth ? '체험 목욕탕 입구 주변에서 다시 시도하거나 QR을 찍어 주세요.' : '목욕탕 근처에서 다시 시도해 주세요.');
      } else if (testMode) {
        setTestPassed(true);
      } else if (venue && visitId && userId) {
        try {
          const visit = await saveLocationVisit(userId, visitId);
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

  async function continueExperience() {
    const place = curatedId ? reviewPlace(undefined, curatedId) : reviewPlace(bathId, undefined);
    if (!verifiedAt || !flow || !place || !userId || startingReview.current) return;
    startingReview.current = true;
    try {
      const experienceId = await startGuestLocationVisit(place, flow, userId);
      if (!experienceId || !active.current) return;
      if (flow === 'record') {
        router.replace({ pathname: '/ticket', params: { bath: data?.name ?? '', visitId: experienceId, ...(bathId && !curatedId ? { bathId } : {}), ...(date ? { date } : {}) } });
        return;
      }
      router.replace({ pathname: '/review-write', params: { purpose: 'review', visitId: experienceId,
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
      <TopBar title={testMode ? '개발용 위치 확인' : booth ? '전시 위치 인증' : '위치로 방문 인증'} onBack={close} />
      <View style={{ padding: 24, gap: 16 }}>
        <View style={{ alignItems: 'center', paddingVertical: 12 }}>
          {booth ? <LocationRadar /> : <BathCharacter color="mint" size={106} towel />}
        </View>
        <T w="x" size={22}>{data?.name ?? (testMode ? '휴대폰 위치 테스트' : '목욕탕 위치 확인')}</T>
        {testMode ? (
          <T color={colors.sub}>현재 위치를 테스트 장소로 사용해요. 방문 기록은 저장되지 않아요.</T>
        ) : venue ? (
          <T color={colors.sub}>{booth
            ? '중앙대 다빈치캠퍼스 810관 6층의 체험 목욕탕 입구에서 위치를 확인해 보세요.'
            : `목욕탕에서 ${VISIT_RADIUS_METERS}m 안에 있을 때 확인할 수 있어요. 방문 확인 결과는 이 기기에 저장돼요.`}</T>
        ) : null}
        {!testMode && loading ? <T color={colors.sub}>목욕탕 위치를 불러오는 중이에요.</T> : null}
        {!testMode && error ? (
          <>
            <T color={colors.warnInk}>목욕탕 정보를 불러오지 못했어요.</T>
            <PillButton kind="outline" label="다시 불러오기" onPress={retry} />
          </>
        ) : null}
        {!testMode && !loading && !error && !venue ? (
          <T color={colors.warnInk}>{booth ? '전시 위치가 아직 설정되지 않았어요. 입구에 있는 전시 QR을 이용해 주세요.' : '위치 정보가 등록된 목욕탕에서 인증을 시작해 주세요.'}</T>
        ) : null}
        {confirmedAt || testPassed ? (
          <Card style={{ gap: 4, backgroundColor: colors.mintBg }}>
            <T w="b" color={colors.mintDeep}>{testPassed ? '휴대폰 위치를 확인했어요!' : booth ? '전시 위치 확인 완료' : '위치 방문 확인 완료'}</T>
            {confirmedAt ? <T size={12} color={colors.mintDeep}>{new Date(confirmedAt).toLocaleString('ko-KR')}</T> : null}
          </Card>
        ) : null}
        {status ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="polite">
            <T color={colors.warnInk}>{status}</T>
          </View>
        ) : null}
        {testMode || venue ? (
          <PillButton disabled={busy || (!testMode && !userId)}
            label={busy ? '위치 확인 중…' : status || confirmedAt || testPassed ? '다시 위치 확인' : '현재 위치 확인'}
            onPress={() => void check()} />
        ) : null}
        {flow && verifiedAt && user?.is_anonymous ? (
          <PillButton kind="outline" label={flow === 'record' ? '전시 체험권 보기' : '이 기기에 후기 남기기'} onPress={() => void continueExperience()} />
        ) : null}
        {booth && flow ? <PillButton kind="outline" label="QR 인증으로 돌아가기" onPress={() => {
          router.replace({ pathname: '/verify', params: { purpose: flow,
            ...(bathId ? { bathId } : {}), ...(curatedId ? { curatedId } : {}), ...(date ? { date } : {}) } });
        }} /> : null}
        {flow === 'review' && verifiedAt && user && !user.is_anonymous ? (
          <T color={colors.sub}>공개 후기를 남기려면 카운터 QR을 찍어 주세요.</T>
        ) : null}
        {settings ? <PillButton kind="outline" label="설정 열기" onPress={() => {
          void Linking.openSettings().catch(() => setStatus('휴대폰 설정에서 위치 권한을 확인해 주세요.'));
        }} /> : null}
      </View>
    </Page>
  );
}
