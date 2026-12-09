import { Redirect } from 'expo-router';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import Login from './login';

export default function Exhibition() {
  return exhibitionMode ? <Login /> : <Redirect href="/welcome" />;
}
