import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Card, Page, PillButton, Row, T, Tag, TopBar, go } from '@/components/ui';
import { useAccountUser } from '@/hooks/use-account-user';
import { useAsyncData } from '@/hooks/use-async-data';
import { getSignupProfile } from '@/lib/account';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { bathDetailHref } from '@/services/bathDisplay';
import { getMyExhibitionReviews, getMyServerReviews, type OwnReview } from '@/services/myReviews';
import { colors } from '@/theme';

const PAGE_SIZE = 10;

export default function MyReviews() {
  const user = useAccountUser();
  return (
    <Page>
      <TopBar title="내 후기" />
      <View style={{ padding: 24, gap: 24 }}>
        {user === undefined ? <T color={colors.sub}>계정을 확인하는 중이에요.</T> : user ? (
          <>
            {!user.is_anonymous ? <PillButton kind="outline" label="내 방문 인증"
              onPress={() => go({ pathname: '/member-places', params: { history: '1' } })} /> : null}
            {!exhibitionMode ? <ReviewList key={user.id} userId={user.id}
              nickname={user.is_anonymous ? '게스트' : getSignupProfile(user).nickname || '뽀득 친구'} /> : null}
            {user.is_anonymous ? <ReviewList key={user.id + ':exhibition'} userId={user.id} exhibition /> : null}
          </>
        ) : <PillButton label="로그인 · 회원가입" onPress={() => go('/login')} />}
      </View>
    </Page>
  );
}

function ReviewList({ userId, exhibition = false, nickname }: { userId: string; exhibition?: boolean; nickname?: string }) {
  const [page, setPage] = useState(0);
  const load = useCallback(async () => {
    if (exhibition) {
      const { reviews, count } = await getMyExhibitionReviews(userId, page * PAGE_SIZE, PAGE_SIZE);
      return { reviews, hasNext: count > (page + 1) * PAGE_SIZE };
    }
    const reviews = await getMyServerReviews(userId, page * PAGE_SIZE, PAGE_SIZE + 1);
    return { reviews: reviews.slice(0, PAGE_SIZE), hasNext: reviews.length > PAGE_SIZE };
  }, [exhibition, page, userId]);
  const { data, loading, error, retry } = useAsyncData(load);
  return (
    <View style={{ gap: 10 }}>
      <T w="b" size={16}>{exhibition ? '내 전시 체험 후기' : '내 방문 후기'}</T>
      {loading ? <T color={colors.sub}>후기를 불러오는 중이에요.</T> : error ? (
        <>
          <T color={colors.sub}>내 후기를 불러오지 못했어요.</T>
          <PillButton kind="outline" label="다시 시도" onPress={retry} />
        </>
      ) : data?.reviews.length ? data.reviews.map((review) => (
        <OwnReviewCard key={review.id} review={review} exhibition={exhibition} nickname={nickname} />
      ))
        : <T color={colors.sub}>아직 작성된 후기가 없어요.</T>}
      <Row wrap>
        {page > 0 ? <PillButton kind="outline" label="이전 후기" onPress={() => setPage(page - 1)} /> : null}
        {data?.hasNext ? <PillButton kind="outline" label="다음 후기" onPress={() => setPage(page + 1)} /> : null}
      </Row>
    </View>
  );
}

function OwnReviewCard({ review, exhibition, nickname }: { review: OwnReview; exhibition: boolean; nickname?: string }) {
  return (
    <Card style={{ gap: 6 }} onPress={() => go(bathDetailHref(review.source, review.place_id))}>
      <Row>
        <T w="b" style={{ flex: 1 }}>{review.place_name ?? '목욕탕'}</T>
        {exhibition ? <Tag label="전시 체험" /> : !review.published ? <Tag label="비공개" /> : null}
      </Row>
      <T>{review.body}</T>
      <T color={colors.sub} size={12}>{[nickname, new Date(review.created_at).toLocaleDateString('ko-KR')].filter(Boolean).join(' · ')}</T>
    </Card>
  );
}
