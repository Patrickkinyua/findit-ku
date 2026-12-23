import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as Picker from 'expo-image-picker';
export const sb = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, { auth: { storage: AsyncStorage, persistSession: true, detectSessionInUrl: false } });
export const must = ({ data, error }) => { if (error) throw error; return data; };
export const pick = async () => (await Picker.launchImageLibraryAsync({ quality: 0.7 })).assets?.[0];
export async function upload(a) {
  const { data: { user } } = await sb.auth.getUser();
  const type = a.mimeType || 'image/jpeg';
  const path = `${user.id}/${Date.now()}.${type.split('/')[1]}`;
  const body = await (await fetch(a.uri)).arrayBuffer();
  must(await sb.storage.from('photos').upload(path, body, { contentType: type }));
  return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
}
