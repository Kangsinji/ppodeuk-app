import { useLocalSearchParams } from 'expo-router';
import { HomeRecordForm } from '@/components/records/HomeRecordForm';

export default function HalfBath() {
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  return <HomeRecordForm initialCategory={cat === 'home' ? '집 목욕' : '반신욕'} />;
}
