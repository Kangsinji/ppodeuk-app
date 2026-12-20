import {
    Pressable,
    StyleSheet,
    Text,
} from 'react-native';

import { colors } from '../../theme/tokens';

interface ChipProps {
  label: string;
  selected?: boolean;
  variant?: 'outline' | 'filled';
  onPress: () => void;
}

export default function Chip({
  label,
  selected = false,
  variant = 'outline',
  onPress,
}: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        variant === 'filled' && styles.filled,
        selected && styles.selected,
      ]}
    >
      <Text
        style={[
          styles.label,
          selected && styles.selectedLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  filled: {
    borderWidth: 0,
    paddingHorizontal: 13,
    backgroundColor: colors.gray,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '500',
  },
  selectedLabel: {
    color: colors.surface,
  },
});
