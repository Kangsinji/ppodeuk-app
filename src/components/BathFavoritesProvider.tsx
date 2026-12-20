import { createContext, useCallback, useContext, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { useAccountUser } from '@/hooks/use-account-user';
import { useAsyncData } from '@/hooks/use-async-data';
import { trackExperienceWrite } from '@/lib/experienceWrites';
import { favoriteKey, loadFavoriteBaths, persistFavoriteBath, type FavoritePlace } from '@/lib/favoriteBaths';

type State = {
  places: FavoritePlace[];
  keys: ReadonlySet<string>;
  loading: boolean;
  loadError: boolean;
  writeError: boolean;
  busy: boolean;
  retry: () => void;
  toggle: (place: FavoritePlace) => Promise<boolean>;
};

const Favorites = createContext<State>({
  places: [], keys: new Set(), loading: true, loadError: false, writeError: false, busy: false,
  retry: () => {}, toggle: async () => false,
});

export const useBathFavorites = () => useContext(Favorites);

export function BathFavoritesProvider({ children }: PropsWithChildren) {
  const user = useAccountUser();
  const member = Boolean(user && !user.is_anonymous);
  const userId = user?.id ?? null;
  const ready = user !== undefined;
  const load = useCallback(() => ready ? loadFavoriteBaths({ userId, member }) : Promise.resolve([]), [userId, member, ready]);
  const { data, loading, error, retry } = useAsyncData(load);
  const [change, setChange] = useState<{ load: typeof load; places?: FavoritePlace[]; busy: boolean; error?: boolean }>();
  const writing = useRef(false);
  const current = change?.load === load ? change : undefined;
  const places = current?.places ?? data;
  const keys = useMemo(() => new Set(places?.map(favoriteKey)), [places]);

  async function toggle(place: FavoritePlace) {
    if (!ready || !places || writing.current) return true;
    const key = favoriteKey(place);
    const saved = keys.has(key);
    const next = saved ? places.filter((item) => favoriteKey(item) !== key) : [place, ...places];
    writing.current = true;
    setChange({ load, places, busy: true });
    try {
      await trackExperienceWrite(() => persistFavoriteBath({ userId, member }, place, saved, next));
      setChange({ load, places: next, busy: false });
      return true;
    } catch {
      setChange({ load, places, busy: false, error: true });
      return false;
    } finally {
      writing.current = false;
    }
  }

  return <Favorites.Provider value={{ places: places ?? [], keys, loading: !ready || loading, loadError: error, writeError: !!current?.error, busy: !!current?.busy, retry, toggle }}>
    {children}
  </Favorites.Provider>;
}
