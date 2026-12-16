import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { ReactNode } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Card, Chip, Page, PillButton, Row, T, Tag, TopBar } from '@/components/ui';
import { useAccountUser } from '@/hooks/use-account-user';
import { useAsyncData } from '@/hooks/use-async-data';
import { getExhibitionVisit, isExhibitionVisitId, trackGuestReviewPhoto } from '@/lib/exhibition';
import { trackExperienceWrite } from '@/lib/experienceWrites';
import { bathDetailHref } from '@/services/bathDisplay';
import { editOwnGuestReview, getOwnGuestReview, getReviewPlace, getVerifiedReviewVisitDate, getVisitReviewStatus, isVisitUuid, reviewPlace, submitVisitReview, uploadVisitReviewPhoto, type ReviewPlace } from '@/services/visitReviewService';
import { colors, fonts } from '@/theme';
import { CLEANLINESS, CROWD, MOODS, PURPOSES, REVISIT, visitDateInKorea, type ReviewExperience } from '@/data/reviewExperience';


export default function ReviewWrite() {
  const { bathId, visitId, curatedId, purpose, edit } = useLocalSearchParams<{
    bathId?: string; visitId?: string; curatedId?: string; purpose?: string; edit?: string;
  }>();
  const user = useAccountUser();
  const place = useMemo(() => reviewPlace(bathId, curatedId), [bathId, curatedId]);
  const editing = edit === '1';
  const validId = purpose === 'review' && (isExhibitionVisitId(visitId) || (!editing && isVisitUuid(visitId))) ? visitId : undefined;
  const valid = place && validId;
  const userId = user?.id;
  const load = useCallback(async () => {
    if (!place || !validId || !userId) return null;
    const original = editing ? await getOwnGuestReview(place, validId) : undefined;
    const status = editing ? original ? 'ready' : 'invalid' : await getVisitReviewStatus(place, validId);
    if (status === 'invalid') return null;
    const displayPlace = typeof curatedId === 'string' && curatedId ? { source: 'curated' as const, id: curatedId } : place;
    const [bath, visitDate] = await Promise.all([
      getReviewPlace(displayPlace),
      original ? original.visit_date ?? visitDateInKorea(new Date(original.created_at)) : getVerifiedReviewVisitDate(place, validId),
    ]);
    if (!bath || !visitDate) return null;
    const method = original?.method ?? getExhibitionVisit(validId, userId, 'review')?.method;
    const region = 'area' in bath ? bath.area : [bath.province, bath.district].filter(Boolean).join(' ');
    return { name: bath.name, region, visitDate, status, original, method };
  }, [place, validId, userId, curatedId, editing]);
  const { data, loading, error, retry } = useAsyncData(load);
  const goBack = () => {
    if (typeof curatedId === 'string' && curatedId) router.dismissTo(bathDetailHref('curated', curatedId));
    else if (typeof bathId === 'string' && bathId) router.dismissTo(bathDetailHref('public', bathId));
    else if (router.canGoBack()) router.back();
    else router.replace('/search');
  };

  if (valid && place && userId && data) {
    return <ReviewForm key={`${userId}:${place.source}:${place.id}:${valid}`} place={place} visitId={valid}
      bathName={data.name} region={data.region ?? ''} visitDate={data.visitDate} original={data.original} method={data.method} previouslySaved={data.status === 'published'} onBack={goBack} />;
  }

  const checking = valid && (user === undefined || loading);
  return (
    <Page>
      <TopBar title={editing ? '후기 수정' : '방문 후기 쓰기'} onBack={goBack} />
      <View style={{ padding: 24, gap: 12 }}>
        {checking ? <ActivityIndicator color={colors.ink} /> : null}
        <T>{checking ? '방문 인증을 확인하는 중이에요.' : error ? '방문 인증을 확인하지 못했어요.' : editing ? '이 목욕탕에서 내가 작성한 후기를 찾지 못했어요.' : '이 목욕탕의 본인 방문 인증이 필요해요.'}</T>
        {error ? <PillButton kind="outline" label="다시 시도" onPress={retry} /> : null}
        {!checking ? <PillButton kind="ghost" label="돌아가기" onPress={goBack} /> : null}
      </View>
    </Page>
  );
}

function ReviewForm({ place, visitId, bathName, region, visitDate, previouslySaved, original, method, onBack }: {
  place: ReviewPlace; visitId: string; bathName: string; region: string; visitDate: string;
  previouslySaved: boolean; original?: Awaited<ReturnType<typeof getOwnGuestReview>>; method?: 'location' | 'qr' | 'receipt'; onBack: () => void;
}) {
  const exhibition = isExhibitionVisitId(visitId);
  const editing = Boolean(original);
  const [summary, setSummary] = useState(original?.body ?? '');
  const [experience, setExperience] = useState<ReviewExperience>(original?.experience ?? { moods: [], purposes: [] });
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset>();
  const [removeOriginalPhoto, setRemoveOriginalPhoto] = useState(false);
  const photoUri = photo?.uri ?? (removeOriginalPhoto ? undefined : original?.photoUrl);
  const uploaded = useRef<string | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [stage, setStage] = useState<'photo' | 'save'>();
  const [saved, setSaved] = useState(previouslySaved);
  const [message, setMessage] = useState('');
  const inFlight = useRef(false);
  const busy = Boolean(stage) || picking;

  function update<K extends keyof ReviewExperience>(key: K, value: ReviewExperience[K]) {
    setExperience((current) => ({ ...current, [key]: value }));
  }

  function toggle(key: 'moods' | 'purposes', value: string) {
    setExperience((current) => ({ ...current, [key]: current[key].includes(value)
      ? current[key].filter((item) => item !== value) : [...current[key], value] }));
  }

  async function choosePhoto() {
    if (busy || inFlight.current) return;
    setPicking(true);
    setMessage('');
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setMessage('사진을 선택하려면 기기 설정에서 사진 접근을 허용해 주세요.');
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.7 });
      if (!result.canceled) {
        if (!result.assets[0]?.base64) throw new Error('선택한 사진을 읽지 못했어요.');
        await trackExperienceWrite(() => trackGuestReviewPhoto(result.assets[0].uri));
        setPhoto(result.assets[0]);
        uploaded.current = undefined;
      }
    } catch {
      setMessage('사진을 불러오지 못했어요. 다시 시도해 주세요.');
    } finally {
      setPicking(false);
    }
  }

  async function submit() {
    if (!visitDate || !summary.trim() || busy || inFlight.current || saved) return;
    inFlight.current = true;
    setStage(photo?.base64 && !exhibition && !uploaded.current ? 'photo' : 'save');
    setMessage('');
    try {
      await trackExperienceWrite(async () => {
        if (editing) {
          await editOwnGuestReview(place, visitId, summary, experience, photo?.base64 ?? (removeOriginalPhoto ? null : undefined));
          return;
        }
        if (photo?.base64 && !exhibition && !uploaded.current) {
          uploaded.current = await uploadVisitReviewPhoto(visitId, photo.base64);
          setStage('save');
        }
        await submitVisitReview(place, visitId, summary, experience, { path: uploaded.current, base64: photo?.base64 ?? undefined });
      });
      if (editing) onBack();
      else setSaved(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '후기를 등록하지 못했어요. 다시 시도해 주세요.');
    } finally {
      inFlight.current = false;
      setStage(undefined);
    }
  }

  return (
    <Page keyboardInsets>
      <TopBar title={saved ? '후기 작성 완료' : editing ? '후기 수정' : '방문 후기 쓰기'} onBack={() => { if (!busy) onBack(); }} />
      <View style={styles.content}>
        <Card style={{ alignItems: 'flex-start', gap: 8 }}>
          <Tag label={method === 'location' ? '위치 확인 · 이 기기에 저장' : method === 'receipt' ? '체험용 영수증 인증 완료' : exhibition ? '전시 체험 인증' : '방문 인증 완료'} />
          <T size={22} w="x">{bathName}</T>
          {region ? <T size={13} color={colors.sub}>{region}</T> : null}
          {saved ? <T>{method === 'location' ? '이 기기에 위치 확인 후기를 저장했어요.'
            : exhibition ? '이 기기에 전시 체험 후기를 저장했어요.' : '방문 후기를 등록했어요.'}</T> : null}
        </Card>
        {saved ? <PillButton label="장소 상세페이지 돌아가기" onPress={onBack} /> : (
          <>
            <Field label="방문 날짜" required>
              <View style={styles.date}><T w="b">{visitDate.replace(/-/g, '.')}</T><T size={12} color={colors.sub}>인증 날짜</T></View>
            </Field>
            <Field label="한 줄 후기" required>
              <TextInput accessibilityLabel="한 줄 후기" value={summary}
                onChangeText={(value) => setSummary(Array.from(value.replace(/[\r\n]/g, ' ')).slice(0, 60).join(''))}
                editable={!busy} placeholder="예: 평일 오전에 한산해서 오래 쉬었어요" placeholderTextColor={colors.sub} style={styles.input} />
              <T size={12} color={colors.sub} style={{ textAlign: 'right' }}>{Array.from(summary).length}/60</T>
            </Field>
            <Field label="자세한 방문 후기">
              <TextInput accessibilityLabel="자세한 방문 후기" multiline editable={!busy} value={experience.details ?? ''}
                onChangeText={(value) => update('details', value)}
                placeholder="공간, 시설, 이용 흐름처럼 다른 방문자에게 도움이 될 이야기" placeholderTextColor={colors.sub} style={[styles.input, styles.multiline]} />
            </Field>
            <Field label="방문 당시 분위기">
              <Row wrap gap={6}>{MOODS.map((item) => <Chip key={item} label={item} on={experience.moods.includes(item)}
                onPress={() => { if (!busy) toggle('moods', item); }} />)}</Row>
            </Field>
            <Field label="방문 목적">
              <Row wrap gap={6}>{PURPOSES.map((item) => <Chip key={item} label={item} on={experience.purposes.includes(item)}
                onPress={() => { if (!busy) toggle('purposes', item); }} />)}</Row>
            </Field>
            <Field label="혼잡도">
              <T size={13} color={colors.sub}>방문한 날 내가 느낀 정도를 골라 주세요.</T>
              <Segments options={CROWD} value={experience.crowd} disabled={busy} onChange={(value) => update('crowd', value)} />
            </Field>
            <Field label="청결에 대한 경험">
              <Segments options={CLEANLINESS} value={experience.cleanliness} disabled={busy} onChange={(value) => update('cleanliness', value)} />
            </Field>
            <Field label="시설 이용 경험">
              <TextInput accessibilityLabel="시설 이용 경험" multiline editable={!busy} value={experience.facilities ?? ''}
                onChangeText={(value) => update('facilities', value)} placeholder="예: 냉탕이 작아 두세 명이면 꽉 차요"
                placeholderTextColor={colors.sub} style={styles.input} />
            </Field>
            <Field label="다른 방문자를 위한 팁">
              <TextInput accessibilityLabel="다른 방문자를 위한 팁" multiline editable={!busy} value={experience.tips ?? ''}
                onChangeText={(value) => update('tips', value)} placeholder="예: 수건은 챙겨 가면 좋아요"
                placeholderTextColor={colors.sub} style={styles.input} />
            </Field>
            <Field label="재방문 의사">
              <Row wrap gap={6}>{REVISIT.map((item) => <Chip key={item} label={item} on={experience.revisit === item}
                onPress={() => { if (!busy) update('revisit', experience.revisit === item ? undefined : item); }} />)}</Row>
            </Field>
            <Field label="사진 1장">
              <T size={13} color={colors.sub}>외관이나 촬영이 허용된 공간의 사진만 올려 주세요. 탕·탈의실 안이나 다른 사람이 나온 사진은 올리지 마세요.</T>
              {photoUri ? <Image source={photoUri} accessibilityLabel="선택한 후기 사진" contentFit="cover" cachePolicy="none" style={styles.preview} /> : null}
              <Row wrap>
                <PillButton kind="outline" label={photoUri ? '사진 바꾸기' : '사진 고르기'} disabled={busy} onPress={() => void choosePhoto()} />
                {photoUri ? <PillButton kind="ghost" label="사진 제거" disabled={busy} onPress={() => {
                  setPhoto(undefined);
                  setRemoveOriginalPhoto(true);
                  uploaded.current = undefined;
                }} /> : null}
              </Row>
            </Field>
            <T size={13} color={colors.sub}>건강 효능이나 확인되지 않은 정보는 적지 말아 주세요. 협찬을 받았다면 본문에 밝혀 주세요.</T>
            {message ? <View accessibilityLiveRegion="polite"><T color={colors.warnInk}>{message}</T></View> : null}
            <PillButton label={stage === 'photo' ? '사진 올리는 중…' : stage === 'save' ? '저장 중…' : editing ? '수정 저장' : '후기 등록'}
              disabled={busy || !visitDate || !summary.trim()} onPress={() => void submit()} />
          </>
        )}
      </View>
    </Page>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Row gap={6}><T w="b" size={16}>{label}</T><T size={12} color={required ? colors.mintDeep : colors.sub}>{required ? '필수' : '선택'}</T></Row>
      {children}
    </View>
  );
}

function Segments({ options, value, disabled, onChange }: {
  options: string[]; value?: string; disabled: boolean; onChange: (value?: string) => void;
}) {
  return (
    <View style={styles.segments}>
      {options.map((option, index) => {
        const selected = value === option;
        return <Pressable key={option} accessibilityRole="radio" accessibilityState={{ selected, disabled }} disabled={disabled}
          onPress={() => onChange(selected ? undefined : option)}
          style={[styles.segment, index > 0 && { borderLeftWidth: 1 }, selected && { backgroundColor: colors.ink }]}>
          <T w="b" size={12} color={selected ? colors.white : colors.ink} style={{ textAlign: 'center' }}>{option}</T>
        </Pressable>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, gap: 24 },
  input: { minHeight: 48, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.line,
    backgroundColor: colors.white, color: colors.ink, fontFamily: fonts.r, fontSize: 15, textAlignVertical: 'top' },
  multiline: { minHeight: 115 },
  date: { minHeight: 48, paddingHorizontal: 14, flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.mintBg },
  segments: { flexDirection: 'row', borderWidth: 1, borderColor: colors.line, borderRadius: 14, overflow: 'hidden' },
  segment: { flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 4,
    backgroundColor: colors.white, borderColor: colors.line },
  preview: { width: '100%', aspectRatio: 4 / 3, borderRadius: 12 },
});
