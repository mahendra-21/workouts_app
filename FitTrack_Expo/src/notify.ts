import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
let N: typeof import('expo-notifications') | null = null;
try { if (Platform.OS !== 'web') N = require('expo-notifications'); } catch { N = null; }
let inited = false;
export async function initNotifications() {
  if (!N || inited) return; inited = true;
  try {
    N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
    const p = await N.getPermissionsAsync();
    if (!p.granted && p.canAskAgain) await N.requestPermissionsAsync();
    if (Platform.OS === 'android') await N.setNotificationChannelAsync('timers', { name: 'Workout timers', importance: N.AndroidImportance.HIGH, vibrationPattern: [0, 250, 150, 250] });
  } catch { /* ignore */ }
}
/** Schedules a local notification so the rest timer still alerts you when the app is in the background. */
export async function scheduleRestEnd(seconds: number, title = 'Rest over', body = 'Time for your next set'): Promise<string | null> {
  if (!N || seconds < 3) return null;
  try { return await N.scheduleNotificationAsync({ content: { title, body, sound: true }, trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.round(seconds), channelId: 'timers' } as any }); } catch { return null; }
}
export async function cancelScheduled(id: string | null) { if (N && id) { try { await N.cancelScheduledNotificationAsync(id); } catch { /* ignore */ } } }
/** Daily reminder at a fixed local time (hour 0-23). Pass null to turn off. */
export async function setDailyReminder(hour: number | null, minute = 0) {
  if (!N) return;
  try {
    await N.cancelAllScheduledNotificationsAsync();
    if (hour == null) return;
    await initNotifications();
    await N.scheduleNotificationAsync({ content: { title: 'Time to train 💪', body: "Your workout is ready on the Today tab." }, trigger: { type: N.SchedulableTriggerInputTypes.DAILY, hour, minute } as any });
  } catch { /* ignore */ }
}
export const tick = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
export const buzz = () => { if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };
