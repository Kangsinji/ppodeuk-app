import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Ellipse } from 'react-native-svg';

import BathCharacter from '../../components/graphics/BathCharacter';
import TilePattern from '../../components/graphics/TilePattern';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import FloatingTabBar, { type TabKey } from '../../components/ui/FloatingTabBar';
import { useAccountUser } from '../../hooks/use-account-user';
import { getSavedPreferences } from '../../services/preferenceService';
import { colors, radius } from '../../theme/tokens';
import { exploreExamples, recommendations } from './homeExamples';

const categories = ['전체', '대중목욕탕', '사우나', '온천·스파'] as const;
const tabLabels: Record<Exclude<TabKey, 'home'>, string> = {
  archive: '아카이브',
  record: '기록하기',
  community: '매거진',
  profile: '마이',
};

export default function HomeScreen() {
  const [category, setCategory] = useState<(typeof categories)[number]>('전체');
  const [pendingFeature, showInDevelopment] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { width } = useWindowDimensions();
  const user = useAccountUser();
  const selectedPreferences = getSavedPreferences(user) ?? [];
  const cardWidth = Math.max(1, Math.min(236, width - 48));
  const visibleBaths = exploreExamples.filter((bath) => category === '전체' || bath.category === category);

  function handleTabPress(tab: TabKey) {
    if (tab === 'home') {
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    showInDevelopment(tabLabels[tab]);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Svg width={26} height={16} viewBox="0 0 26 16">
            <Ellipse cx={13} cy={8} rx={11} ry={5.5} fill="none" stroke={colors.text} strokeWidth={2.6} />
          </Svg>
          <Text style={styles.logo}>뽀득</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" style={styles.search} onPress={() => showInDevelopment('전국 목욕탕 검색')}>
            <Feather name="search" size={18} color={colors.text} />
            <Text style={styles.searchLabel}>전국 목욕탕 검색</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="알림" style={styles.notification} onPress={() => showInDevelopment('알림')}>
            <Feather name="bell" size={20} color={colors.text} />
          </Pressable>
        </View>
      </View>
      <View style={styles.content}>
        <ScrollView ref={scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.intro}>
            <Text accessibilityRole="header" style={styles.title}>{'오늘은 어떤 목욕\n하러 가볼까요?'}</Text>
            <View style={styles.preferences}>
              {selectedPreferences.length === 0 && (
                <Text style={styles.secondary}>{user === undefined ? '취향을 불러오는 중이에요' : '선택한 취향이 없어요'}</Text>
              )}
              {selectedPreferences.map((preference) => (
                <View key={preference} style={styles.preference}><Text style={styles.preferenceLabel}>{preference}</Text></View>
              ))}
              <Pressable
                accessibilityRole="button"
                onPress={() => router.replace({ pathname: '/', params: { edit: '1' } })}
                style={styles.edit}
              >
                <Text style={styles.editLabel}>취향 수정</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.recommendationHeading}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>내 취향에 딱 맞는 곳</Text>
            <Text style={styles.secondary}>성동·중구 근처 · 예시</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel} snapToInterval={cardWidth + 12} decelerationRate="fast">
            {recommendations.map((bath) => (
              <Pressable key={bath.name} accessibilityRole="button" style={[styles.card, { width: cardWidth }]} onPress={() => showInDevelopment('목욕탕 상세')}>
                <TilePattern color={bath.tile} style={styles.cardArt}>
                  <View style={styles.match}><Text style={styles.whiteLabel}>취향 {bath.match}% 일치</Text></View>
                  <View style={styles.cardCharacter}><BathCharacter color={bath.character} size={100} /></View>
                </TilePattern>
                <View style={styles.cardBody}>
                  <Text style={styles.cardName}>{bath.name}</Text>
                  <Text style={styles.secondary}>{bath.description}</Text>
                  <Text style={styles.tags}>{bath.tags}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>

          <Pressable accessibilityRole="button" style={styles.halfBath} onPress={() => showInDevelopment('반신욕 기록')}>
            <BathCharacter color="peach" size={60} happy />
            <View style={styles.flex}>
              <Text style={styles.bannerTitle}>오늘 밤 반신욕 했나요?</Text>
              <Text style={styles.bannerDescription}>기분만 눌러도 기록 끝</Text>
            </View>
            <View style={styles.recordBadge}><Text style={styles.whiteLabel}>기록</Text></View>
          </Pressable>

          <View style={styles.explore}>
            <View style={styles.sectionHeading}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>둘러보기</Text>
              <Text style={styles.secondary}>예시</Text>
            </View>
            <View style={styles.filters}>
              {categories.map((item) => (
                <Chip key={item} label={item} variant="filled" selected={item === category} onPress={() => setCategory(item)} />
              ))}
            </View>
            <View style={styles.results}>
              {visibleBaths.map((bath) => (
                <Pressable key={bath.name} accessibilityRole="button" style={styles.result} onPress={() => showInDevelopment('목욕탕 상세')}>
                  <TilePattern color={bath.tile} tileSize={14} style={styles.thumbnail} />
                  <View style={styles.flex}>
                    <Text style={styles.resultTitle}>{bath.name}</Text>
                    <Text style={styles.secondary}>{bath.area} · {bath.category} · 후기 {bath.reviews}</Text>
                  </View>
                  <Text style={styles.rating}>★ {bath.rating}</Text>
                </Pressable>
              ))}
              {visibleBaths.length === 0 && <Text style={styles.empty}>이 업종의 예시 시설이 없어요.</Text>}
            </View>
          </View>
        </ScrollView>
        <FloatingTabBar activeTab="home" onTabPress={handleTabPress} />
      </View>
      <Modal transparent animationType="fade" visible={pendingFeature !== null} onRequestClose={() => showInDevelopment(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.sectionTitle}>{pendingFeature}</Text>
            <Text style={styles.secondary}>이 화면은 개발 중이에요.</Text>
            <Button title="닫기" onPress={() => showInDevelopment(null)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1 },
  flex: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { color: colors.text, fontSize: 20, fontWeight: '900', letterSpacing: -0.5 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  search: { minHeight: 44, paddingHorizontal: 14, borderRadius: radius.full, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  searchLabel: { color: colors.textSecondary, fontSize: 13, flexShrink: 1 },
  notification: { width: 44, height: 44, borderRadius: radius.full, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingBottom: 92 },
  intro: { paddingHorizontal: 24, paddingTop: 18 },
  title: { color: colors.text, fontSize: 24, lineHeight: 31, fontWeight: '900', letterSpacing: -0.8 },
  preferences: { marginTop: 12, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  preference: { minHeight: 30, justifyContent: 'center', borderRadius: radius.full, paddingHorizontal: 12, backgroundColor: colors.lightMint },
  preferenceLabel: { color: colors.text, fontSize: 13, fontWeight: '500' },
  edit: { minHeight: 30, justifyContent: 'center', paddingHorizontal: 10 },
  editLabel: { color: colors.textSecondary, fontSize: 13, textDecorationLine: 'underline' },
  recommendationHeading: { paddingTop: 22, paddingHorizontal: 24, paddingBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  secondary: { color: colors.textSecondary, fontSize: 12 },
  carousel: { paddingHorizontal: 24, paddingBottom: 4, gap: 12 },
  card: { backgroundColor: colors.surface, borderRadius: radius.large, overflow: 'hidden' },
  cardArt: { height: 128 },
  match: { position: 'absolute', left: 14, top: 14, paddingHorizontal: 10, minHeight: 26, justifyContent: 'center', borderRadius: radius.full, backgroundColor: colors.primary, zIndex: 1 },
  whiteLabel: { color: colors.surface, fontSize: 12, fontWeight: '700' },
  cardCharacter: { position: 'absolute', right: 3, bottom: -17 },
  cardBody: { paddingTop: 14, paddingHorizontal: 16, paddingBottom: 16, gap: 2 },
  cardName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  tags: { color: colors.textBody, fontSize: 12, marginTop: 6 },
  halfBath: { marginTop: 16, marginHorizontal: 24, paddingVertical: 6, paddingLeft: 7, paddingRight: 14, borderRadius: radius.card, backgroundColor: colors.halfBath, flexDirection: 'row', alignItems: 'center', gap: 6 },
  bannerTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  bannerDescription: { color: '#5A3B2A', fontSize: 12, marginTop: 2 },
  recordBadge: { minHeight: 32, paddingHorizontal: 12, borderRadius: radius.full, justifyContent: 'center', backgroundColor: colors.primary },
  explore: { paddingHorizontal: 24, paddingTop: 18 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  results: { marginTop: 8 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E7E4DE' },
  thumbnail: { width: 56, height: 56, borderRadius: 16 },
  resultTitle: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 2 },
  rating: { color: colors.text, fontSize: 12, fontWeight: '700' },
  empty: { color: colors.textSecondary, paddingVertical: 16 },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.35)' },
  modalCard: { width: '100%', maxWidth: 360, alignSelf: 'center', padding: 20, gap: 12, backgroundColor: colors.surface, borderRadius: radius.card },
});
