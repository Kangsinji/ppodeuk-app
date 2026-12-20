import { Pressable, StyleSheet } from 'react-native';
import { MoodFace } from '@/components/Blob';
import { Row, T } from '@/components/ui';
import { colors, moods } from '@/theme';

const filters = [{ label: '전체', mood: null }, ...moods.map(({ label }, mood) => ({ label, mood }))];

export function ArchiveMoodFilters({ value, onChange }: {
  value: number | null;
  onChange: (mood: number | null) => void;
}) {
  return (
    <Row wrap gap={4} style={styles.filters}>
      {filters.map(({ label, mood }) => {
        const selected = value === mood;
        return (
          <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }}
            onPress={() => onChange(mood)} style={[styles.filter, selected && styles.selected]}>
            {mood !== null ? <MoodFace mood={mood} size={17} /> : null}
            <T w={selected ? 'b' : 'r'} size={12} color={selected ? colors.white : colors.body}>{label}</T>
          </Pressable>
        );
      })}
    </Row>
  );
}

const styles = StyleSheet.create({
  filters: { paddingHorizontal: 20, paddingTop: 14 },
  filter: {
    minHeight: 36, paddingHorizontal: 6, borderRadius: 999, flexDirection: 'row',
    alignItems: 'center', gap: 3, backgroundColor: colors.chip,
  },
  selected: { backgroundColor: colors.ink },
});
