import { useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, TextInput, View } from 'react-native';
import { PillButton, Row, T } from '@/components/ui';
import { getSignupProfile, nicknameError, updateNickname } from '@/lib/account';
import { colors, fonts, radius } from '@/theme';

export function NicknameEditor({ user, onCancel, onSave }: {
  user: User; onCancel: () => void; onSave: (user: User) => void;
}) {
  const [value, setValue] = useState(() => getSignupProfile(user).nickname);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const length = Array.from(value.trim()).length;
  const invalid = nicknameError(value);

  function cancel() {
    if (!pending.current) onCancel();
  }

  async function save() {
    if (invalid || pending.current) return;
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      const updated = await updateNickname(user.id, value);
      onSave(updated);
    } catch (cause) {
      setError(cause instanceof Error && /[가-힣]/.test(cause.message)
        ? cause.message : '닉네임을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={cancel}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <View style={styles.card} accessibilityViewIsModal>
          <T w="x" size={20}>닉네임 수정</T>
          <T color={colors.sub}>뽀득에서 사용할 이름을 입력해 주세요.</T>
          <TextInput accessibilityLabel="닉네임" value={value} editable={!saving} returnKeyType="done"
            autoCapitalize="none" autoCorrect={false} onSubmitEditing={() => void save()}
            onChangeText={(next) => { setValue(next); setError(''); }} style={styles.input} />
          <Row style={{ justifyContent: 'space-between' }}>
            <T size={12} color={length > 12 || (length >= 2 && invalid) ? colors.warnInk : colors.sub}>
              {length >= 2 && invalid ? invalid : '2~12자'}
            </T>
            <T size={12} color={length > 12 ? colors.warnInk : colors.sub}>{length}/12</T>
          </Row>
          {error ? <View accessibilityLiveRegion="polite"><T color={colors.warnInk} size={13}>{error}</T></View> : null}
          <Row>
            <PillButton kind="outline" label="취소" style={styles.button} disabled={saving} onPress={cancel} />
            <PillButton label={saving ? '저장 중…' : '저장하기'} style={styles.button}
              disabled={saving || Boolean(invalid)} onPress={() => void save()} />
          </Row>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, backgroundColor: 'rgba(0,0,0,0.35)' },
  card: { width: '100%', maxWidth: 400, padding: 20, gap: 10, backgroundColor: colors.white, borderRadius: radius.card },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 12,
    color: colors.ink, fontFamily: fonts.r, fontSize: 16 },
  button: { flex: 1, height: 46 },
});
