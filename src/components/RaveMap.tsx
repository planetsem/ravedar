import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Callout, Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { fmtDate } from '../lib/api';
import { colors, pairFor } from '../lib/theme';
import type { RaveEvent } from '../lib/types';
import { RaveMapFallback } from './RaveMapFallback';
import { Txt } from './ui';

// Google Maps crashes on Android without an API key; in that case we show our own map.
const hasAndroidMapsKey = Constants.expoConfig?.extra?.hasAndroidMapsKey === true;

const NL = { latitude: 52.15, longitude: 5.3, latitudeDelta: 3.4, longitudeDelta: 3.4 };

/** Dark map style (Google Maps on Android). On iOS we use Apple Maps in dark mode. */
const darkStyle = [
  { elementType: 'geometry', stylers: [{ color: '#0d0b14' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8a84a3' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#07060b' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1c1928' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#05040a' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
];

export function RaveMap({ events }: { events: RaveEvent[] }) {
  if (Platform.OS === 'android' && !hasAndroidMapsKey) return <RaveMapFallback events={events} />;
  return <NativeMap events={events} />;
}

function NativeMap({ events }: { events: RaveEvent[] }) {
  const ref = useRef<MapView>(null);
  const pins = events.filter((e) => e.lat != null && e.lng != null);

  return (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFill}
      provider={PROVIDER_DEFAULT}
      initialRegion={NL}
      customMapStyle={darkStyle}
      userInterfaceStyle="dark"
      showsUserLocation
      showsMyLocationButton
    >
      {pins.map((e) => {
        const [a, b] = pairFor(e.genres[0]);
        return (
          <Marker key={e.id} coordinate={{ latitude: e.lat!, longitude: e.lng! }} tracksViewChanges={false}>
            <View style={[styles.pin, { borderColor: b, backgroundColor: a }]} />
            <Callout onPress={() => router.push(`/event/${encodeURIComponent(e.id)}`)} tooltip>
              <View style={styles.callout}>
                <Txt weight="bold" size={15}>{e.title}</Txt>
                <Txt size={12} color={colors.muted}>{fmtDate(e.starts_at)} · {e.venue}</Txt>
                <Txt weight="medium" size={12} color={colors.cyan}>View rave →</Txt>
              </View>
            </Callout>
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  pin: { width: 22, height: 22, borderRadius: 11, borderWidth: 3 },
  callout: { backgroundColor: colors.surface2, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, minWidth: 200, gap: 2 },
});
