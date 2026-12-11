import { View } from 'react-native';
import { PillButton, T } from '@/components/ui';
import type { BathMapBounds, BathSearchOptions, CuratedMapBath } from '@/types/bath';
import type { getCuratedMapCoordinates } from '@/services/bathService';
import type { ReactNode } from 'react';

export type ExploreMapProps = {
  filters: BathSearchOptions;
  curated: CuratedMapBath[];
  curatedLinks?: Awaited<ReturnType<typeof getCuratedMapCoordinates>>;
  nationwideBounds: BathMapBounds;
  onOpen: (source: 'public' | 'curated', bath: { id: string; name: string }) => void;
  categories: ReactNode;
  active: boolean;
  onList: () => void;
};

export default function ExploreMap({ onList }: ExploreMapProps) {
  return (
    <View style={{ padding: 24, gap: 12 }}>
      <T>지도 보기는 iOS와 Android 앱에서 이용할 수 있어요.</T>
      <PillButton label="목록으로 보기" onPress={onList} />
    </View>
  );
}
