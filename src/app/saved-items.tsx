import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Page, Row, T, TopBar } from '@/components/ui';
import { openMagazinePost } from '@/features/magazine/MagazineCard';
import { useSavedItems } from '@/features/magazine/MagazineParts';
import { magazineImages, magazineProducts, type ProductId } from '@/features/magazine/extras';
import { useAccountUser } from '@/hooks/use-account-user';
import { colors } from '@/theme';

/** 마이 > 관심템. 매거진 꿀템에서 "♡ 관심템 저장"한 물건을 모아 봐요. 구매 기능은 없어요. */
export default function SavedItems() {
  const user = useAccountUser();
  return <SavedItemList key={user ? user.id + ':' + user.is_anonymous : String(user)} />;
}

function isProductId(id: string): id is ProductId {
  return id in magazineProducts;
}

function SavedItemList() {
  const router = useRouter();
  const saved = useSavedItems(false);
  // 앱에서 더 이상 소개하지 않는 꿀템 id는 건너뛰어요.
  const ids = saved.saved.filter(isProductId);

  return (
    <Page>
      <TopBar title="관심템" onBack={() => {
        if (router.canGoBack()) router.back(); else router.replace('/profile');
      }} />
      <View style={styles.content}>
        {!saved.loaded ? <T color={colors.sub}>관심템을 불러오는 중이에요.</T> : null}
        {saved.loaded && !ids.length ? (
          <View style={styles.empty}>
            <T w="b" size={15}>아직 저장한 관심템이 없어요</T>
            <T size={12} color={colors.sub}>매거진 글 속 꿀템에서 {'“♡ 관심템 저장”'}을 눌러 보세요</T>
          </View>
        ) : null}
        {ids.map((id) => {
          const product = magazineProducts[id];
          const busy = saved.pending === id;
          return (
            <View key={id} style={styles.card}>
              <Image source={magazineImages[product.image]} contentFit="cover" style={styles.image} />
              <View style={styles.copy}>
                <T w="x" size={15} lines={1}>{product.name}</T>
                <T size={12} color={colors.sub} lines={2}>{product.desc}</T>
                <Row gap={6} wrap style={styles.actions}>
                  {product.postId ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`${product.name} 소개 글 보기`}
                      onPress={() => openMagazinePost(product.postId!)} style={[styles.button, styles.read]}>
                      <T w="b" size={12} color={colors.mintDeep}>글 보기</T>
                    </Pressable>
                  ) : null}
                  <Pressable accessibilityRole="button" accessibilityLabel={`${product.name} 관심템 저장 취소`}
                    accessibilityState={{ disabled: busy }} disabled={busy}
                    onPress={() => void saved.toggle(id)} style={[styles.button, styles.cancel]}>
                    <T w="b" size={12} color={colors.sub}>{busy ? '빼는 중…' : '저장 취소'}</T>
                  </Pressable>
                </Row>
              </View>
            </View>
          );
        })}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 22, gap: 10 },
  empty: { alignItems: 'center', gap: 4, paddingVertical: 28, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.white },
  card: { flexDirection: 'row', gap: 14, padding: 12, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  image: { width: 88, height: 88, borderRadius: 14, backgroundColor: colors.soft, alignSelf: 'center' },
  copy: { flex: 1, gap: 3 },
  actions: { marginTop: 6 },
  button: { height: 30, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center' },
  read: { backgroundColor: colors.mintBg },
  cancel: { backgroundColor: colors.chip },
});
