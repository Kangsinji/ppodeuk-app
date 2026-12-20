import { useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { PillButton, Row, Screen, T, TopBar, Tag, go } from '@/components/ui';
import { BasketEditor } from '@/components/BasketEditor';
import { loadPackingList, savePackingChecks } from '@/lib/basket';
import { colors } from '@/theme';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';

const DEMO_CASH = '현금 1,000원';

// 04 바구니 체크리스트
export default function Checklist() {
  const { bath, demo } = useLocalSearchParams<{ bath?: string; demo?: string }>();
  const [attempt, setAttempt] = useState(0);
  return <PackingList key={JSON.stringify([bath, demo, attempt])} bath={bath} demo={demo === '1' && !bath}
    onRetry={() => setAttempt((value) => value + 1)} />;
}

function PackingList({ bath, demo, onRetry }: { bath?: string; demo: boolean; onRetry: () => void }) {
  const [basket, setBasket] = useState<string[] | null>(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState(false);
  const [done, setDone] = useState<string[]>(demo ? ['때타월'] : []);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [unsavedChecks, setUnsavedChecks] = useState<string[] | null>(null);
  const pending = useRef(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    setError(false);
    void loadPackingList().then(
      ({ items, checked, ownerId, memberId }) => {
        if (!active) return;
        setBasket(items);
        setMemberId(memberId);
        setOwnerId(ownerId);
        if (memberId && !demo) setDone(checked.filter((item) => items.includes(item)));
      },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [demo]));

  const close = () => {
    if (pending.current) return;
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };
  if (error || basket === null) {
    return (
      <Screen>
        <TopBar title="바구니 챙기기" onBack={close} />
        <View style={{ padding: 24, gap: 10 }}>
          <T>{error ? '바구니를 불러오지 못했어요.' : '바구니를 불러오는 중이에요.'}</T>
          {error ? <PillButton label="다시 시도" onPress={onRetry} /> : null}
        </View>
      </Screen>
    );
  }
  if (editing) {
    return (
      <BasketEditor initialItems={basket} ownerId={ownerId} onCancel={() => setEditing(false)} onSave={(items) => {
        setBasket(items);
        setDone((checked) => checked.filter((item) => items.includes(item) || (demo && item === DEMO_CASH)));
        setEditing(false);
      }} />
    );
  }
  const items = demo ? [...new Set([...basket, DEMO_CASH])] : basket;
  const bathName = demo ? '을지로 청수탕' : bath;
  const checkedCount = items.filter((item) => done.includes(item)).length;
  const persistChecks = async (next: string[]) => {
    if (pending.current) return;
    if (!memberId || demo) {
      setDone(next);
      return;
    }
    pending.current = true;
    setSaving(true);
    try {
      await savePackingChecks(memberId, next);
      setDone(next);
      setUnsavedChecks(null);
    } catch {
      setUnsavedChecks(next);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  const toggle = (n: string) => void persistChecks(done.includes(n) ? done.filter((x) => x !== n) : [...done, n]);
  return (
    <Screen>
      <TopBar title={bathName ? '바구니 챙기기' : '내 목욕바구니'} onBack={close} />
      {bathName ? <View style={{ marginHorizontal: 24, marginTop: 14, padding: 18, borderRadius: 24, backgroundColor: '#FFF1F7', overflow: 'hidden', minHeight: 100 }}>
        <View style={{ maxWidth: 190 }}>
          <T w="x" size={20}>{`${bathName}\n갈 준비`}</T>
        </View>
        <View style={{ position: 'absolute', right: 16, bottom: 14, width: 104, height: 52, borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomLeftRadius: 22, borderBottomRightRadius: 22, backgroundColor: '#F48BC0' }} />
        <View style={{ position: 'absolute', right: 58, bottom: 52, width: 20, height: 44, borderRadius: 7, backgroundColor: '#6FB4EC', transform: [{ rotate: '-8deg' }] }} />
        <View style={{ position: 'absolute', right: 30, bottom: 50, width: 24, height: 40, borderRadius: 8, backgroundColor: '#6CD6B6', transform: [{ rotate: '10deg' }] }} />
      </View> : null}

      <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, marginTop: 18 }}>
        <T w="b" size={15}>챙겨갈 것</T>
        <T w="b" size={12} color={colors.mintInk}>{checkedCount} / {items.length} 챙김</T>
      </Row>
      <View style={{ paddingHorizontal: 24, marginTop: 8, gap: 6 }}>
        {!items.length ? <T color={colors.sub}>바구니 편집에서 준비물을 추가해 주세요.</T> : null}
        {items.map((item) => {
          const on = done.includes(item);
          return (
            <Pressable key={item} disabled={saving || !!unsavedChecks} onPress={() => toggle(item)} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: saving || !!unsavedChecks }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.white }}>
              <View style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.ink : colors.white, borderWidth: on ? 0 : 2, borderColor: '#CFCBC3' }}>
                {on ? <Feather name="check" size={14} color={colors.white} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <T w="b" size={14}>{item}</T>
                {demo && item === DEMO_CASH ? <T size={11} color={colors.sub}>드라이기가 유료예요</T> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      {demo ? <View style={{ paddingHorizontal: 24, marginTop: 16 }}>
        <T w="b" size={15}>두고 가도 돼요</T>
        <Row gap={6} wrap style={{ marginTop: 8 }}>
          <Tag label="수건 · 2장 제공" bg={colors.chip} color="#3A3A3A" />
          <Tag label="바디워시 · 비치" bg={colors.chip} color="#3A3A3A" />
          <Tag label="카드 결제 가능" bg={colors.chip} color="#3A3A3A" />
        </Row>
      </View> : null}
      <View style={{ paddingHorizontal: 24, marginTop: 24, gap: 8 }}>
        {unsavedChecks ? <>
          <T color={colors.warnInk}>챙긴 준비물을 저장하지 못했어요.</T>
          <PillButton label={saving ? '저장 중…' : '다시 저장'} disabled={saving} onPress={() => void persistChecks(unsavedChecks)} />
          <PillButton kind="ghost" label="변경 취소" disabled={saving} onPress={() => setUnsavedChecks(null)} />
        </> : null}
        <PillButton kind="outline" label="바구니 편집" disabled={saving || !!unsavedChecks} onPress={() => setEditing(true)} />
        {bathName && items.length > 0 ? <PillButton label="다 챙겼어요" onPress={close} /> : null}
        {/* 내 목욕바구니에서만: 바구니 아이템이 미리 채워진 매거진 글쓰기(바구니 자랑 모드)로 가요. */}
        {!bathName && items.length > 0 ? (
          <PillButton icon="shopping-bag" label="바구니 자랑하기" disabled={saving || !!unsavedChecks}
            onPress={() => go({ pathname: '/magazine-write', params: { mode: 'basket' } })} />
        ) : null}
      </View>
    </Screen>
  );
}
