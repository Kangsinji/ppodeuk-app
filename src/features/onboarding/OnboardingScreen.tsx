import type { User } from '@supabase/supabase-js';
import { useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Ellipse } from 'react-native-svg';

import BathCharacter from '../../components/graphics/BathCharacter';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';

import { useAccountUser } from '../../hooks/use-account-user';
import { getSavedPreferences, savePreferences } from '../../services/preferenceService';
import { colors } from '../../theme/tokens';
import PreferenceSignIn from './PreferenceSignIn';

const groups = [
  {
    label: '목욕탕 분위기',
    items: [
      '레트로 감성',
      '모던·깔끔',
      '조용한',
      '뷰 맛집',
    ],
  },
  {
    label: '물과 열기',
    items: [
      '냉탕 진심',
      '열탕 러버',
      '노천탕',
      '사우나',
    ],
  },
  {
    label: '목욕탕에서',
    items: [
      '세신 맛집',
      '혼목 편한',
      '새벽·24시',
    ],
  },
  {
    label: '집에서는',
    items: [
      '반신욕 루틴',
      '입욕제 수집',
      '욕조 없어요',
    ],
  },
];

export default function OnboardingScreen() {
  const user = useAccountUser();
  const { edit } = useLocalSearchParams<{ edit?: string }>();

  if (user === undefined) {
    return <SafeAreaView style={[styles.container, styles.center]}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  }

  return <PreferenceEditor user={user} editing={edit === '1'} />;
}

function PreferenceEditor({ user, editing }: { user: User | null; editing: boolean }) {
  const [draft, setDraft] = useState<string[] | null>(null);
  const [showSignIn, setShowSignIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const saved = getSavedPreferences(user);
  const selected = draft ?? saved ?? (editing ? [] : ['레트로 감성', '냉탕 진심', '세신 맛집', '반신욕 루틴']);

  function togglePreference(name: string) {
    if (saving) return;
    setDraft((previous) => {
      const current = previous ?? selected;
      return current.includes(name) ? current.filter((item) => item !== name) : [...current, name];
    });
  }

  async function handleContinue() {
    if (saving) return;
    if (!user) {
      setShowSignIn(true);
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      await savePreferences(user.id, selected);
      router.replace('/home');
    } catch {
      setMessage('취향을 저장하지 못했어요. 연결과 로그인 상태를 확인하고 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  function handleSignIn(account: User) {
    const accountPreferences = getSavedPreferences(account);
    if (draft === null && accountPreferences !== null) {
      setMessage('계정에 저장된 취향을 불러왔어요.');
    }
    setShowSignIn(false);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Svg width={26} height={16} viewBox="0 0 26 16">
            <Ellipse
              cx={13}
              cy={8}
              rx={11}
              ry={5.5}
              fill="none"
              stroke="#111111"
              strokeWidth={2.6}
            />
          </Svg>
          <Text style={styles.logo}>뽀득</Text>
        </View>

        <Pressable
          disabled={saving}
          onPress={() => {
            if (showSignIn) setShowSignIn(false);
            else router.replace('/home');
          }}
          accessibilityRole="button"
        >
          <Text style={styles.skip}>{showSignIn ? '돌아가기' : editing ? '취소' : '건너뛰기'}</Text>
        </Pressable>
      </View>

      <ScrollView
        key={showSignIn ? 'sign-in' : 'preferences'}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {showSignIn ? (
          <View style={styles.groups}><PreferenceSignIn onSignIn={handleSignIn} /></View>
        ) : (
          <>
            <View style={styles.characters}>
              <View style={styles.pinkCharacter}>
                <BathCharacter color="pink" size={110} />
              </View>

              <BathCharacter
                color="mint"
                size={140}
                towel
              />

              <View style={styles.yellowCharacter}>
                <BathCharacter
                  color="yellow"
                  size={92}
                  happy
                />
              </View>
            </View>

            <View style={styles.intro}>
              <Text style={styles.title}>
                {'어떤 목욕을\n좋아하세요?'}
              </Text>

              <Text style={styles.subtitle}>
                목욕탕도, 집 반신욕도. 고른 취향으로
                홈을 채워드릴게요
              </Text>
            </View>

            <View style={styles.groups}>
              {groups.map((group) => (
                <View
                  key={group.label}
                  style={styles.group}
                >
                  <Text style={styles.groupLabel}>
                    {group.label}
                  </Text>

                  <View style={styles.chips}>
                    {group.items.map((item) => (
                      <Chip
                        key={item}
                        label={item}
                        selected={selected.includes(item)}
                        onPress={() => togglePreference(item)}
                      />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {!showSignIn && (
        <View style={styles.footer}>
          {message ? <Text accessibilityLiveRegion="polite" style={styles.feedback}>{message}</Text> : null}
          <Button
            title={`${selected.length}개 선택 · 내 취향 저장하기`}
            onPress={handleContinue}
            loading={saving}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  feedback: { color: colors.textSecondary, marginBottom: 8 },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 4,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.5,
    color: colors.text,
  },
  skip: {
    fontSize: 14,
    color: colors.textSecondary,
    paddingVertical: 12,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 12,
  },
  characters: {
    height: 140,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  pinkCharacter: {
    marginTop: 28,
    marginRight: -5,
    transform: [{ rotate: '-10deg' }],
  },
  yellowCharacter: {
    marginTop: 38,
    marginLeft: -5,
    transform: [{ rotate: '8deg' }],
  },
  intro: {
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  title: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '900',
    letterSpacing: -0.8,
    color: colors.text,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  groups: {
    paddingHorizontal: 24,
    paddingTop: 18,
    gap: 12,
  },
  group: {
    gap: 8,
  },
  groupLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3A3A3A',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
});
