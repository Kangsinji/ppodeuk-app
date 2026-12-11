import { Redirect, useLocalSearchParams } from 'expo-router';
import { isSearchRegion } from '@/data/searchRegions';
import SearchScreen from '@/features/search/SearchScreen';

export default function SearchRegionRoute() {
  const { region, mode, date } = useLocalSearchParams<{ region?: string; mode?: string; date?: string }>();
  if (!isSearchRegion(region)) return <Redirect href={{ pathname: '/search', params: { mode, date } }} />;
  return <SearchScreen key={region} areaRegion={region} />;
}
