import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/tokens';

export type TabKey =
  | 'home'
  | 'archive'
  | 'record'
  | 'community'
  | 'profile';

interface FloatingTabBarProps {
  activeTab: TabKey;
  onTabPress: (tab: TabKey) => void;
}

const tabs = [
  {
    key: 'home',
    label: '탐색',
    icon: 'compass',
  },
  {
    key: 'archive',
    label: '아카이브',
    icon: 'calendar',
  },
  {
    key: 'record',
    label: '기록하기',
    icon: 'plus',
  },
  {
    key: 'community',
    label: '매거진',
    icon: 'book-open',
  },
  {
    key: 'profile',
    label: '마이',
    icon: 'user',
  },
] as const;

export default function FloatingTabBar({
  activeTab,
  onTabPress,
}: FloatingTabBarProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.bar}>
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          const isRecord = tab.key === 'record';

          return (
            <Pressable
              key={tab.key}
              accessibilityRole="button"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: active }}
              onPress={() => onTabPress(tab.key)}
              style={[
                styles.tab,
                active && styles.activeTab,
                isRecord && styles.recordTab,
              ]}
            >
              <Feather
                name={tab.icon}
                size={isRecord ? 24 : 20}
                color={isRecord ? '#FFFFFF' : colors.text}
              />

              {!isRecord && (
                <Text
                  style={[
                    styles.label,
                    active && styles.activeLabel,
                  ]}
                >
                  {tab.label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    padding: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.97)',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  tab: {
    width: 56,
    height: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  activeTab: {
    backgroundColor: '#EBE9E4',
  },
  recordTab: {
    width: 52,
    height: 52,
    marginHorizontal: 2,
    backgroundColor: '#111111',
    borderRadius: 999,
  },
  label: {
    fontSize: 10,
    fontWeight: '500',
    color: '#111111',
  },
  activeLabel: {
    fontWeight: '700',
  },
});