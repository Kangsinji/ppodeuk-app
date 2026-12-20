import { useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect } from 'expo-router';
import { Blob } from '@/components/Blob';
import { Card, PillButton, Row, T, Tag, go } from '@/components/ui';
import { useAccountUser } from '@/hooks/use-account-user';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { getBathReviews, removeOwnGuestReview, reviewHelpfulPreview, reviewPlace, setReviewHelpful, type BathReview, type ReviewSort } from '@/services/visitReviewService';
import { colors } from '@/theme';

const PAGE_SIZE = 10;
const SORTS: { key: ReviewSort; label: string }[] = [
  { key: 'latest', label: '최신순' },
  { key: 'helpful', label: '도움이 된 순' },
  { key: 'photos', label: '사진 후기' },
];

function ReviewCard({ review, onHelpful, voting, busy, onEdit, onDelete, confirming }: {
  review: BathReview; onHelpful?: () => void; voting?: boolean; busy?: boolean;
  onEdit?: () => void; onDelete?: (confirm: boolean) => void; confirming?: boolean;
}) {
  const experience = review.experience;
  const tags = [...new Set([...review.tags, ...(experience?.moods ?? []), ...(experience?.purposes ?? [])])];
  return (
    <Card style={{ gap: 10 }}>
      <Row>
        <Blob size={36} color="mint" />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T w="b" size={14}>{review.nickname}</T>
          <T size={12} color={colors.sub}>{new Date(review.created_at).toLocaleDateString('ko-KR')}</T>
        </View>
        <Pressable accessibilityRole="button"
          accessibilityLabel={`도움이 됐어요 ${review.helpful_count}개${review.is_own ? ', 내 후기' : ''}`}
          accessibilityState={{ selected: review.helpful_selected, disabled: !onHelpful || voting }}
          disabled={!onHelpful || voting} onPress={onHelpful} style={{
            borderRadius: 999, minHeight: 44, minWidth: 64, flexShrink: 0, paddingHorizontal: 10,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
            backgroundColor: review.helpful_selected ? '#D0ECE2' : '#F3F3F1',
          }}>
          <Svg width={19} height={19} viewBox="0 0 24 24" accessible={false}>
            <Path d="M3.2 10.4h4l4.9-8c1.6-.1 2.7 1.1 2.5 2.8l-.5 3.2h4.4c1.9 0 2.8 1.3 2.4 2.9l-2.1 8.8c-.2 1-1 1.6-2 1.6H3.2z"
              fill={review.helpful_selected ? colors.ink : 'none'} stroke={colors.ink}
              strokeWidth={1.65} strokeLinejoin="round" />
            {!review.helpful_selected ? <Path d="M7.2 10.4v11.3" stroke={colors.ink} strokeWidth={1.65} /> : null}
          </Svg>
          <T size={14} w="r" style={{ minWidth: 22, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
            {review.helpful_count.toLocaleString('ko-KR')}
          </T>
        </Pressable>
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
        <Image source={review.photoUrl} accessibilityLabel="방문 후기 사진" contentFit="cover" cachePolicy={review.isLocal ? 'none' : 'disk'}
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
    </Card>
  );
}

type BathReviewsProps = ({ bathId: string; curatedId?: string } | { bathId?: string; curatedId: string }) & {
  /** 폐업한 곳처럼 새 후기를 받지 않을 때 false로 넘겨요. 기존 후기는 그대로 보여요. */
  canWrite?: boolean;
};

export function BathReviews({ bathId, curatedId, canWrite = true }: BathReviewsProps) {
  const user = useAccountUser();
  const userId = user?.id;
  const accountReady = user !== undefined;
  return <ReviewFeedView key={`${accountReady}:${userId ?? ''}:${user?.is_anonymous}`}
    bathId={bathId} curatedId={curatedId} userId={userId} accountReady={accountReady} canWrite={canWrite}
    canVoteOnOwnExperience={exhibitionMode && user?.is_anonymous === true} />;
}

function applyVote(reviews: BathReview[], id: string, vote: ReturnType<typeof reviewHelpfulPreview>, sort: ReviewSort) {
  const updated = reviews.map((row) => row.id === id ? { ...row, ...vote } : row);
  return sort === 'helpful' ? updated.filter((row) => row.helpful_count > 0)
    .sort((a, b) => b.helpful_count - a.helpful_count
      || Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id))
    : updated;
}

function ReviewFeedView({ bathId, curatedId, userId, accountReady, canWrite, canVoteOnOwnExperience }: {
  bathId?: string; curatedId?: string; userId?: string; accountReady: boolean; canWrite: boolean; canVoteOnOwnExperience: boolean;
}) {
  const [request, setRequest] = useState<{ page: number; sort: ReviewSort }>({ page: 0, sort: 'latest' });
  const [data, setData] = useState<Awaited<ReturnType<typeof getBathReviews>>>();
  const [count, setCount] = useState<number>();
  const [error, setError] = useState(false);
  const [voteError, setVoteError] = useState('');
  const [pendingVote, setPendingVote] = useState<{ id: string; value: ReturnType<typeof reviewHelpfulPreview> }>();
  const voteInFlight = useRef(false);
  const [confirming, setConfirming] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const deleteInFlight = useRef(false);

  useFocusEffect(useCallback(() => {
    if (!accountReady) return;
    let active = true;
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
  }, [accountReady, bathId, curatedId, request]));

  function query(page: number, sort = request.sort) {
    setData(undefined);
    setError(false);
    setVoteError('');
    setRequest({ page, sort });
  }

  async function markHelpful(review: BathReview) {
    const place = reviewPlace(bathId, curatedId);
    if (!userId || !place || voteInFlight.current) return;
    const selected = !review.helpful_selected;
    voteInFlight.current = true;
    setPendingVote({ id: review.id, value: reviewHelpfulPreview(review, selected) });
    setVoteError('');
    try {
      const vote = await setReviewHelpful(place, review, selected, userId);
      setData((current) => current && {
        ...current,
        filtered_count: request.sort === 'helpful' && vote.helpful_count === 0
          && current.reviews.some((row) => row.id === review.id && row.helpful_count > 0)
          ? Math.max(0, current.filtered_count - 1) : current.filtered_count,
        reviews: applyVote(current.reviews, review.id, vote, request.sort),
      });
      setRequest((current) => ({ ...current }));
    } catch (cause) {
      setVoteError(cause instanceof Error ? cause.message : '도움이 돼요를 저장하지 못했어요.');
    } finally {
      voteInFlight.current = false;
      setPendingVote(undefined);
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

  const reviews = data && pendingVote ? applyVote(data.reviews, pendingVote.id, pendingVote.value, request.sort) : data?.reviews;
  const moreHelpfulReviews = request.sort === 'helpful'
    && (data?.filtered_count ?? 0) > Number(pendingVote?.value.helpful_count === 0);
  return (
    <View style={{ marginTop: 22, gap: 12 }}>
      <Row wrap style={{ justifyContent: 'space-between' }}>
        <T w="b" size={17}>방문 후기{count === undefined || data?.publicUnavailable ? '' : ` ${count}`}</T>
        {canWrite ? <PillButton label="후기 작성하기" style={{ height: 44, paddingHorizontal: 14 }} onPress={() => {
          if (request.page > 0 || request.sort !== 'latest') query(0, 'latest');
          go({ pathname: '/verify', params: { purpose: 'review', ...(bathId ? { bathId } : {}), ...(curatedId ? { curatedId } : {}) } });
        }} /> : null}
      </Row>
      <Row gap={6}>
        {SORTS.map(({ key, label }) => {
          const selected = request.sort === key;
          return (
            <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected }}
              disabled={!!pendingVote} onPress={() => { if (!selected) query(0, key); }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 22, minHeight: 44,
                paddingHorizontal: 4, backgroundColor: selected ? colors.ink : colors.white }}>
              <T w="b" size={12} color={selected ? colors.white : colors.ink} style={{ textAlign: 'center' }}>{label}</T>
            </Pressable>
          );
        })}
      </Row>
      {voteError ? <View accessibilityLiveRegion="polite"><T color={colors.warnInk}>{voteError}</T></View> : null}
      {error || data?.publicUnavailable ? <View style={{ gap: 8 }}>
        <T color={colors.warnInk}>{data?.publicUnavailable ? '공개 후기를 불러오지 못했어요.' : '후기를 불러오지 못했어요.'}</T>
        <PillButton kind="outline" label="다시 시도" onPress={() => query(request.page)} />
      </View> : null}
      {error ? null : !data || (!reviews?.length && moreHelpfulReviews) ? <T color={colors.sub}>후기를 불러오는 중이에요.</T> : !reviews?.length ? !data.publicUnavailable && (
        <View style={{ padding: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line,
          borderRadius: 18, alignItems: 'center' }}>
          <T color={colors.sub} style={{ textAlign: 'center' }}>{request.sort === 'photos'
            ? '아직 사진 후기가 없어요.\n사진과 함께 목욕 경험을 남겨주세요.'
            : request.sort === 'helpful' ? '아직 도움이 된 후기가 없어요' : '아직 작성된 후기가 없어요'}</T>
        </View>
      ) : (
        <>
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} voting={!!pendingVote}
              {...(review.isLocal ? ownReviewActions(review.id) : {})}
              onHelpful={data.canVote && (review.isLocal ? canVoteOnOwnExperience : review.is_own === false)
                ? () => void markHelpful(review) : undefined} />
          ))}
          <Row wrap>
            {request.page > 0 ? <PillButton kind="outline" label="이전 후기" disabled={!!pendingVote} onPress={() => query(request.page - 1)} /> : null}
            {data.filtered_count > (request.page + 1) * PAGE_SIZE
              ? <PillButton kind="outline" label="다음 후기" disabled={!!pendingVote} onPress={() => query(request.page + 1)} /> : null}
          </Row>
        </>
      )}
      {deleteError ? <View accessibilityLiveRegion="polite"><T color={colors.warnInk}>{deleteError}</T></View> : null}
    </View>
  );
}
