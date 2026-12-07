import { useLocalSearchParams } from 'expo-router';
import { HomeBathRecordForm } from '@/components/HomeBathRecordForm';

export default function HalfBath() {
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  return <HomeBathRecordForm initialCategory={cat === 'home' ? '집 목욕' : '반신욕'} />;
}
