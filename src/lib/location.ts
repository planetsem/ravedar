import * as Location from 'expo-location';
import type { Coords } from './types';

export type UserLocation = Coords & { label: string };

/** Asks for permission and returns the user's rough position, or null if not allowed. */
export async function getUserLocation(): Promise<UserLocation | null> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;

  const pos =
    (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };

  let label = 'your location';
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude: coords.lat, longitude: coords.lng });
    label = place?.city ?? place?.subregion ?? label;
  } catch {
    /* label stays generic */
  }
  return { ...coords, label };
}

/** Distance in km between two points (haversine). */
export function distanceKm(a: Coords, b: Coords): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const fmtDistance = (km: number) => (km < 1 ? '<1 km' : `${Math.round(km)} km`);
