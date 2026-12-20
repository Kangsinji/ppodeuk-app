import { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { PillButton, RoundButton, Row, Screen, T, TopBar } from '@/components/ui';
import { saveBasket } from '@/lib/basket';
import { colors, fonts } from '@/theme';

export function BasketEditor({ initialItems, ownerId, onSave, onCancel }: {
  initialItems: string[];
  ownerId: string | null;
  onSave: (items: string[]) => void;
  onCancel: () => void;
}) {
  const [items, setItems] = useState(initialItems);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  const withNewItem = () => {
    const item = name.trim();
    if (!item) return items;
    if (items.includes(item)) {
      setError('이미 바구니에 있는 준비물이에요.');
      return null;
    }
    return [...items, item];
  };
  const addItem = () => {
    if (pending.current || !name.trim()) return;
    const next = withNewItem();
    if (!next) return;
    setItems(next);
    setName('');
    setError('');
  };
  const save = async () => {
    if (pending.current) return;
    const next = withNewItem();
    if (!next) return;
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      await saveBasket(next, ownerId);
      onSave(next);
    } catch {
      setError('준비물을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };

  return (
    <Screen>
      <TopBar title="바구니 편집" icon="x" onBack={() => { if (!pending.current) onCancel(); }} />
      <View style={{ padding: 24, gap: 10 }}>
        <Row gap={8}>
          <TextInput accessibilityLabel="준비물 이름" placeholder="추가할 준비물" value={name} editable={!saving}
            returnKeyType="done" onSubmitEditing={addItem}
            onChangeText={(value) => { setName(value); setError(''); }}
            style={{ flex: 1, minWidth: 0, minHeight: 48, borderRadius: 14, backgroundColor: colors.white, color: colors.ink, paddingHorizontal: 14, fontFamily: fonts.r }} />
          <PillButton kind="outline" label="추가" disabled={saving || !name.trim()} onPress={addItem} />
        </Row>
        {items.length ? items.map((item) => (
          <Row key={item} style={{ paddingHorizontal: 14, paddingVertical: 4, borderRadius: 16, backgroundColor: colors.white }}>
            <T w="m" style={{ flex: 1 }}>{item}</T>
            {!saving ? <RoundButton icon="x" label={`${item} 삭제`} onPress={() => {
              setItems((current) => current.filter((value) => value !== item));
              setError('');
            }} /> : null}
          </Row>
        )) : <T color={colors.sub}>바구니가 비어 있어요.</T>}
        {error ? <T color={colors.warnInk}>{error}</T> : null}
        <PillButton label={saving ? '저장하는 중…' : '바구니 저장'} disabled={saving} onPress={save} />
      </View>
    </Screen>
  );
}
