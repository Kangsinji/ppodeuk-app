import type { LatLng, MapStyleElement, Region } from 'react-native-maps';

export const mapPins = {
  bathhouse: {
    label: '대중목욕탕', color: '#34C29A',
    image: require('@/assets/map/map-pin-bathhouse.png'),
    selected: require('@/assets/map/map-pin-bathhouse-selected.png'),
  },
  sauna: {
    label: '사우나', color: '#F7C53C',
    image: require('@/assets/map/map-pin-sauna.png'),
    selected: require('@/assets/map/map-pin-sauna-selected.png'),
  },
  spa: {
    label: '온천·스파', color: '#F27BC0',
    image: require('@/assets/map/map-pin-spa.png'),
    selected: require('@/assets/map/map-pin-spa-selected.png'),
  },
};

export function mapPinForCategory(category: string | null) {
  if (category && /찜질|온천|스파/.test(category)) return mapPins.spa;
  if (category && /사우나|한증막/.test(category)) return mapPins.sauna;
  return mapPins.bathhouse;
}

const land = '#F3F0E8';
export const googleMapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: land }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8A8780' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: land }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#C9BFD9' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#4A4A48' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#ECE7DC' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#E6EFE0' }] },
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#DCEEDF' }] },
  { featureType: 'road', elementType: 'geometry.fill', stylers: [{ color: '#FBF9F4' }] },
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#E4DED2' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#CFE6F1' }] },
];

type Located = { coordinate: LatLng };
type MarkerGroup<T> = { coordinate: LatLng; entries: T[] };

export function groupMapPins<T extends Located>(places: T[], region: Region, viewport: { width: number; height: number }) {
  const groups: MarkerGroup<T>[] = [];
  const pixelsPerLongitude = viewport.width / Math.max(region.longitudeDelta, 0.00001);
  const pixelsPerLatitude = viewport.height / Math.max(region.latitudeDelta, 0.00001);
  const distance = viewport.width && viewport.height ? 44 : 0;

  for (const place of places) {
    const { latitude, longitude } = place.coordinate;
    const group = groups.find(({ coordinate }) => Math.hypot(
      (coordinate.longitude - longitude) * pixelsPerLongitude,
      (coordinate.latitude - latitude) * pixelsPerLatitude,
    ) < distance);
    if (!group) {
      groups.push({ coordinate: place.coordinate, entries: [place] });
      continue;
    }
    const count = group.entries.length;
    group.coordinate = {
      latitude: (group.coordinate.latitude * count + latitude) / (count + 1),
      longitude: (group.coordinate.longitude * count + longitude) / (count + 1),
    };
    group.entries.push(place);
  }
  return groups;
}
