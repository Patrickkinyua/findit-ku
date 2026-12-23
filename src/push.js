import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { sb } from './supabase';

// Remote push does not work inside Expo Go, so the library is only loaded in real builds.
const Notifications = Constants.executionEnvironment === 'storeClient' ? null : require('expo-notifications');
let token;
Notifications?.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner:true, shouldShowList:true, shouldPlaySound:true, shouldSetBadge:false }) });

export async function registerPush() {
  if (!Notifications) return;
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name:'Alerts', importance: Notifications.AndroidImportance.HIGH });
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted) return;
    token = (await Notifications.getExpoPushTokenAsync({ projectId: Constants.expoConfig?.extra?.eas?.projectId })).data;
    await sb.rpc('save_push_token', { t: token });
  } catch (e) { console.warn('Push setup failed', e.message); }
}
export const forgetPush = async () => { if (token) await sb.from('push_tokens').delete().eq('token', token); };
export const onPushTap = open => Notifications?.addNotificationResponseReceivedListener(open);
