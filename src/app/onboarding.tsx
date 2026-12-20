import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Blob } from '@/components/Blob';
import { Chip, PillButton, Row, Screen, T, TopBar } from '@/components/ui';
import { loadPreferences, savePreferences } from '@/lib/preferences';
import { currentAccount } from '@/lib/account';
import { colors } from '@/theme';

const GROUPS = [
  { label: '목욕탕 분위기', items: ['레트로 감성', '모던·깔끔', '조용한', '뷰 맛집'] },
  { label: '물과 열기', items: ['냉탕 진심', '열탕 러버', '노천탕', '사우나'] },
  { label: '목욕탕에서', items: ['세신 맛집', '혼목 편한', '새벽·24시'] },
  { label: '집에서는', items: ['반신욕 루틴', '입욕제 수집', '욕조 없어요'] },
];

// 01 취향 온보딩
export default function Onboarding() {
  const { width } = useWindowDimensions();
  const { edit, from } = useLocalSearchParams<{ edit?: string; from?: string }>();
  const editing = edit === '1';
  const afterAuth = !editing && from === 'auth';
  const destination = editing && from !== 'home' ? '/profile' : '/home';
  const [sel, setSel] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [isMember, setIsMember] = useState(false);
  const originalPreferences = useRef<string[] | null>(null);
  const owner = useRef<string | null>(null);
  const writing = useRef(false);

  useEffect(() => {
    let active = true;
    currentAccount()
      .then(async (account) => {
        if (afterAuth && !account) {
          if (active) router.replace('/login');
          return;
        }
        const values = await loadPreferences(account);
        if (!active) return;
        owner.current = account?.id ?? null;
        setIsMember(!!account && !account.is_anonymous);
        originalPreferences.current = values;
        setSel(values ?? []);
        setLoaded(true);
      })
      .catch(() => { if (active) setError('저장한 취향을 불러오지 못했어요.'); })
    return () => { active = false; };
  }, [afterAuth, attempt]);

  function openDestination() {
    if (afterAuth) {
      if (router.canDismiss()) router.dismissAll();
      router.replace('/home');
    } else {
      router.dismissTo(destination);
    }
  }

  async function finish(values: string[]) {
    if (!loaded || writing.current) return;
    writing.current = true;
    setSaving(true);
    setError('');
    try {
      const original = originalPreferences.current;
      const unchanged = original && original.length === values.length && values.every((value) => original.includes(value));
      if (!unchanged) await savePreferences(values, owner.current);
      openDestination();
    } catch {
      setError('취향을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }
  const toggle = (n: string) => setSel((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));
  return (
    <Screen bottomPad={24}>
      {editing ? <TopBar title="취향 수정" onBack={() => { if (!writing.current) router.dismissTo(destination); }} /> : (
        <Row style={{ paddingRight: 24 }}>
          <View style={{ flex: 1 }}>
            <TopBar title="취향 선택" onBack={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/');
            }} />
          </View>
          {!afterAuth || isMember ? <Pressable accessibilityRole="button" disabled={!loaded || saving}
            onPress={() => void finish(originalPreferences.current ?? [])} style={{ paddingVertical: 12 }}>
            <T size={14} color={colors.sub}>건너뛰기</T>
          </Pressable> : null}
        </Row>
      )}

      <View style={{ height: 130, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
        <Blob size={92} color="pink" eyes="dot" rotate={-10} style={{ marginTop: 30 }} />
        <Blob size={118} color="mint" towel eyes="dot" style={{ marginHorizontal: -6 }} />
        <Blob size={78} color="yellow" eyes="line" rotate={8} style={{ marginTop: 40 }} />
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 10 }}>
        <T w="x" size={width < 340 ? 24 : 26}>목욕 취향을 선택해 주세요!</T>
        <T size={14} color={colors.sub} style={{ marginTop: 8 }}>
          취향에 맞는 목욕탕을 추천해 드려요.
        </T>
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 18, gap: 14 }}>
        {!loaded && !error ? <ActivityIndicator accessibilityLabel="취향 불러오는 중" color={colors.ink} /> : null}
        {loaded ? GROUPS.map((g) => (
          <View key={g.label} style={{ gap: 8 }}>
            <T w="b" size={13} color="#3A3A3A">{g.label}</T>
            <Row gap={6} wrap>
              {g.items.map((n) => <Chip key={n} label={n} on={sel.includes(n)} onPress={() => { if (!writing.current) toggle(n); }} />)}
            </Row>
          </View>
        )) : null}
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 24, gap: 8 }}>
        {error ? <T size={13} color={colors.warnInk}>{error}</T> : null}
        {!loaded && error ? <PillButton kind="outline" label="취향 다시 불러오기" onPress={() => {
          setError('');
          setAttempt((value) => value + 1);
        }} /> : null}
        <PillButton disabled={!loaded || saving} label={saving ? '저장 중…' : editing ? '취향 저장' : '저장하고 시작'} onPress={() => void finish(sel)} />
      </View>
    </Screen>
  );
}
