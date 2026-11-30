import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fetchEvents } from './api';
import { getUserLocation, type UserLocation } from './location';
import { accentFor, type Accent } from './theme';
import type { Filters, RaveEvent } from './types';

type Ctx = {
  events: RaveEvent[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  filters: Filters;
  setFilters: (f: Filters) => void;
  location: UserLocation | null;
  locationState: 'pending' | 'granted' | 'denied';
  retryLocation: () => void;
  /** App colour theme: follows the first selected genre. */
  accent: Accent;
};

const AppContext = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<RaveEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>({ genres: [], radiusKm: 50, sort: 'distance', when: 'all' });
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [locationState, setLocationState] = useState<Ctx['locationState']>('pending');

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

  const retryLocation = useCallback(() => {
    setLocationState('pending');
    getUserLocation()
      .then((loc) => {
        setLocation(loc);
        setLocationState(loc ? 'granted' : 'denied');
      })
      .catch(() => setLocationState('denied'));
  }, []);

  useEffect(() => {
    refresh();
    retryLocation();
  }, [refresh, retryLocation]);

  const accent = useMemo(() => accentFor(filters.genres[0]), [filters.genres]);

  const value = useMemo(
    () => ({ events, loading, error, refresh, filters, setFilters, location, locationState, retryLocation, accent }),
    [events, loading, error, refresh, filters, location, locationState, retryLocation, accent],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp used outside AppProvider');
  return ctx;
}
