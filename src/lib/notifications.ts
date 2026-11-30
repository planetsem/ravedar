import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { RaveEvent } from './types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const alertsSupported = Platform.OS !== 'web';

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Schedules two notifications: 15 minutes before the presale and at the moment it opens.
 * Returns the notification ids so they can be cancelled later.
 */
export async function schedulePresaleAlert(e: RaveEvent): Promise<string[] | null> {
  if (!alertsSupported || !e.presale_at) return null;
  if (!(await ensurePermission())) return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('presale', {
      name: 'Presale alerts',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#FF2BD6',
      vibrationPattern: [0, 200, 100, 200],
    });
  }

  const opensAt = new Date(e.presale_at).getTime();
  const moments = [
    { at: opensAt - 15 * 60_000, title: `⚡ In 15 min: ${e.title} presale`, body: 'Get ready, tickets go live soon.' },
    { at: opensAt, title: `🔥 ${e.title} presale is OPEN`, body: `${e.venue}, ${e.city}. Tap to grab tickets.` },
  ].filter((m) => m.at > Date.now() + 5_000);

  const ids: string[] = [];
  for (const m of moments) {
    ids.push(
      await Notifications.scheduleNotificationAsync({
        content: { title: m.title, body: m.body, data: { eventId: e.id }, sound: true },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(m.at),
          channelId: Platform.OS === 'android' ? 'presale' : undefined,
        },
      }),
    );
  }
  return ids;
}

export async function cancelAlerts(ids: string[]) {
  if (!alertsSupported) return;
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
}
