import { StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>뽀득</Text>
      <Text style={styles.logo}>PPODEUK</Text>

      <Text style={styles.subtitle}>
        나의 목욕 일상을 기록하다
      </Text>

      <Text style={styles.description}>
        뽀득 앱 개발을 시작합니다!
      </Text>

      <Text style={styles.version}>
        Version 0.1.0
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F6F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#2E8F74',
  },
  logo: {
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: 5,
    color: '#2E8F74',
    marginTop: 4,
  },
  subtitle: {
    fontSize: 18,
    color: '#444444',
    marginTop: 24,
  },
  description: {
    fontSize: 14,
    color: '#777777',
    marginTop: 12,
  },
  version: {
    fontSize: 12,
    color: '#999999',
    marginTop: 48,
  },
});