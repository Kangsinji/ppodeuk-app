import { Pressable, View } from 'react-native';
import { moods, colors } from '@/theme';
import { MoodFace } from './Blob';
import { T } from './ui';

// 기분 5단계 선택 (기록 화면 공통)
export function MoodPicker({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
      {moods.map((m, i) => {
        const on = value === i;
        return (
          <Pressable key={m.label} onPress={() => onChange(i)} accessibilityRole="radio" accessibilityLabel={m.label} accessibilityState={{ selected: on }}
            style={{ width: 60, alignItems: 'center', gap: 6, opacity: on ? 1 : 0.75 }}>
            <View style={{ height: 50, justifyContent: 'center' }}><MoodFace mood={i} size={on ? 52 : 44} selected={on} /></View>
            <T size={11} color="#3A3A3A">{m.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Segmented<V extends string>({ options, value, onChange, labels }: {
  options: readonly V[]; value: V; onChange: (v: V) => void; labels?: Record<V, string>;
}) {
  return (
    <View style={{ flexDirection: 'row', padding: 4, borderRadius: 999, backgroundColor: colors.chip }}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable key={o} onPress={() => onChange(o)} accessibilityState={{ selected: on }}
            style={{ flex: 1, height: 42, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.white : 'transparent' }}>
            <T w={on ? 'b' : 'r'} size={14} color={on ? colors.ink : colors.sub}>{labels ? labels[o] : o}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
