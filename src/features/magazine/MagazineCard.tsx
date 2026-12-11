import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Blob } from '@/components/Blob';
import { T, Tile, go } from '@/components/ui';
import { isLocalMagazinePhoto, magazinePhotoUrl } from '@/services/magazineService';
import { colors } from '@/theme';
import type { MagazineEntry, MagazinePost } from './community';

export function openMagazinePost(id: string) {
  go({ pathname: '/article', params: { id } });
}

export function MagazineCover({ post, height }: { post: MagazinePost; height: number }) {
  const color = post.topic === '탐방기' ? '#CCE2F8' : post.topic === '추천템' ? '#C3EBD9' : '#FCE1D6';
  return post.photo_paths[0] ? (
    <Image source={magazinePhotoUrl(post.photo_paths[0])}
      cachePolicy={isLocalMagazinePhoto(post.photo_paths[0]) ? 'none' : undefined} contentFit="cover" style={{ height }} />
  ) : (
    <Tile color={color} cell={20} style={[styles.art, { height }]}>
      <Blob size={height < 130 ? 60 : 106} color={post.topic === '추천템' ? 'mint' : 'blue'} towel />
    </Tile>
  );
}

export function MagazineCard({ post, onScrap, busy }: {
  post: MagazineEntry; onScrap?: () => void; busy?: boolean;
}) {
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" onPress={() => openMagazinePost(post.id)}>
        <MagazineCover post={post} height={116} />
        <View style={styles.copy}>
          <T size={11} color={colors.mintInk} w="b">#{post.topic}</T>
          <T size={15} w="x" lines={2}>{post.title}</T>
          <T size={11} color={colors.sub} lines={1}>{post.author_name}{post.likes_enabled ? ` · ♡ ${post.likes}` : ''}</T>
        </View>
      </Pressable>
      {onScrap ? (
        <Pressable accessibilityRole="button" accessibilityLabel={post.scrapped ? '스크랩 취소' : '스크랩하기'}
          accessibilityState={{ selected: post.scrapped, disabled: busy }} disabled={busy}
          onPress={onScrap} style={[styles.scrap, post.scrapped && styles.selected]}>
          <Feather name="bookmark" color={post.scrapped ? colors.white : colors.ink} size={17} />
        </Pressable>
      ) : null}
      {post.editorial ? <View pointerEvents="none" style={styles.editor}><T size={10} w="b" color={colors.white}>EDITOR</T></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, borderRadius: 20, backgroundColor: colors.white, overflow: 'hidden' },
  art: { alignItems: 'center', justifyContent: 'center' },
  copy: { gap: 4, padding: 11 },
  scrap: { position: 'absolute', right: 8, top: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.ink },
  editor: { position: 'absolute', left: 8, top: 8, backgroundColor: colors.ink, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 3 },
});
