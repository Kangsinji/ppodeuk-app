-- 매거진 꿀템 "♡ 관심템 저장" 목록 (마이 > 관심템).
-- 회원은 기존 member_baskets 행에 같이 저장해요. 게스트는 폰(AsyncStorage)에 저장해서 DB를 쓰지 않아요.
-- 값은 앱에 있는 꿀템 id('mitt', 'tray', 'bomb')예요.
-- 권한: 010에서 member_baskets 테이블 전체에 select/insert/update를 줬고,
--       RLS 정책 member_owns_basket(내 행만)이 그대로 적용돼서 추가 권한은 필요 없어요.

alter table public.member_baskets
  add column if not exists saved_items text[];

-- 여러 번 실행해도 오류가 나지 않게, 있던 규칙을 지우고 다시 만들어요.
alter table public.member_baskets
  drop constraint if exists member_baskets_saved_items_size;
alter table public.member_baskets
  add constraint member_baskets_saved_items_size
  check (saved_items is null or cardinality(saved_items) <= 100);
