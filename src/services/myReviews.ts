import { currentAccount } from '@/lib/account';
import { listExhibitionReviews } from '@/lib/exhibition';
import { exhibitionMode } from '@/lib/exhibitionStorage';
import { supabase } from '@/lib/supabase';

export type OwnReview = {
  id: string; body: string; created_at: string; visit_date?: string | null;
  source: 'public' | 'curated'; place_id: string; place_name: string | null; published: boolean;
};

export async function getMyServerReviews(userId: string, start: number, limit: number): Promise<OwnReview[]> {
  if (exhibitionMode) return [];
  const client = supabase;
  if ((await currentAccount(client))?.id !== userId || client !== supabase) return [];
  const { data, error } = await client.rpc('get_my_visit_reviews', { p_offset: start, p_limit: limit });
  if (error) throw error;
  return Array.isArray(data) ? data as OwnReview[] : [];
}

export async function getMyExhibitionReviews(userId: string, start: number, limit: number) {
  const client = supabase;
  const account = await currentAccount(client);
  if (!account?.is_anonymous || account.id !== userId || client !== supabase) return { reviews: [], count: 0 };
  const { reviews, count } = await listExhibitionReviews(undefined, userId, start, limit);
  const places = reviews.flatMap((entry) => {
    const index = entry.place.indexOf(':');
    const source = entry.place.slice(0, index);
    const id = entry.place.slice(index + 1);
    return index > 0 && id && (source === 'public' || source === 'curated')
      ? [{ entry, source: source as OwnReview['source'], id }] : [];
  });
  const [baths, curated] = await Promise.all(
    (['public', 'curated'] as const).map(async (source) => {
      const ids = [...new Set(places.filter((place) => place.source === source).map((place) => place.id))];
      if (!ids.length) return new Map<string, string>();
      const { data } = await client.from(source === 'public' ? 'baths' : 'curated_baths')
        .select('id,name').in('id', ids);
      return new Map<string, string>((data ?? []).map((row) => [row.id, row.name]));
    }),
  );
  return {
    count,
    reviews: places.map(({ entry, source, id }): OwnReview => ({
      ...entry, source, place_id: id, place_name: (source === 'public' ? baths : curated).get(id) ?? null, published: false,
    })),
  };
}
