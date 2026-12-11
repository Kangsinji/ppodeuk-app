import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Basket } from '@/components/Basket';
import { BottomNav, NAV_SPACE } from '@/components/BottomNav';
import { Screen, SoftChip, T, Tile, go } from '@/components/ui';
import { getMagazineArticles, magazineCategories, type MagazineCategory } from '@/features/magazine/articles';
import { colors } from '@/theme';

function openArticle(id: string) {
  go({ pathname: '/article', params: { id } });
}

export default function Magazine() {
  const [category, setCategory] = useState<MagazineCategory>('전체');
  const articles = getMagazineArticles(category);
  const featured = category === '전체' ? articles[0] : undefined;
  const list = featured ? articles.slice(1) : articles;

  return (
    <View style={styles.screen}>
      <Screen bottomPad={NAV_SPACE}>
        <T w="x" size={24} style={styles.title}>목욕 매거진</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {magazineCategories.map((item) => (
            <SoftChip key={item} label={item} on={category === item} onPress={() => setCategory(item)} />
          ))}
        </ScrollView>

        {featured ? (
          <Pressable accessibilityRole="button" onPress={() => openArticle(featured.id)} style={styles.feature}>
            <Tile color={featured.cover} cell={22} style={styles.cover}>
              <Basket width={190} />
            </Tile>
            <View style={styles.featureText}>
              <T w="b" size={12} color={colors.mintInk}>{featured.category}</T>
              <T w="x" size={19}>{featured.title}</T>
              <T size={13} color={colors.sub} lines={2}>{featured.intro}</T>
            </View>
          </Pressable>
        ) : null}

        <View style={styles.list}>
          {list.map((article) => (
            <Pressable key={article.id} accessibilityRole="button" onPress={() => openArticle(article.id)} style={styles.item}>
              <Tile color={article.cover} cell={14} radius={14} style={styles.thumbnail} />
              <View style={styles.itemText}>
                <T w="b" size={11} color={colors.mintInk}>{article.category}</T>
                <T w="b" size={15}>{article.title}</T>
                <T size={12} color={colors.sub} lines={2}>{article.intro}</T>
              </View>
            </Pressable>
          ))}
          {list.length === 0 && !featured ? (
            <T color={colors.sub} style={styles.empty}>이 카테고리에는 아직 발행한 글이 없어요.</T>
          ) : null}
        </View>
      </Screen>
      <BottomNav active="magazine" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  title: { paddingHorizontal: 24, paddingTop: 12 },
  categories: { gap: 6, paddingHorizontal: 24, paddingTop: 14 },
  feature: { marginHorizontal: 24, marginTop: 16, borderRadius: 28, backgroundColor: colors.white, overflow: 'hidden' },
  cover: { height: 168, justifyContent: 'center', alignItems: 'center' },
  featureText: { padding: 16, gap: 4 },
  list: { paddingHorizontal: 24, marginTop: 12, gap: 8 },
  item: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 10, borderRadius: 18, backgroundColor: colors.white },
  itemText: { flex: 1, gap: 2 },
  thumbnail: { width: 64, height: 64 },
  empty: { marginTop: 10 },
});
