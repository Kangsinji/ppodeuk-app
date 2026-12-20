import { useLocalSearchParams } from 'expo-router';
import { BathRecordForm } from '@/components/records/BathRecordForm';

export default function Record() {
  const { bath, bathId, date } = useLocalSearchParams<{ bath?: string; bathId?: string; date?: string }>();
  return <BathRecordForm bath={bath} bathId={bathId} date={date} />;
}
