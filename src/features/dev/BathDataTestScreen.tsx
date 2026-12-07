import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';

interface Bath {
  id: string;
  name: string;
  province: string | null;
  district: string | null;
}

export default function HomeScreen() {
  const [baths, setBaths] = useState<Bath[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadBaths() {
    setLoading(true);
    setError('');

    try {
      const result = await supabase
        .from('baths')
        .select('id, name, province, district', {
          count: 'exact',
        })
        .order('name')
        .limit(20);

      if (result.error) {
        throw result.error;
      }

      setBaths(result.data ?? []);
      setTotal(result.count ?? 0);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : String((e as { message?: string })?.message
              ?? '데이터 조회 실패')
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(loadBaths, 0);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.logo}>뽀득 PPODEUK</Text>

      <Text style={styles.title}>
        전국 목욕탕 데이터 연결
      </Text>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2E8F74"
        />
      ) : error ? (
        <Text style={styles.error}>
          연결 실패: {error}
        </Text>
      ) : (
        <>
          <View style={styles.summary}>
            <Text style={styles.summaryLabel}>
              Supabase 실제 데이터
            </Text>
            <Text style={styles.count}>
              {total.toLocaleString()}곳
            </Text>
          </View>

          <FlatList
            data={baths}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <Text style={styles.name}>
                  {item.name}
                </Text>
                <Text style={styles.location}>
                  {item.province} · {item.district}
                </Text>
              </View>
            )}
          />
        </>
      )}

      <Pressable
        style={styles.button}
        onPress={loadBaths}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          데이터 다시 불러오기
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F6F3',
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  logo: {
    fontSize: 20,
    fontWeight: '900',
    color: '#111111',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 20,
    color: '#111111',
  },
  summary: {
    backgroundColor: '#111111',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  summaryLabel: {
    color: '#C9C9C9',
    fontSize: 13,
  },
  count: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 6,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111111',
  },
  location: {
    fontSize: 13,
    color: '#5E5E5E',
    marginTop: 4,
  },
  error: {
    color: '#B8412A',
    marginVertical: 20,
  },
  button: {
    backgroundColor: '#111111',
    borderRadius: 999,
    padding: 16,
    alignItems: 'center',
    marginVertical: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});