import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { supabase } from '../../lib/supabase';

export default function HomeScreen() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);

  async function checkConnection() {
    setLoading(true);
    setConnected(false);

    try {
      const { data, error } = await supabase
        .from('connection_test')
        .select('message')
        .limit(1)
        .single();

      if (error) {
        throw error;
      }

      setMessage(data.message);
      setConnected(true);
    } catch (error: any) {
      setMessage(
        '연결 실패: ' + (error.message || '알 수 없는 오류')
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(checkConnection, 0);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>뽀득</Text>
      <Text style={styles.logo}>PPODEUK</Text>

      <Text style={styles.subtitle}>
        나의 목욕 일상을 기록하다
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          개발 환경 연결 상태
        </Text>

        <Text style={styles.success}>
          ✓ React Native + Expo
        </Text>

        <Text style={styles.success}>
          ✓ GitHub 공동 프로젝트
        </Text>

        {loading ? (
          <ActivityIndicator
            size="small"
            color="#2E8F74"
          />
        ) : (
          <Text
            style={
              connected
                ? styles.success
                : styles.error
            }
          >
            {connected ? '✓ ' : '✕ '}
            {message}
          </Text>
        )}

        <TouchableOpacity
          style={styles.button}
          onPress={checkConnection}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            다시 연결 테스트
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.version}>
        Version 0.1.0 · Development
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
    padding: 24,
  },
  title: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#2E8F74',
  },
  logo: {
    fontSize: 22,
    letterSpacing: 5,
    color: '#2E8F74',
  },
  subtitle: {
    fontSize: 16,
    color: '#555555',
    marginTop: 20,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginTop: 40,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333333',
  },
  success: {
    fontSize: 14,
    color: '#2E8F74',
    marginBottom: 14,
  },
  error: {
    fontSize: 14,
    color: '#D64545',
    marginBottom: 14,
  },
  button: {
    backgroundColor: '#2E8F74',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  version: {
    fontSize: 12,
    color: '#999999',
    marginTop: 35,
  },
});