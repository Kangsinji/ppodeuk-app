import type { User } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { supabase } from '../lib/supabase';
import { onExhibitionModeChange } from '../lib/exhibitionStorage';

export function useAccountUser() {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    function subscribe() {
      const client = supabase;
      return client.auth.onAuthStateChange((_event, session) => {
        if (client === supabase) setUser(session?.user ?? null);
      }).data.subscription;
    }
    let subscription = subscribe();
    const unsubscribeMode = onExhibitionModeChange(() => {
      subscription.unsubscribe();
      setUser(undefined);
      subscription = subscribe();
    });
    return () => {
      unsubscribeMode();
      subscription.unsubscribe();
    };
  }, []);

  return user;
}
