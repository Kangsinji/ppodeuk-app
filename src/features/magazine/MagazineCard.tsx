import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { T, go } from '@/components/ui';
import { isLocalMagazinePhoto, magazinePhotoSource } from '@/services/magazineService';
import { colors } from '@/theme';
import type { MagazineEntry, MagazinePost } from './community';
import { magazineCoverImage, magazineFixedCover, magazineMeta } from './extras';

export function openMagazinePost(id: string) {
  go({ pathname: '/article', params: { id } });
}

/** 에디터 픽은 전용 커버를 우선하고, 그 외에는 기존 글 커버·사용자 사진 순서를 적용해요. */
export function MagazineCover({ post, height, featured = false }: { post: MagazinePost; height: number; featured?: boolean }) {
  const fixed = magazineFixedCover(post, featured);
  const photo = fixed ? undefined : post.photo_paths[0];
  return photo ? (
    <Image source={magazinePhotoSource(photo)}
      cachePolicy={isLocalMagazinePhoto(photo) ? 'none' : undefined} contentFit="cover" style={{ height }} />
  ) : (
    <Image source={fixed ?? magazineCoverImage(post)} contentFit="cover"
      style={[styles.art, { height }]} accessibilityIgnoresInvertColors />
  );
}

export function MagazineCard({ post, onScrap, busy }: {
  post: MagazineEntry; onScrap?: () => void; busy?: boolean;
}) {
  // 좋아요가 0이면 숫자를 숨겨요.
  const likes = post.likes_enabled && post.likes > 0 ? ` · ♡ ${post.likes}` : '';
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" onPress={() => openMagazinePost(post.id)}>
        <MagazineCover post={post} height={118} />
        <View style={styles.copy}>
          <T size={11} color={colors.mintInk} w="b">#{post.topic}</T>
          <T size={15} w="x" lines={2}>{post.title}</T>
          <T size={11} color={colors.sub} lines={1}>{magazineMeta(post)}{likes}</T>
        </View>
      </Pressable>
      {onScrap ? (
        <Pressable accessibilityRole="button" accessibilityLabel={post.scrapped ? '스크랩 취소' : '스크랩하기'}
          accessibilityState={{ selected: post.scrapped, disabled: busy }} disabled={busy}
          onPress={onScrap} style={[styles.scrap, post.scrapped && styles.selected]}>
          <Feather name="bookmark" color={post.scrapped ? colors.white : colors.ink} size={17} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, borderRadius: 20, backgroundColor: colors.white, overflow: 'hidden' },
  art: { backgroundColor: colors.soft },
  copy: { gap: 4, padding: 12 },
  scrap: { position: 'absolute', right: 8, top: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.ink },
});
