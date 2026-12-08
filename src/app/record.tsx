import { useLocalSearchParams } from 'expo-router';
import { BathRecordForm } from '@/components/records/BathRecordForm';

export default function Record() {
  const { bath, bathId } = useLocalSearchParams<{ bath?: string; bathId?: string }>();
  return <BathRecordForm bath={bath} bathId={bathId} />;
}
