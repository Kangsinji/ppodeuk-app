import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Basket } from '@/components/Basket';
import { Page, Row, T, Tile, TopBar, go } from '@/components/ui';
import { getMagazineArticle } from '@/features/magazine/articles';
import { bathDetailHref } from '@/services/bathDisplay';
import { colors } from '@/theme';

export default function Article() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const article = getMagazineArticle(id);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/magazine');
  }

  return (
    <Page>
      <TopBar title="목욕 매거진" onBack={goBack} />
      {article ? (
        <View style={styles.content}>
          <Tile color={article.cover} cell={22} radius={24} style={styles.cover}>
            <Basket width={190} />
          </Tile>
          <View style={styles.header}>
            <T w="b" size={12} color={colors.mintInk}>{article.category}</T>
            <T w="x" size={24}>{article.title}</T>
            <T size={14} color={colors.sub} style={styles.intro}>{article.intro}</T>
          </View>
          {article.sections.map(({ heading, text }) => (
            <View key={heading} style={styles.section}>
              <T w="b" size={16}>{heading}</T>
              <T color={colors.body} style={styles.body}>{text}</T>
            </View>
          ))}
          {article.places?.length ? (
            <View style={styles.section}>
              <T w="b" size={16}>글에 나온 목욕탕</T>
              {article.places.map((place) => (
                <Pressable key={place.id} accessibilityRole="button"
                  accessibilityLabel={place.name + ' 상세 보기'}
                  style={styles.place}
                  onPress={() => go(bathDetailHref('curated', place.id))}>
                  <Row gap={12}>
                    <Tile color="#BFE9DD" cell={10} radius={12} style={styles.placeTile} />
                    <T w="b" style={styles.placeName}>{place.name}</T>
                    <Feather name="chevron-right" size={18} color={colors.sub} />
                  </Row>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <T style={styles.content} color={colors.sub}>이 글을 찾을 수 없어요.</T>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingBottom: 24, gap: 20 },
  cover: { height: 168, alignItems: 'center', justifyContent: 'center' },
  header: { gap: 4 },
  intro: { marginTop: 4, lineHeight: 23 },
  section: { gap: 8 },
  body: { lineHeight: 24 },
  place: { backgroundColor: colors.white, padding: 12, borderRadius: 18 },
  placeTile: { width: 40, height: 40 },
  placeName: { flex: 1 },
});
