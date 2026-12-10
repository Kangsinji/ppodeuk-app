import AsyncStorage from '@react-native-async-storage/async-storage';
import { currentAccount } from './account';
import { experienceKey, exhibitionMode } from './exhibitionStorage';
import { supabase } from './supabase';
import type { Bath, CuratedBath } from '@/types/bath';

export type FavoritePlace = {
  id: string;
  source: 'public' | 'curated';
  name: string;
  location: string;
  category: string | null;
  mood: string | null;
};

type PublicPlace = Pick<Bath, 'id' | 'name' | 'category' | 'province' | 'district' | 'address' | 'road_address'
  | 'sauna_status' | 'cold_bath' | 'scrub_service' | 'towel_provided' | 'early_open'>;
type CuratedPlace = Pick<CuratedBath, 'id' | 'name' | 'category' | 'area' | 'address' | 'mood'>;

export function favoritePlace(place: PublicPlace | CuratedPlace): FavoritePlace {
  if ('area' in place) {
    return { id: place.id, source: 'curated', name: place.name, category: place.category, location: place.area || place.address || '', mood: place.mood };
  }
  const features = [
    [place.sauna_status, '발한실'], [place.cold_bath, '냉탕'], [place.scrub_service, '세신'],
    [place.towel_provided, '수건 제공'], [place.early_open, '이른 영업'],
  ].filter(([value]) => value === '있음').map(([, label]) => label).join(', ');
  return {
    id: place.id, source: 'public', name: place.name, category: place.category, mood: features || null,
    location: place.road_address || place.address || [place.province, place.district].filter(Boolean).join(' '),
  };
}

export const favoriteKey = (place: Pick<FavoritePlace, 'source' | 'id'>) => `${place.source}:${place.id}`;
const guestKey = (userId: string | null, exhibition: boolean) =>
  experienceKey(`ppodeuk.guest-favorites.v1.${userId ?? 'device'}`, exhibition);

export type FavoriteOwner = { userId: string | null; member: boolean };

async function checkOwner(owner: FavoriteOwner, client: typeof supabase) {
  const user = await currentAccount(client);
  if (client !== supabase || (user?.id ?? null) !== owner.userId || Boolean(user && !user.is_anonymous) !== owner.member) {
    throw new Error('계정 상태가 변경됐어요.');
  }
}

export async function loadFavoriteBaths(owner: FavoriteOwner): Promise<FavoritePlace[]> {
  if (!owner.member) {
    const stored = await AsyncStorage.getItem(guestKey(owner.userId, exhibitionMode));
    return stored ? JSON.parse(stored) as FavoritePlace[] : [];
  }
  const client = supabase;
  await checkOwner(owner, client);
  const rows: FavoritePlace[] = [];
  const size = 250;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await client.from('member_favorite_baths')
      .select('bath:baths(id,name,category,province,district,address,road_address,sauna_status,cold_bath,scrub_service,towel_provided,early_open),curated:curated_baths(id,name,category,area,address,mood)')
      .eq('user_id', owner.userId!).order('id', { ascending: false }).range(offset, offset + size - 1)
      .returns<{ bath: PublicPlace | null; curated: CuratedPlace | null }[]>();
    if (error) throw error;
    for (const row of data ?? []) {
      const place = row.bath ?? row.curated;
      if (place) rows.push(favoritePlace(place));
    }
    if ((data?.length ?? 0) < size) return rows;
  }
}

export async function persistFavoriteBath(owner: FavoriteOwner, place: FavoritePlace, saved: boolean, next: FavoritePlace[]) {
  const client = supabase;
  const exhibition = exhibitionMode;
  await checkOwner(owner, client);
  if (!owner.member) {
    await AsyncStorage.setItem(guestKey(owner.userId, exhibition), JSON.stringify(next));
    return;
  }
  const column = place.source === 'public' ? 'bath_id' : 'curated_bath_id';
  const result = saved
    ? await client.from('member_favorite_baths').delete().eq('user_id', owner.userId!).eq(column, place.id)
    : await client.from('member_favorite_baths').upsert({ user_id: owner.userId, [column]: place.id }, {
      onConflict: `user_id,${column}`, ignoreDuplicates: true,
    });
  if (result.error) throw result.error;
}

export const clearGuestFavoriteBaths = (userId: string) => AsyncStorage.removeItem(guestKey(userId, exhibitionMode));
