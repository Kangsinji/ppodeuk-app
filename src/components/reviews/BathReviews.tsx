import { useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { Blob } from '@/components/Blob';
import { Card, PillButton, Row, T, Tag, go } from '@/components/ui';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { getBathReviews, getGuestExperienceReviews, removeOwnGuestReview, reviewPlace, setReviewHelpful, type BathReview, type ReviewSort } from '@/services/visitReviewService';
import { colors } from '@/theme';

const PAGE_SIZE = 10;
const SORTS: { key: ReviewSort; label: string }[] = [
  { key: 'latest', label: '최신순' },
  { key: 'helpful', label: '도움이 된 순' },
  { key: 'photos', label: '사진 후기' },
];

function ReviewCard({ review, onHelpful, busy, experienceOnly = false, onEdit, onDelete, confirming }: {
  review: BathReview; onHelpful?: () => void; busy?: boolean; experienceOnly?: boolean;
  onEdit?: () => void; onDelete?: (confirm: boolean) => void; confirming?: boolean;
}) {
  const experience = review.experience;
  const tags = [...new Set([...review.tags, ...(experience?.moods ?? []), ...(experience?.purposes ?? [])])];
  return (
    <Card style={{ gap: 10 }}>
      <Row>
        <Blob size={36} color="mint" />
        <View style={{ flex: 1 }}>
          <T w="b" size={14}>{review.nickname}</T>
          <T size={12} color={colors.sub}>{new Date(review.created_at).toLocaleDateString('ko-KR')}</T>
        </View>
        {review.verified ? <Tag label="방문 인증" /> : experienceOnly ? <Tag label={review.method === 'location' ? '위치 확인' : '전시 체험 인증'} /> : null}
      </Row>
      {review.visit_date ? <T size={12} color={colors.sub}>방문 {review.visit_date.replace(/-/g, '.')}</T> : null}
      <T w={experience ? 'b' : 'r'}>{review.body}</T>
      {experience?.details?.trim() ? <T>{experience.details}</T> : null}
      {tags.length ? <Row wrap gap={6}>{tags.map((tag) => <Tag key={tag} label={tag} />)}</Row> : null}
      {[
        ['혼잡도', experience?.crowd],
        ['청결에 대한 경험', experience?.cleanliness],
        ['시설 이용 경험', experience?.facilities],
        ['다른 방문자를 위한 팁', experience?.tips],
        ['재방문 의사', experience?.revisit],
      ].map(([label, value]) => value?.trim() ? (
        <View key={label} style={{ gap: 2 }}>
          <T size={12} w="b" color={colors.sub}>{label}</T>
          <T size={13}>{value}</T>
        </View>
      ) : null)}
      {review.photoUrl ? (
        <Image source={review.photoUrl} accessibilityLabel="방문 후기 사진" contentFit="cover" cachePolicy={experienceOnly ? 'none' : 'disk'}
          style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 12, backgroundColor: colors.soft }} />
      ) : review.photoUnavailable ? <T size={12} color={colors.sub}>사진을 불러오지 못했어요.</T> : null}
      {onEdit && onDelete ? confirming ? (
        <View style={{ gap: 8 }}>
          <T>이 후기를 삭제할까요?</T>
          <Row wrap>
            <PillButton kind="outline" label="취소" disabled={busy} onPress={() => onDelete(false)} />
            <PillButton label="후기 삭제 확인" disabled={busy} onPress={() => onDelete(true)} />
          </Row>
        </View>
      ) : (
        <Row wrap>
          <PillButton kind="outline" label="후기 수정" disabled={busy} onPress={onEdit} />
          <PillButton kind="ghost" label="후기 삭제" disabled={busy} onPress={() => onDelete(true)} />
        </Row>
      ) : null}
      {onHelpful ? (
        <Pressable accessibilityRole="button" accessibilityState={{ selected: review.helpful_selected, disabled: busy }}
          disabled={busy} onPress={onHelpful} style={{ alignSelf: 'flex-start', borderWidth: 1,
            borderColor: review.helpful_selected ? colors.mintDeep : colors.line,
            backgroundColor: review.helpful_selected ? colors.mintBg : colors.white,
            borderRadius: 20, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
          <T size={13} w={review.helpful_selected ? 'b' : 'm'}>도움이 돼요 {review.helpful_count}</T>
        </Pressable>
      ) : null}
    </Card>
  );
}

export function BathReviews({ bathId, curatedId }: { bathId: string; curatedId?: string } | { bathId?: string; curatedId: string }) {
  const [request, setRequest] = useState<{ page: number; sort: ReviewSort }>({ page: 0, sort: 'latest' });
  const [data, setData] = useState<Awaited<ReturnType<typeof getBathReviews>>>();
  const [count, setCount] = useState<number>();
  const [error, setError] = useState(false);
  const [voteError, setVoteError] = useState('');
  const [voting, setVoting] = useState(false);
  const voteInFlight = useRef(false);
  const [confirming, setConfirming] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const deleteInFlight = useRef(false);
  const [guestReviews, setGuestReviews] = useState<Awaited<ReturnType<typeof getGuestExperienceReviews>>>();

  useFocusEffect(useCallback(() => {
    let active = true;
    setGuestReviews(undefined);
    if (!exhibitionMode) {
      void getGuestExperienceReviews(bathId, curatedId, 0, 10, request.sort === 'photos').then(
        (result) => { if (active) setGuestReviews(result); },
        () => { if (active) setGuestReviews(undefined); },
      );
    }
    const { page, sort } = request;
    void getBathReviews(bathId, curatedId, sort, page * PAGE_SIZE, PAGE_SIZE).then(
      (result) => {
        if (!active) return;
        setCount(result.count);
        if (page > 0 && !result.reviews.length) setRequest({ sort, page: page - 1 });
        else { setData(result); setError(false); }
      },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [bathId, curatedId, request]));

  function query(page: number, sort = request.sort) {
    setData(undefined);
    setError(false);
    setVoteError('');
    setRequest({ page, sort });
  }

  async function markHelpful(review: BathReview) {
    if (voteInFlight.current) return;
    voteInFlight.current = true;
    setVoting(true);
    setVoteError('');
    try {
      const vote = await setReviewHelpful(review.id, !review.helpful_selected);
      setData((current) => current && ({
        ...current, reviews: current.reviews.map((row) => row.id === review.id ? { ...row, ...vote } : row),
      }));
      setRequest((current) => ({ ...current }));
    } catch (cause) {
      setVoteError(cause instanceof Error ? cause.message : '도움이 돼요를 저장하지 못했어요.');
    } finally {
      voteInFlight.current = false;
      setVoting(false);
    }
  }

  function ownReviewActions(id: string) {
    return {
      busy: deleting,
      confirming: confirming === id,
      onEdit: () => {
        setConfirming(undefined);
        go({ pathname: '/review-write', params: { purpose: 'review', visitId: id, edit: '1',
          ...(bathId ? { bathId } : {}), ...(curatedId ? { curatedId } : {}) } });
      },
      onDelete: async (confirm: boolean) => {
        if (deleteInFlight.current) return;
        setDeleteError('');
        if (!confirm || confirming !== id) {
          setConfirming(confirm ? id : undefined);
          return;
        }
        const place = reviewPlace(bathId, curatedId);
        if (!place) return;
        deleteInFlight.current = true;
        setDeleting(true);
        try {
          await removeOwnGuestReview(place, id);
          setConfirming(undefined);
          setRequest((current) => ({ ...current }));
        } catch {
          setDeleteError('후기를 삭제하지 못했어요. 다시 시도해 주세요.');
        } finally {
          deleteInFlight.current = false;
          setDeleting(false);
        }
      },
    };
  }

  return (
    <View style={{ marginTop: 22, gap: 12 }}>
      <Row wrap style={{ justifyContent: 'space-between' }}>
        <T w="b" size={17}>{exhibitionMode ? '전시 체험 후기' : '방문 후기'}{count === undefined ? '' : ` ${count}`}</T>
        <PillButton label="후기 작성하기" style={{ height: 44, paddingHorizontal: 14 }} onPress={() => {
          if (request.page > 0 || request.sort !== 'latest') query(0, 'latest');
          go({ pathname: '/verify', params: { purpose: 'review', ...(bathId ? { bathId } : {}), ...(curatedId ? { curatedId } : {}) } });
        }} />
      </Row>
      <Row gap={6}>
        {SORTS.map(({ key, label }) => {
          const selected = request.sort === key;
          return (
            <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected }}
              onPress={() => { if (!selected) query(0, key); }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 22, minHeight: 44,
                paddingHorizontal: 4, backgroundColor: selected ? colors.ink : colors.white }}>
              <T w="b" size={12} color={selected ? colors.white : colors.ink} style={{ textAlign: 'center' }}>{label}</T>
            </Pressable>
          );
        })}
      </Row>
      {voteError ? <View accessibilityLiveRegion="polite"><T color={colors.warnInk}>{voteError}</T></View> : null}
      {error ? null : !data ? <T color={colors.sub}>후기를 불러오는 중이에요.</T> : !data.reviews.length ? (
        <View style={{ padding: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line,
          borderRadius: 18, alignItems: 'center' }}>
          <T color={colors.sub} style={{ textAlign: 'center' }}>{data.count > 0 && request.sort === 'photos'
            ? '아직 사진 후기가 없어요.\n사진과 함께 목욕 경험을 남겨주세요.'
            : '아직 작성된 후기가 없어요'}</T>
        </View>
      ) : (
        <>
          {data.reviews.map((review) => (
            <ReviewCard key={review.id} review={review} busy={voting} experienceOnly={exhibitionMode}
              {...(exhibitionMode ? ownReviewActions(review.id) : {})}
              onHelpful={exhibitionMode ? undefined : () => void markHelpful(review)} />
          ))}
          <Row wrap>
            {request.page > 0 ? <PillButton kind="outline" label="이전 후기" onPress={() => query(request.page - 1)} /> : null}
            {data.filtered_count > (request.page + 1) * PAGE_SIZE
              ? <PillButton kind="outline" label="다음 후기" onPress={() => query(request.page + 1)} /> : null}
          </Row>
        </>
      )}
      {deleteError ? <View accessibilityLiveRegion="polite"><T color={colors.warnInk}>{deleteError}</T></View> : null}
      {guestReviews?.reviews.length ? (
        <>
          <T w="b" size={15}>{guestReviews.reviews.some((review) => review.method === 'location') ? '내 기기 후기' : '내 전시 체험 후기'} {guestReviews.count}</T>
          {guestReviews.reviews.map((review) => <ReviewCard key={review.id} experienceOnly {...ownReviewActions(review.id)}
            review={{ ...review, nickname: '체험 게스트', tags: [], verified: false, helpful_count: 0, helpful_selected: false }} />)}
        </>
      ) : null}
    </View>
  );
}
