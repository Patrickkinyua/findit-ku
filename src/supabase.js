import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as Picker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { decode } from 'base64-arraybuffer';
export const sb = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, { auth: { storage: AsyncStorage, persistSession: true, detectSessionInUrl: false } });
export const must = ({ data, error }) => { if (error) throw error; return data; };
export const pick = async camera => {
  if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) throw new Error('Allow camera access in your phone settings to take a photo.');
  return (await Picker[camera ? 'launchCameraAsync' : 'launchImageLibraryAsync']({ quality: 1 })).assets?.[0];
};
export async function upload(a) {
  const { data: { user } } = await sb.auth.getUser();
  const image = ImageManipulator.manipulate(a.uri);
  if (a.width > 1200) image.resize({ width: 1200 });
  const { base64 } = await (await image.renderAsync()).saveAsync({ compress: 0.6, format: SaveFormat.JPEG, base64: true });
  if (!base64) throw new Error('Could not read that photo');
  const path = `${user.id}/${Date.now()}.jpg`;
  must(await sb.storage.from('photos').upload(path, decode(base64), { contentType: 'image/jpeg' }));
  return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
}
export async function removePhoto(url) {
  const path = url?.split('/photos/')[1];
  if (path) must(await sb.storage.from('photos').remove([path]));
}
export async function pickMany(limit) {
  return (await Picker.launchImageLibraryAsync({ quality: 1, allowsMultipleSelection: true, selectionLimit: limit })).assets || [];
}
