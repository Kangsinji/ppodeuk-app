import { useCallback, type ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Page, PillButton, Row, T, TopBar, go } from '@/components/ui';
import { BathReviews } from '@/components/reviews/BathReviews';
import { BathFavorite } from '@/components/BathFavorite';
import { favoritePlace, type FavoritePlace } from '@/lib/favoriteBaths';
import { getBathById, getBathHygiene, getCuratedBathById } from '@/services/bathService';
import { areaFromAddress, kakaoAppUrl, kakaoMapUrl, naverMapUrl, telUrl } from '@/services/bathLinks';
import { formatStation } from '@/services/bathDisplay';
import { businessSince, businessStatus, formatDay, hygieneEmoji, hygieneRating, type BusinessStatus } from '@/services/bathPublicInfo';
import { getCuratedLicenseBathId, getCuratedVisitPoint, isVisitPoint } from '@/services/visitProximity';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { useAsyncData } from '@/hooks/use-async-data';
import legacyIds from '@/data/legacy-bath-ids.json';
import publicBathDetails from '@/data/public-bath-visit-details.json';
import { colors, radius } from '@/theme';

import type { BathVisitInfoSource, PublicBathVisitInfo } from '@/types/bath';

const publicBathVisitInfo: Readonly<Partial<Record<string, PublicBathVisitInfo>>> = publicBathDetails;

function publishedValue(value?: string | null) {
  const text = value?.trim();
  return text && !['미확인', '확인 중'].includes(text) ? text : undefined;
}

/** 정보 줄 이름 앞에 붙는 작은 이모지. */
const ROW_EMOJI: Readonly<Record<string, string>> = {
  주소: '📍', '가까운 역': '🚇', 전화: '📞', '영업 상태': '♨️', 업력: '⏳', '위생 등급': '🧼',
  발한실: '🧖', 최저가: '🏷️', 요금: '💰', 영업시간: '🕐', 휴무: '📅',
};

/** 꾸밈용 이모지. 옆에 같은 뜻의 글자가 있어서 화면 읽기 기능에서는 건너뛰어요. */
function Emoji({ children }: { children: string }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: 18, alignItems: 'center' }}>
      <T size={12}>{children}</T>
    </View>
  );
}

function InfoRows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <View style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 4, borderRadius: 18, backgroundColor: colors.white }}>
      {rows.map(([k, v], i) => (
        <Row key={k} gap={12} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.soft, alignItems: 'flex-start' }}>
          <Row gap={6} style={{ alignItems: 'flex-start' }}>
            {ROW_EMOJI[k] ? <Emoji>{ROW_EMOJI[k]}</Emoji> : null}
            <T size={13} color={colors.sub} style={{ width: 64 }}>{k}</T>
          </Row>
          {typeof v === 'string' ? <T size={13} style={{ flex: 1 }}>{v}</T> : <View style={{ flex: 1 }}>{v}</View>}
        </Row>
      ))}
    </View>
  );
}

const STATUS_COLORS: Record<BusinessStatus, { background: string; ink: string }> = {
  영업중: { background: colors.mintBg, ink: colors.mintDeep },
  휴업: { background: colors.warnBg, ink: colors.warnInk },
  폐업: { background: colors.soft, ink: colors.sub },
};

/** "영업중" 앞에 붙는 작은 초록 동그라미. 글자로 상태를 알 수 있어서 화면 읽기 기능에서는 건너뛰어요. */
function OpenDot() {
  return <View accessible={false} importantForAccessibility="no"
    style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.mintInk }} />;
}

function openSource(url: string) {
  void Linking.openURL(url).catch(() => Alert.alert('출처를 열지 못했어요', '잠시 후 다시 시도해 주세요.'));
}

/** 외부 지도·전화 바로가기. 링크를 만들 수 없는 버튼은 비워 둬서 숨겨요. kakaoApp은 카카오맵 앱 주소예요. */
type ExternalLinks = { kakao?: string; kakaoApp?: string; naver?: string; tel?: string; phone?: string };

/**
 * appUrl이 있으면 그 앱을 먼저 열어요. 앱이 없으면 iOS·안드로이드 모두 열기가 실패하고, 그때 웹 주소(url)로 열어요.
 * 웹 페이지는 "앱으로 보기" 창을 띄울 수 있어서, 앱이 있는 사람은 앱으로 바로 가는 게 편해요.
 * canOpenURL을 쓰지 않아서 Info.plist·AndroidManifest 설정이 필요 없어요.
 */
async function openExternal(url: string, appUrl: string | undefined, failTitle: string) {
  if (appUrl && Platform.OS !== 'web') {
    try {
      await Linking.openURL(appUrl);
      return;
    } catch {
      // 앱이 설치돼 있지 않아요. 아래에서 웹으로 열어요.
    }
  }
  Linking.openURL(url).catch(() => Alert.alert(failTitle, '잠시 후 다시 시도해 주세요.'));
}

/** 다른 앱(지도·전화)을 여는 작은 버튼. 세 개가 한 줄에 들어가도록 글자는 짧게, 화면 읽기용 이름은 길게 써요. */
function LinkButton({ icon, label, a11yLabel, url, appUrl, failTitle }: {
  icon: keyof typeof Feather.glyphMap; label: string; a11yLabel: string; url: string; appUrl?: string; failTitle: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11yLabel} accessibilityHint="다른 앱이 열려요"
      onPress={() => { void openExternal(url, appUrl, failTitle); }}
      style={({ pressed }) => ({
        flex: 1, height: 48, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.ink, backgroundColor: colors.white,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8, opacity: pressed ? 0.8 : 1,
      })}>
      <Feather name={icon} size={16} color={colors.ink} />
      <T w="b" size={13} lines={1}>{label}</T>
    </Pressable>
  );
}

function SourceLine({ text, url }: { text: string; url?: string | null }) {
  if (!url?.startsWith('https://')) return <T size={12} color={colors.sub}>{text}</T>;
  return (
    <Pressable accessibilityRole="link" style={{ alignSelf: 'flex-start', paddingVertical: 8 }} onPress={() => openSource(url)}>
      <T size={12} color={colors.mintDeep} style={{ textDecorationLine: 'underline' }}>{text}</T>
    </Pressable>
  );
}

function VisitInfoSources({ checkedOn, sources }: { checkedOn?: string | null; sources: BathVisitInfoSource[] }) {
  return (
    <View style={{ marginTop: 10, gap: 4 }}>
      {checkedOn ? <T size={12} color={colors.sub}>방문 정보 확인일 {checkedOn}</T> : null}
      {sources.map(({ label, url }) => (
        <Pressable key={url} accessibilityRole="link" style={{ alignSelf: 'flex-start', paddingVertical: 8 }}
          onPress={() => openSource(url)}>
          <T size={12} color={colors.mintDeep} style={{ textDecorationLine: 'underline' }}>{label}</T>
        </Pressable>
      ))}
    </View>
  );
}

export default function BathDetail() {
  const { source, place, id } = useLocalSearchParams<{ source?: string; place?: string; id?: string }>();
  const publicId = id || (source === 'public' && /^\d+$/.test(place ?? '') ? legacyIds[Number(place)] : undefined);
  const curatedId = source === 'curated' ? place : undefined;
  const load = useCallback(async () => {
    const licenseId = curatedId ? getCuratedLicenseBathId(curatedId) : undefined;
    const [bath, curated, curatedHygiene] = await Promise.all([
      publicId ? getBathById(publicId) : null,
      curatedId ? getCuratedBathById(curatedId) : null,
      // 위생 등급은 덤이라서, 못 가져와도 상세 화면은 그대로 보여 줘요.
      licenseId ? getBathHygiene(licenseId).catch(() => null) : null,
    ]);
    return { bath, curated, curatedHygiene, loadedAt: Date.now() };
  }, [publicId, curatedId]);
  const { data, loading, error, retry } = useAsyncData(load);
  const bath = data?.bath;
  const curated = data?.curated;
  if (loading || error) {
    return (
      <Page>
        <TopBar title="목욕탕 상세" />
        <View style={{ padding: 24, gap: 12 }}>
          <T>{loading ? '목욕탕 정보를 불러오는 중이에요.' : '목욕탕 정보를 불러오지 못했어요.'}</T>
          {error ? <PillButton label="다시 시도" onPress={retry} /> : null}
        </View>
      </Page>
    );
  }
  if (!curated && !bath) {
    return (
      <Page>
        <TopBar title="목욕탕 상세" />
        <View style={{ padding: 24, gap: 16 }}>
          <T>이 목욕탕을 찾을 수 없어요.</T>
          <PillButton label="목욕탕 검색" onPress={() => go('/search')} />
        </View>
      </Page>
    );
  }
  // visit: 위치 인증 화면에 넘길 목욕탕. 좌표가 없거나 폐업해서 인증할 수 없으면 비워서 버튼을 숨겨요.
  const actions = (name: string, links: ExternalLinks, visit?: { id: string } | { curatedId: string }) => (
    <View style={{ marginTop: 16, gap: 8 }}>
      {links.kakao || links.naver || links.tel ? (
        <Row gap={8}>
          {links.kakao ? <LinkButton icon="map" label="카카오맵" a11yLabel="카카오맵에서 보기" url={links.kakao} appUrl={links.kakaoApp} failTitle="카카오맵을 열지 못했어요" /> : null}
          {links.naver ? <LinkButton icon="navigation" label="네이버 지도" a11yLabel="네이버 지도에서 보기" url={links.naver} failTitle="네이버 지도를 열지 못했어요" /> : null}
          {links.tel ? <LinkButton icon="phone" label="전화" a11yLabel={`전화 걸기 ${links.phone ?? ''}`.trim()} url={links.tel} failTitle="전화를 걸 수 없어요" /> : null}
        </Row>
      ) : null}
      <PillButton kind="outline" emoji="🧺" label="바구니 챙기기" onPress={() => go({ pathname: '/checklist', params: { bath: name } })} />
      {visit && !exhibitionMode ? (
        <PillButton kind="outline" icon="map-pin" label="위치로 방문 인증"
          onPress={() => go({ pathname: '/verify-location', params: visit })} />
      ) : null}
    </View>
  );
  const head = (badge: string, badgeDark: boolean, place: FavoritePlace, area = place.location, status?: BusinessStatus) => (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <Row gap={6}>
          <View style={{ height: 22, paddingHorizontal: 8, borderRadius: 999, justifyContent: 'center', backgroundColor: badgeDark ? colors.ink : colors.mintBg }}>
            <T w="b" size={11} color={badgeDark ? colors.white : colors.ink}>{badge}</T>
          </View>
          {status ? (
            <Row gap={5} style={{ height: 22, paddingHorizontal: 8, borderRadius: 999, alignItems: 'center', backgroundColor: STATUS_COLORS[status].background }}>
              {status === '영업중' ? <OpenDot /> : null}
              <T w="b" size={11} color={STATUS_COLORS[status].ink}>{status}</T>
            </Row>
          ) : null}
          <T size={12} color={colors.sub} style={{ flexShrink: 1 }}>{[place.category, area].filter(Boolean).join(' · ')}</T>
        </Row>
        <Row gap={12} style={{ marginTop: 6, alignItems: 'center' }}>
          <T w="x" size={22} style={{ flex: 1, minWidth: 0 }}>{place.name}</T>
          <BathFavorite place={place} />
        </Row>
        {place.mood ? <T size={13} color="#3A3A3A">{place.mood}</T> : null}
      </View>
    </Row>
  );

  if (bath) {
    const b = bath;
    const station = formatStation(b.station);
    const candidate = b.visit_info ?? publicBathVisitInfo[b.id];
    const street = b.road_address || b.address || '';
    const info = candidate && candidate.name === b.name && street.includes(candidate.address)
      ? candidate
      : undefined;
    const currentInfo = info?.expiresAt && data.loadedAt >= Date.parse(info.expiresAt) ? undefined : info;
    const storedPrice = publishedValue(b.price);
    const price = storedPrice?.includes('행정안전부 착한가격업소 · 2026.09 기준')
      ? currentInfo?.price ?? storedPrice
      : storedPrice ?? currentInfo?.price;
    const hours = currentInfo?.hours;
    const sauna = publishedValue(b.sauna_status);
    const holiday = publishedValue(b.regular_holiday) ?? info?.holiday;
    const status = businessStatus(b.status);
    const closed = status === '폐업';
    const notice = status === '휴업' || status === '폐업' ? status : undefined;
    const closedOn = formatDay(b.closed_on);
    const checkedOn = formatDay(b.status_checked_on);
    const since = businessSince(b.licensed_year);
    const hygiene = hygieneRating(b.hygiene_grade, b.hygiene_year);
    const gradeEmoji = hygieneEmoji(b.hygiene_grade);
    const address = b.address || b.road_address;
    const area = [b.province, b.district].filter(Boolean).join(' ');
    // 폐업한 곳은 찾아갈 수도, 전화할 수도 없어서 바로가기를 모두 숨겨요.
    const links: ExternalLinks = closed ? {} : {
      kakao: kakaoMapUrl(b.name, area, b.latitude, b.longitude),
      kakaoApp: kakaoAppUrl(b.name, area, b.latitude, b.longitude),
      naver: naverMapUrl(b.name, area),
      tel: telUrl(b.phone),
      phone: b.phone ?? undefined,
    };
    // 정보가 없는 항목은 "확인 중"이라고 쓰지 않고 줄 자체를 빼요.
    const rows: [string, ReactNode][] = [];
    if (address) rows.push(['주소', address]);
    if (station) rows.push(['가까운 역', station]);
    if (b.phone) rows.push(['전화', b.phone]);
    if (status === '영업중') rows.push(['영업 상태', <Row key="open" gap={6} style={{ alignItems: 'center' }}><OpenDot /><T size={13}>영업중</T></Row>]);
    else if (status) rows.push(['영업 상태', closed && closedOn ? `폐업 (${closedOn})` : status]);
    if (since) rows.push(['업력', `${since} (인허가 기준)`]);
    if (hygiene) {
      rows.push(['위생 등급', (
        <Row key="hygiene" gap={4} style={{ alignItems: 'flex-start' }}>
          {gradeEmoji ? <Emoji>{gradeEmoji}</Emoji> : null}
          <T size={13} style={{ flex: 1 }}>{hygiene}</T>
        </Row>
      )]);
    }
    if (sauna) rows.push(['발한실', sauna]);
    // 폐업한 곳은 요금·영업시간이 의미가 없어서 보여 주지 않아요.
    if (!closed) {
      if (price) rows.push(['요금', price]);
      if (hours) rows.push(['영업시간', hours]);
      if (holiday) rows.push(['휴무', holiday]);
    }
    const askBeforeVisit = !closed && (!hours || !price);
    return (
      <Page>
        <TopBar title="목욕탕 상세" />
        <View style={{ padding: 20 }}>
          {head('인허가 데이터', false, favoritePlace(b), [b.province, b.district].filter(Boolean).join(' '), status)}
          {notice ? (
            <View accessibilityRole="alert" style={{ marginTop: 14, padding: 14, borderRadius: 18, backgroundColor: STATUS_COLORS[notice].background }}>
              <T w="b" size={13} color={STATUS_COLORS[notice].ink}>{closed ? '폐업한 목욕탕이에요.' : '지금은 휴업 중이에요.'}</T>
              <T size={13} color={STATUS_COLORS[notice].ink} style={{ marginTop: 4 }}>
                {closed ? `${closedOn ? `${closedOn}에 폐업했어요. ` : ''}새 후기와 방문 인증은 받지 않아요.` : '방문 전에 시설에 운영 여부를 확인해 주세요.'}
              </T>
            </View>
          ) : null}
          {rows.length ? <InfoRows rows={rows} /> : null}
          <View style={{ marginTop: 12, gap: 2 }}>
            <T w="b" size={12} color={colors.sub}>출처</T>
            <SourceLine text={`영업 상태·업력: ${b.source || '행정안전부 목욕장업 인허가 공공데이터'}${checkedOn ? ` · ${checkedOn} 기준` : ''}`} />
            {hygiene ? (
              <SourceLine text={`위생 등급: ${b.hygiene_source || '지자체 공중위생서비스평가'} · ${b.hygiene_year}년 기준`} url={b.hygiene_source_url} />
            ) : null}
            {info && !closed ? <VisitInfoSources checkedOn={info.checkedOn} sources={info.sources} /> : null}
            {askBeforeVisit ? <T size={12} color={colors.sub} style={{ marginTop: 4 }}>방문 전에 전화로 영업시간과 요금을 확인해 주세요.</T> : null}
          </View>
          {actions(b.name, links, !closed && isVisitPoint(b) ? { id: b.id } : undefined)}
          <BathReviews key={b.id} bathId={b.id} canWrite={!closed} />
        </View>
      </Page>
    );
  }
  const c = curated!;
  const curatedArea = areaFromAddress(c.address);
  // 주소가 같은 인허가 목욕탕 좌표. 위치 인증과 카카오맵(좌표 주변 검색)에 같이 써요.
  const curatedPoint = getCuratedVisitPoint(c.id);
  // 위생 등급은 주소가 같은 인허가 목욕탕의 것을 보여 줘요.
  const ch = data.curatedHygiene;
  const curatedHygiene = hygieneRating(ch?.hygiene_grade, ch?.hygiene_year);
  const curatedGradeEmoji = hygieneEmoji(ch?.hygiene_grade);
  const rows: [string, ReactNode][] = [];
  if (c.min_price !== null) rows.push(['최저가', `${c.min_price.toLocaleString('ko-KR')}원 (대인 1인)`]);
  const price = publishedValue(c.price);
  const hours = publishedValue(c.hours);
  const offDays = publishedValue(c.off_days);
  if (price) rows.push(['요금', price]);
  if (hours) rows.push(['영업시간', hours]);
  if (offDays) rows.push(['휴무', offDays]);
  if (c.address) rows.push(['주소', c.address]);
  if (curatedHygiene) {
    rows.push(['위생 등급', (
      <Row key="hygiene" gap={4} style={{ alignItems: 'flex-start' }}>
        {curatedGradeEmoji ? <Emoji>{curatedGradeEmoji}</Emoji> : null}
        <T size={13} style={{ flex: 1 }}>{curatedHygiene}</T>
      </Row>
    )]);
  }
  return (
    <Page>
      <TopBar title="목욕탕 상세" />
      <View style={{ padding: 20 }}>
        {head('에디터 조사', true, favoritePlace(c))}
        <InfoRows rows={rows} />
        {c.facilities?.length ? (
          <>
            <T w="b" size={13} style={{ marginTop: 14 }}>있는 시설</T>
            <Row gap={6} wrap style={{ marginTop: 8 }}>
              {c.facilities.map((facility) => (
                <View key={facility} style={{ height: 30, paddingHorizontal: 11, borderRadius: 999, backgroundColor: colors.mintBg, justifyContent: 'center' }}>
                  <T size={12} color={colors.mintDeep}>{facility}</T>
                </View>
              ))}
            </Row>
          </>
        ) : null}
        {c.note ? <View style={{ marginTop: 14, padding: 14, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.white }}>
          <T w="b" size={13}>에디터 메모</T>
          <T size={13} color={colors.body} style={{ marginTop: 4, lineHeight: 21 }}>{c.note}</T>
        </View> : null}
        {c.visit_info_sources?.length ? (
          <VisitInfoSources checkedOn={c.survey_date} sources={c.visit_info_sources} />
        ) : null}
        {curatedHygiene ? (
          <SourceLine text={`위생 등급: ${ch?.hygiene_source || '지자체 공중위생서비스평가'} · ${ch?.hygiene_year}년 기준`} url={ch?.hygiene_source_url} />
        ) : null}
        {actions(c.name, {
          kakao: kakaoMapUrl(c.name, curatedArea, curatedPoint?.latitude, curatedPoint?.longitude),
          kakaoApp: kakaoAppUrl(c.name, curatedArea, curatedPoint?.latitude, curatedPoint?.longitude),
          naver: naverMapUrl(c.name, curatedArea),
        }, curatedPoint ? { curatedId: c.id } : undefined)}
        <T size={11} color={colors.sub} style={{ marginTop: 12 }}>조사일 {c.survey_date} · 신뢰도 {c.trust} · 방문 전 전화로 확인을 권해요</T>
        <BathReviews key={c.id} curatedId={c.id} />
      </View>
    </Page>
  );
}
