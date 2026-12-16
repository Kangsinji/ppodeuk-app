import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { WebView } from 'react-native-webview';
import { currentAccount } from '@/lib/account';
import { recordExhibitionVisit } from '@/lib/exhibition';
import { exhibitionReceiptOcrPage, matchesExhibitionReceipt } from '@/lib/exhibitionReceipt';
import BathCharacter from '@/components/graphics/BathCharacter';
import { Card, Page, PillButton, T, TopBar, go } from '@/components/ui';
import { useAsyncData } from '@/hooks/use-async-data';
import { useAccountUser } from '@/hooks/use-account-user';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { verifyVisitReceipt } from '@/services/receiptVerificationService';
import { getCuratedReviewBathId, getReviewPlace, reviewPlace } from '@/services/visitReviewService';
import { colors } from '@/theme';

// 영수증 글자가 읽히도록 화질을 조금만 낮춰요(5MB 제한 안에 들어오게).
const PICK_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], base64: true, quality: 0.6 };

// 05 방문 인증 → 영수증으로 인증 (QR 인증과 별개 화면)
export default function VerifyReceiptRoute() {
  const { bathId, curatedId, purpose } = useLocalSearchParams<{ bathId?: string; curatedId?: string; purpose?: string }>();
  const publicId = typeof bathId === 'string' && bathId ? bathId : undefined;
  const editorialId = typeof curatedId === 'string' && curatedId ? curatedId : undefined;
  return <VerifyReceipt key={`${publicId ?? ''}:${editorialId ?? ''}:${purpose ?? ''}`}
    bathId={publicId} curatedId={editorialId} forReview={purpose === 'review'} />;
}

function VerifyReceipt({ bathId, curatedId, forReview }: { bathId?: string; curatedId?: string; forReview: boolean }) {
  const user = useAccountUser();
  const demo = user?.is_anonymous === true;
  const exhibition = exhibitionMode;
  const load = useCallback(async () => {
    if (!forReview) return null;
    const linkedId = !exhibition && !bathId && curatedId ? await getCuratedReviewBathId(curatedId) : undefined;
    const place = exhibition && curatedId ? reviewPlace(undefined, curatedId) : reviewPlace(bathId ?? linkedId, curatedId);
    if (!place) return null;
    const bath = await getReviewPlace(place);
    return bath ? { place, name: bath.name } : null;
  }, [bathId, curatedId, exhibition, forReview]);
  const { data, loading, error, retry } = useAsyncData(load);
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset>();
  const [busy, setBusy] = useState<'camera' | 'library' | 'verify' | null>(null);
  const [message, setMessage] = useState('');
  const [settings, setSettings] = useState(false);
  const [ocrPage, setOcrPage] = useState<string>();
  const ocrRequest = useRef<{ finish: (text?: string) => void } | null>(null);
  const inFlight = useRef(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; ocrRequest.current?.finish(); };
  }, []);

  async function pick(source: 'camera' | 'library') {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(source);
    setMessage('');
    setSettings(false);
    try {
      if (Platform.OS !== 'web') {
        const permission = source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          if (active.current) {
            setMessage(source === 'camera'
              ? '영수증을 촬영하려면 카메라 접근을 허용해 주세요. 앨범에서 고를 수도 있어요.'
              : '영수증 사진을 고르려면 사진 접근을 허용해 주세요.');
            setSettings(!permission.canAskAgain);
          }
          return;
        }
      }
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync(PICK_OPTIONS)
        : await ImagePicker.launchImageLibraryAsync(PICK_OPTIONS);
      if (!active.current || result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64) throw new Error('No base64');
      setPhoto(asset);
    } catch {
      if (active.current) {
        setMessage(source === 'camera'
          ? '카메라를 열지 못했어요. 다시 시도하거나 앨범에서 골라 주세요.'
          : '사진을 불러오지 못했어요. 다시 시도해 주세요.');
      }
    } finally {
      inFlight.current = false;
      if (active.current) setBusy(null);
    }
  }

  function readDemoPhoto(base64: string): Promise<string> {
    if (Platform.OS === 'web') throw new Error('Expo Go에서 체험용 영수증을 촬영해 주세요.');
    const html = exhibitionReceiptOcrPage(base64);
    return new Promise((resolve, reject) => {
      const finish = (text?: string) => {
        if (ocrRequest.current?.finish !== finish) return;
        clearTimeout(timer);
        ocrRequest.current = null;
        if (active.current) setOcrPage(undefined);
        if (text === undefined) reject(new Error('글자 인식을 시작하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'));
        else resolve(text);
      };
      const timer = setTimeout(finish, 40_000);
      ocrRequest.current = { finish };
      setOcrPage(html);
    });
  }

  async function verify() {
    if (!data || !photo?.base64 || inFlight.current) return;
    inFlight.current = true;
    setBusy('verify');
    setMessage('');
    try {
      const account = await currentAccount();
      if (!active.current) return;
      if (!account || account.id !== user?.id || account.is_anonymous !== user.is_anonymous || exhibitionMode !== exhibition) {
        throw new Error('계정 상태가 바뀌었어요. 다시 시도해 주세요.');
      }
      let result: { place: typeof data.place; visitId: string };
      if (account.is_anonymous) {
        const text = await readDemoPhoto(photo.base64);
        if (!active.current) return;
        if (!matchesExhibitionReceipt(text)) {
          throw new Error('체험용 영수증인지 확인하지 못했어요. 영수증의 큰 영문 두 줄이 모두 보이게 다시 찍어 주세요.');
        }
        const current = await currentAccount();
        if (!active.current) return;
        if (exhibitionMode !== exhibition || !current?.is_anonymous || current.id !== account.id) {
          throw new Error('체험 세션이 바뀌었어요. 다시 시도해 주세요.');
        }
        const visitId = recordExhibitionVisit(`${data.place.source}:${data.place.id}`, account.id, 'review', 'receipt');
        if (!visitId) throw new Error('체험용 영수증 인증을 완료하지 못했어요.');
        result = { place: data.place, visitId };
      } else {
        result = await verifyVisitReceipt(data.place, photo.base64);
      }
      if (!active.current) return;
      const reviewCuratedId = result.place.source === 'curated' ? result.place.id : curatedId;
      router.replace({ pathname: '/review-write', params: {
        purpose: 'review',
        visitId: result.visitId,
        ...(result.place.source === 'public' ? { bathId: result.place.id } : {}),
        ...(reviewCuratedId ? { curatedId: reviewCuratedId } : {}),
      } });
    } catch (cause) {
      if (active.current) setMessage(cause instanceof Error ? cause.message : '영수증 인증을 완료하지 못했어요.');
    } finally {
      inFlight.current = false;
      if (active.current) setBusy(null);
    }
  }

  const close = () => {
    if (router.canGoBack()) router.back();
    else go('/search');
  };
  const blocked = !forReview ? '인증할 목욕탕을 먼저 선택해 주세요.'
    : user === null ? '게스트로 시작하거나 로그인한 뒤 다시 시도해 주세요.' : null;

  return (
    <Page>
      <TopBar title={demo ? "게스트 영수증 인증" : "영수증으로 방문 인증"} onBack={close} />
      {ocrPage ? (
        <WebView source={{ html: ocrPage, baseUrl: 'https://cdn.jsdelivr.net/' }}
          originWhitelist={['*']} style={styles.ocrEngine}
          onShouldStartLoadWithRequest={({ url }) => url === 'about:blank' || url === 'https://cdn.jsdelivr.net/'}
          onError={() => ocrRequest.current?.finish()}
          onContentProcessDidTerminate={() => ocrRequest.current?.finish()}
          onMessage={({ nativeEvent }) => {
            try {
              const result = JSON.parse(nativeEvent.data);
              ocrRequest.current?.finish(typeof result?.text === 'string' ? result.text : undefined);
            } catch {
              ocrRequest.current?.finish();
            }
          }} />
      ) : null}
      <View style={{ padding: 24, gap: 16, flexGrow: 1 }}>
        {photo ? (
          <Image source={{ uri: photo.uri }} accessibilityLabel="선택한 영수증 사진" contentFit="contain" style={styles.preview} />
        ) : (
          <View style={{ alignItems: 'center', paddingVertical: 12 }}>
            <BathCharacter color="mint" size={106} towel />
          </View>
        )}

        {blocked ? <T color={colors.warnInk}>{blocked}</T> : null}
        {!blocked && user === undefined ? <T color={colors.sub}>계정을 확인하고 있어요.</T> : null}
        {!blocked && loading ? <T color={colors.sub}>목욕탕 정보를 불러오는 중이에요.</T> : null}
        {!blocked && error ? (
          <>
            <T color={colors.warnInk}>목욕탕 정보를 불러오지 못했어요.</T>
            <PillButton kind="outline" label="다시 불러오기" onPress={retry} />
          </>
        ) : null}
        {!blocked && !loading && !error && !data ? <T color={colors.warnInk}>인증할 목욕탕을 찾지 못했어요.</T> : null}

        {data && user ? (
          <>
            <T w="x" size={22}>{demo ? '전시 체험용 영수증을 보여 주세요' : `${data.name}\n영수증을 보여 주세요`}</T>
            {demo ? (
              <T color={colors.sub}>부스에 놓인 영수증의 큰 영문 두 줄이 밝고 선명하게 보이도록 찍어 주세요.</T>
            ) : (
              <T color={colors.sub}>상호명·전화번호·주소가 보이게 영수증 전체를 찍어 주세요. 결제 날짜와 상관없이 이 목욕탕 영수증이면 인증할 수 있어요.</T>
            )}
            {!demo ? <Card style={{ gap: 4 }}>
              <T size={13} color={colors.sub}>· 구겨진 곳을 펴고 밝은 곳에서 찍어 주세요.</T>
              <T size={13} color={colors.sub}>· 한 번 인증에 쓴 영수증은 다시 쓸 수 없어요.</T>
              <T size={13} color={colors.sub}>· 사진은 방문 확인에만 쓰고 다른 사람에게 보이지 않아요.</T>
            </Card> : null}
          </>
        ) : null}

        {message ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="polite">
            <T color={colors.warnInk}>{message}</T>
          </View>
        ) : null}

        {data && user ? (
          <View style={{ marginTop: 'auto', gap: 10 }}>
            {photo ? (
              <>
                <PillButton icon="check" label={busy === 'verify' ? '영수증을 확인하는 중…' : '이 영수증으로 인증하기'}
                  disabled={busy !== null} onPress={() => void verify()} />
                <PillButton kind="outline" icon="camera" label={busy === 'camera' ? '카메라 여는 중…' : '다시 찍기'}
                  disabled={busy !== null} onPress={() => void pick('camera')} />
                <PillButton kind="ghost" label="앨범에서 다시 고르기" disabled={busy !== null} onPress={() => void pick('library')} />
              </>
            ) : (
              <>
                <PillButton icon="camera" label={busy === 'camera' ? '카메라 여는 중…' : '카메라로 촬영'}
                  disabled={busy !== null} onPress={() => void pick('camera')} />
                <PillButton kind="outline" icon="image" label={busy === 'library' ? '앨범 여는 중…' : '앨범에서 고르기'}
                  disabled={busy !== null} onPress={() => void pick('library')} />
              </>
            )}
            {settings ? <PillButton kind="outline" label="설정 열기" onPress={() => {
              void Linking.openSettings().catch(() => setMessage('휴대폰 설정에서 권한을 확인해 주세요.'));
            }} /> : null}
          </View>
        ) : null}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  ocrEngine: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  preview: { width: '100%', aspectRatio: 3 / 4, borderRadius: 16, backgroundColor: colors.white },
});
