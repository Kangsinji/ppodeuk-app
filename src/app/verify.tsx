import { useCallback, useRef, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Blob } from '@/components/Blob';
import { Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { useAccountUser } from '@/hooks/use-account-user';
import { useAsyncData } from '@/hooks/use-async-data';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { exhibitionQrPayload, isExhibitionVisitId } from '@/lib/exhibition';
import { getCuratedReviewBathId, getReviewPlace, reviewPlace, verifyVisitQr } from '@/services/visitReviewService';
import { getCuratedVisitPoint, getExhibitionVisitPoint, isVisitPoint } from '@/services/visitProximity';
import { colors } from '@/theme';

const METHODS = [
  { id: 'qr', name: '카운터 QR 찍기', desc: '제휴 목욕탕 카운터에 붙어 있어요', badge: '추천' },
  { id: 'gps', name: '위치로 인증', desc: 'QR이 없는 목욕탕일 때', badge: '' },
  { id: 'receipt', name: '영수증 촬영', desc: '위치가 잡히지 않을 때', badge: '' },
];

// 05 방문 인증
export default function Verify() {
  const { purpose, bathId, curatedId, date } = useLocalSearchParams<{ purpose?: string; bathId?: string; curatedId?: string; date?: string }>();
  const flow = purpose === 'review' || purpose === 'record' ? purpose : undefined;
  const publicId = typeof bathId === 'string' && bathId ? bathId : undefined;
  const editorialId = typeof curatedId === 'string' && curatedId ? curatedId : undefined;
  return <VisitVerification key={`${flow ?? 'demo'}:${publicId ?? ''}:${editorialId ?? ''}`}
    purpose={flow} bathId={publicId} curatedId={editorialId} date={typeof date === 'string' ? date : undefined} />;
}

function VisitVerification({ purpose, bathId, curatedId, date }: {
  purpose?: 'review' | 'record'; bathId?: string; curatedId?: string; date?: string;
}) {
  const user = useAccountUser();
  const booth = exhibitionMode || user?.is_anonymous === true;
  const [m, setM] = useState('qr');
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState('');
  const scene = useRef(0);
  const scannerOpen = useRef(false);
  const requestInFlight = useRef(false);
  const loadBath = useCallback(async () => {
    if (!purpose) return null;
    const linkedId = !exhibitionMode && !bathId && curatedId ? await getCuratedReviewBathId(curatedId) : undefined;
    const place = reviewPlace(bathId ?? linkedId, curatedId);
    if (!place) return null;
    const bath = await getReviewPlace(place);
    return bath ? { place, bath } : null;
  }, [bathId, curatedId, purpose]);
  const { data: destination, loading, error, retry } = useAsyncData(loadBath);

  useFocusEffect(useCallback(() => () => {
    scene.current += 1;
    closeScanner();
  }, []));

  const gpsAvailable = Boolean(destination && (booth && (purpose === 'review' || (exhibitionMode && purpose === 'record'))
    ? getExhibitionVisitPoint()
    : purpose === 'review' && (
      ('latitude' in destination.bath && isVisitPoint(destination.bath)) ||
      (curatedId && getCuratedVisitPoint(curatedId))
    )));

  function openLocation() {
    if (!gpsAvailable || !destination || !purpose) return;
    go({ pathname: '/verify-location', params: {
      ...(destination.place.source === 'public' ? { id: destination.place.id } : {}),
      ...(curatedId ? { curatedId } : {}),
      ...(date ? { date } : {}),
      purpose,
    } });
  }

  // 영수증 인증은 별도 화면에서 해요. QR 인증 흐름과는 섞이지 않아요.
  const receiptAvailable = purpose === 'review' && !exhibitionMode;

  function openReceipt() {
    if (!receiptAvailable) return;
    go({ pathname: '/verify-receipt', params: {
      ...(bathId ? { bathId } : {}),
      ...(curatedId ? { curatedId } : {}),
      purpose: 'review',
    } });
  }

  function closeScanner() {
    scannerOpen.current = false;
    setScanning(false);
  }

  async function openScanner() {
    const currentScene = scene.current;
    setMessage('');
    try {
      const currentPermission = await getPermission();
      if (currentPermission.granted || (currentPermission.canAskAgain && (await requestPermission()).granted)) {
        if (currentScene === scene.current) {
          scannerOpen.current = true;
          setScanning(true);
        }
      } else if (currentScene === scene.current) {
        setMessage('QR을 스캔하려면 카메라 접근을 허용해 주세요.');
      }
    } catch {
      if (currentScene === scene.current) setMessage('카메라를 열지 못했어요. 권한을 확인하고 다시 시도해 주세요.');
    }
  }

  async function scanQr({ data }: BarcodeScanningResult) {
    if (!scannerOpen.current || !destination || !purpose || requestInFlight.current) return;
    const { bath } = destination;
    const place = curatedId && data.trim() === exhibitionQrPayload
      ? { source: 'curated' as const, id: curatedId } : destination.place;
    const currentScene = scene.current;
    requestInFlight.current = true;
    closeScanner();
    setVerifying(true);
    try {
      const visitId = await verifyVisitQr(place, data, purpose);
      if (currentScene !== scene.current) return;
      if (!visitId) {
        setMessage('다른 목욕탕의 QR이거나 만료·사용된 QR이에요. 이 시설의 새 QR을 받아 주세요.');
        return;
      }
      const publicParams = place.source === 'public' ? { bathId: place.id } : {};
      if (purpose === 'review') {
        const reviewCuratedId = place.source === 'curated' ? place.id : curatedId;
        router.replace({ pathname: '/review-write', params: {
          purpose, visitId, ...publicParams, ...(reviewCuratedId ? { curatedId: reviewCuratedId } : {}),
        } });
      } else {
        const params = { bath: bath.name, ...publicParams, ...(date ? { date } : {}) };
        if (isExhibitionVisitId(visitId)) router.replace({ pathname: '/ticket', params: { ...params, visitId } });
        else router.replace({ pathname: '/record', params });
      }
    } catch (error) {
      if (currentScene === scene.current) {
        setMessage(error instanceof Error ? error.message : '방문 인증을 확인하지 못했어요. 다시 스캔해 주세요.');
      }
    } finally {
      requestInFlight.current = false;
      setVerifying(false);
    }
  }

  if (purpose && !destination) {
    return (
      <Page>
        <TopBar title="방문 인증" />
        <View style={{ padding: 24, gap: 12 }}>
          <T>{loading ? '목욕탕 정보를 불러오는 중이에요.' : error ? '목욕탕 정보를 불러오지 못했어요.' : '인증할 목욕탕을 먼저 선택해 주세요.'}</T>
          {error ? <PillButton kind="outline" label="다시 시도" onPress={retry} /> : null}
        </View>
      </Page>
    );
  }

  if (scanning) {
    return (
      <Page>
        <TopBar title="QR 인증" onBack={closeScanner} />
        <View style={{ padding: 24, gap: 16 }}>
          <View style={{ gap: 6 }}>
            <T w="x" size={22}>{destination?.bath.name}</T>
            <T color={colors.sub}>QR 코드가 화면 가운데에 오도록 맞춰 주세요.</T>
          </View>
          <View style={{ width: '100%', maxWidth: 400, aspectRatio: 1, alignSelf: 'center', borderRadius: 20,
            overflow: 'hidden', backgroundColor: colors.ink }}>
            <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={scanQr}
              onMountError={() => { closeScanner(); setMessage('카메라를 시작하지 못했어요. 다시 시도해 주세요.'); }} />
            <View pointerEvents="none" style={{ position: 'absolute', top: '20%', bottom: '20%', left: '20%', right: '20%',
              borderWidth: 2, borderColor: colors.white, borderRadius: 16 }} />
          </View>
          <PillButton kind="outline" label="스캔 취소" onPress={closeScanner} />
        </View>
      </Page>
    );
  }

  return (
    <Page>
      <TopBar title={purpose ? exhibitionMode ? '전시 방문 인증' : '방문 인증' : '방문 인증 예시'} />
      <View style={{ paddingHorizontal: 24, paddingTop: 18 }}>
        <T w="x" size={24}>{`${destination?.bath.name ?? '을지로 청수탕'}에\n다녀오셨군요!`}</T>
        <T size={14} color={colors.sub} style={{ marginTop: 6 }}>{purpose === 'review' ? '방문을 인증하면 후기를 쓸 수 있어요.'
          : purpose ? '방문을 인증하고 목욕 기록을 남겨 보세요.' : '인증하면 오늘 기록이 입장권이 돼요'}</T>
      </View>

      <View style={{ height: 220, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(111,184,240,0.10)' }} />
        <View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(111,184,240,0.16)' }} />
        <View style={{ position: 'absolute', width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(111,184,240,0.24)' }} />
        <Blob size={78} color="blue" />
        {!purpose ? <Row gap={6} style={{ position: 'absolute', bottom: 6, height: 32, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.ink }}>
          <Feather name="check" size={13} color="#7EE2C4" />
          <T w="m" size={13} color={colors.white}>위치 확인 문구 예시</T>
        </Row> : null}
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 16, gap: 8 }}>
        <T w="b" size={13} color="#3A3A3A">인증 방법</T>
        {METHODS.map((x) => {
          const on = m === x.id;
          const unavailable = Boolean(purpose && ((x.id === 'receipt' && !receiptAvailable) || (x.id === 'gps' && !gpsAvailable)));
          return (
            <Pressable key={x.id} onPress={() => {
              closeScanner();
              setMessage('');
              setM(x.id);
            }} disabled={unavailable || verifying} accessibilityRole="radio" accessibilityState={{ selected: on, disabled: unavailable }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.white, borderWidth: 2, borderColor: on ? colors.ink : 'transparent' }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.ink : colors.white, borderWidth: on ? 0 : 2, borderColor: '#CFCBC3' }}>
                {on ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.white }} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <T w="b" size={15}>{x.name}</T>
                <T size={12} color={colors.sub}>{unavailable ? x.id === 'gps' && booth && purpose ? '전시 위치 설정 전에는 입구 QR로 체험해 주세요.'
                  : x.id === 'gps' && purpose === 'review' ? '이 장소에 등록된 좌표가 없어요.'
                  : x.id === 'receipt' && exhibitionMode ? '전시 체험에서는 입구 QR로 인증해 주세요.' : '아직 이용할 수 없어요.'
                  : x.id === 'gps' && purpose ? booth ? '체험 목욕탕 입구로 이동해 위치를 확인해요.' : '목욕탕 근처에서 현재 위치를 확인해요.'
                  : x.id === 'receipt' && purpose ? '상호명·전화번호가 보이게 영수증을 찍어요. 날짜는 상관없어요.'
                  : purpose && exhibitionMode ? '전시장에 인쇄된 뽀득 QR을 스캔해 주세요.' : x.desc}</T>
              </View>
              <T w="b" size={11}>{x.badge}</T>
            </Pressable>
          );
        })}
      </View>

      {purpose ? (
        <View style={{ marginTop: 'auto', padding: 24, gap: 10 }}>
          {message ? <View accessibilityLiveRegion="polite"><T color={colors.warnInk}>{message}</T></View> : null}
          {m === 'qr' && permission && !permission.granted && !permission.canAskAgain ? (
            <PillButton kind="outline" label="카메라 설정 열기" onPress={() => {
              void Linking.openSettings().catch(() => setMessage('설정 앱에서 카메라 권한을 허용해 주세요.'));
            }} />
          ) : null}
          {m === 'gps' ? <PillButton label="현재 위치 확인" onPress={openLocation} />
            : m === 'receipt' ? <PillButton label="영수증 촬영하기" onPress={openReceipt} />
            : <PillButton label={verifying ? '방문을 확인하는 중…' : '방문 인증 QR 스캔'} disabled={verifying} onPress={openScanner} />}
        </View>
      ) : <View style={{ marginTop: 'auto', paddingHorizontal: 24, paddingBottom: 12 }}>
        <T size={12} color={colors.sub} style={{ textAlign: 'center', marginBottom: 10 }}>방문 후 24시간 안에 인증할 수 있어요</T>
        <PillButton label="입장권 예시 보기" onPress={() => go('/ticket')} />
      </View>}
    </Page>
  );
}
