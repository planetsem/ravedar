import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';

// The package's class typings don't line up with React 19's JSX types; same component, explicit props.
const Web = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebView> }>;
import { fmtDate, fmtTime } from '../lib/api';
import { useApp } from '../lib/store';
import { colors, pairFor } from '../lib/theme';
import type { RaveEvent } from '../lib/types';

/**
 * Real map without a Google key: Leaflet + OpenStreetMap tiles (darkened with a CSS filter)
 * inside a WebView. Tapping "View rave" in a pin's popup opens the rave page.
 */
type Pin = { id: string; lat: number; lng: number; title: string; when: string; where: string; a: string; b: string };

const html = `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html,body,#map{margin:0;height:100%;background:${colors.bg}}
  .leaflet-popup-content-wrapper,.leaflet-popup-tip{background:${colors.surface2};color:${colors.text};border:1px solid #2a2638}
  .leaflet-popup-content{margin:10px 12px;font:13px/1.35 system-ui,sans-serif}
  .t{font-weight:700;font-size:15px;margin-bottom:2px}
  .m{color:#8a84a3;font-size:12px}
  .go{display:inline-block;margin-top:6px;color:${colors.cyan};font-weight:600}
  /* OpenStreetMap's light tiles turned into a dark map */
  .leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.85) contrast(.9) saturate(.6)}
  .leaflet-control-attribution{background:rgba(7,6,11,.7)!important;color:#8a84a3}
  .leaflet-control-attribution a{color:#b9b3d1}
  .leaflet-bar a{background:${colors.surface2};color:${colors.text};border-color:#2a2638}
</style></head><body><div id="map"></div><script>
  var map = L.map('map', { zoomControl: false, attributionControl: true }).setView([52.15, 5.3], 7);
  map.setMinZoom(6);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  var layer = L.layerGroup().addTo(map), me = null, fitted = false;
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  window.setPins = function(pins, user){
    layer.clearLayers();
    // Several raves at one venue: spread them a little so every pin can be tapped
    var seen = {};
    pins.forEach(function(p){
      var k = p.lat.toFixed(4)+','+p.lng.toFixed(4), n = seen[k] = (seen[k]||0)+1;
      var lat = p.lat + (n>1 ? Math.sin(n)*0.0006*n : 0), lng = p.lng + (n>1 ? Math.cos(n)*0.0009*n : 0);
      L.circleMarker([lat,lng], { radius: 9, color: p.b, weight: 3, fillColor: p.a, fillOpacity: 1 })
        .bindPopup('<div class="t">'+esc(p.title)+'</div><div class="m">'+esc(p.when)+'</div><div class="m">'+esc(p.where)+'</div><a class="go" href="#" data-id="'+esc(p.id)+'">View rave &rarr;</a>', { autoPanPaddingTopLeft: [20, 190] })
        .addTo(layer);
    });
    if (user) {
      if (me) me.remove();
      me = L.circleMarker([user.lat,user.lng], { radius: 7, color: '#fff', weight: 3, fillColor: '#3aa0ff', fillOpacity: 1 }).addTo(map).bindPopup('You are here');
    }
    if (!fitted) {
      fitted = true;
      var NL = [[50.75, 3.36], [53.55, 7.23]];
      var inNl = function(lat, lng){ return lat > 50.7 && lat < 53.7 && lng > 3.2 && lng < 7.3; };
      if (user && inNl(user.lat, user.lng)) map.setView([user.lat,user.lng], 10);
      else map.fitBounds(NL, { padding: [10,10] });
    }
  };
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a.go');
    if (a) { e.preventDefault(); window.ReactNativeWebView.postMessage(a.getAttribute('data-id')); }
  });
  window.ReactNativeWebView.postMessage('__ready__');
</script></body></html>`;

export function RaveMap({ events }: { events: RaveEvent[] }) {
  const ref = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  // If Android kills the map's WebView process, rebuild the map instead of letting the app crash
  const [generation, setGeneration] = useState(0);
  const { location } = useApp();

  const pins = useMemo<Pin[]>(
    () =>
      events
        .filter((e) => e.lat != null && e.lng != null)
        .map((e) => {
          const [a, b] = pairFor(e.genres[0]);
          return {
            id: e.id,
            lat: e.lat!,
            lng: e.lng!,
            title: e.title,
            when: `${fmtDate(e.starts_at)} · ${fmtTime(e.starts_at)}`,
            where: [e.venue, e.city].filter(Boolean).join(', '),
            a,
            b,
          };
        }),
    [events],
  );

  useEffect(() => {
    if (!ready) return;
    const user = location ? { lat: location.lat, lng: location.lng } : null;
    ref.current?.injectJavaScript(`window.setPins(${JSON.stringify(pins)}, ${JSON.stringify(user)}); true;`);
  }, [ready, pins, location]);

  const onMessage = (e: WebViewMessageEvent) => {
    const msg = e.nativeEvent.data;
    if (msg === '__ready__') setReady(true);
    else router.push(`/event/${encodeURIComponent(msg)}`);
  };

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
      <Web
        key={generation}
        ref={ref}
        source={{ html, baseUrl: 'https://ravedar.local/' }}
        originWhitelist={['*']}
        onMessage={onMessage}
        style={{ flex: 1, backgroundColor: colors.bg }}
        setSupportMultipleWindows={false}
        overScrollMode="never"
        onRenderProcessGone={() => {
          setReady(false);
          setGeneration((g) => g + 1);
        }}
      />
    </View>
  );
}
