import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fetchEvents } from './api';
import { cancelAlerts, schedulePresaleAlert } from './notifications';
import { supabase } from './supabase';
import { accentFor, type Accent } from './theme';
import type { Filters, Genre, RaveEvent } from './types';

type Ctx = {
  events: RaveEvent[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
  alerts: Record<string, string[]>;
  toggleAlert: (e: RaveEvent) => Promise<'on' | 'off' | 'denied'>;
  filters: Filters;
  setFilters: (f: Filters) => void;
  followedGenres: Genre[];
  setFollowedGenres: (g: Genre[]) => void;
  session: Session | null;
  /** App colour theme: follows the selected genre, otherwise your first followed genre. */
  accent: Accent;
};

const AppContext = createContext<Ctx | null>(null);

const K = { fav: 'rd.favorites', alerts: 'rd.alerts', genres: 'rd.genres' };

export function AppProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<RaveEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [alerts, setAlerts] = useState<Record<string, string[]>>({});
  const [followedGenres, setFollowedGenresState] = useState<Genre[]>([]);
  const [filters, setFilters] = useState<Filters>({ genres: [], city: null, when: 'all', query: '' });
  const [session, setSession] = useState<Session | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEvents(await fetchEvents());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load raves');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load saved preferences
  useEffect(() => {
    (async () => {
      try {
        const [f, a, g] = await Promise.all([K.fav, K.alerts, K.genres].map((k) => AsyncStorage.getItem(k)));
        if (f) setFavorites(new Set(JSON.parse(f)));
        if (a) setAlerts(JSON.parse(a));
        if (g) setFollowedGenresState(JSON.parse(g));
      } catch {}
    })();
    refresh();
  }, [refresh]);

  // Track sign-in state and fetch favourites from the cloud
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) return;
    supabase
      .from('favorites')
      .select('event_id')
      .then(({ data }) => {
        if (!data) return;
        setFavorites((prev) => {
          const merged = new Set(prev);
          data.forEach((r: { event_id: string }) => merged.add(r.event_id));
          AsyncStorage.setItem(K.fav, JSON.stringify([...merged])).catch(() => {});
          return merged;
        });
      });
  }, [session]);

  const toggleFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => {
        const next = new Set(prev);
        const adding = !next.has(id);
        adding ? next.add(id) : next.delete(id);
        AsyncStorage.setItem(K.fav, JSON.stringify([...next])).catch(() => {});
        if (supabase && session && !id.startsWith('demo-')) {
          adding
            ? supabase.from('favorites').insert({ event_id: id, user_id: session.user.id }).then(() => {})
            : supabase.from('favorites').delete().eq('event_id', id).then(() => {});
        }
        return next;
      });
    },
    [session],
  );

  const toggleAlert = useCallback(
    async (e: RaveEvent) => {
      const existing = alerts[e.id];
      if (existing) {
        await cancelAlerts(existing);
        const { [e.id]: _, ...rest } = alerts;
        setAlerts(rest);
        AsyncStorage.setItem(K.alerts, JSON.stringify(rest)).catch(() => {});
        return 'off' as const;
      }
      const ids = await schedulePresaleAlert(e);
      if (!ids) return 'denied' as const;
      const next = { ...alerts, [e.id]: ids };
      setAlerts(next);
      AsyncStorage.setItem(K.alerts, JSON.stringify(next)).catch(() => {});
      return 'on' as const;
    },
    [alerts],
  );

  const setFollowedGenres = useCallback((g: Genre[]) => {
    setFollowedGenresState(g);
    AsyncStorage.setItem(K.genres, JSON.stringify(g)).catch(() => {});
  }, []);

  const accent = useMemo(() => accentFor(filters.genres[0] ?? followedGenres[0]), [filters.genres, followedGenres]);

  const value = useMemo(
    () => ({
      events, loading, error, refresh, favorites, toggleFavorite, alerts, toggleAlert,
      filters, setFilters, followedGenres, setFollowedGenres, session, accent,
    }),
    [events, loading, error, refresh, favorites, toggleFavorite, alerts, toggleAlert, filters, followedGenres, setFollowedGenres, session, accent],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp used outside AppProvider');
  return ctx;
}
