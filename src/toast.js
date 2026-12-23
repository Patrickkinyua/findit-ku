import React, { useEffect, useState } from 'react';
import { Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Enter } from './motion';

let show = () => {};
export const toast = (text, bad) => show({ text, bad, id: Date.now() });
export function oops(e) {
  const m = e?.message || '';
  if (/network|fetch failed|failed to fetch/i.test(m)) return toast('No internet connection. Check your network and try again.', true);
  if (/invalid login/i.test(m)) return toast('Wrong email or password.', true);
  if (/database error saving/i.test(m)) return toast('Could not create your account. Use your KU student email.', true);
  if (e?.code && e.code !== 'P0001' && !e.__isAuthError) { console.warn(m); return toast('Something went wrong. Please try again.', true); }
  toast(m || 'Something went wrong. Please try again.', true);
}
export function Toast() {
  const [t, set] = useState(), top = useSafeAreaInsets().top;
  useEffect(() => { show = set; }, []);
  useEffect(() => { if (!t) return; const id = setTimeout(() => set(), 3500); return () => clearTimeout(id); }, [t]);
  if (!t) return null;
  return <Enter key={t.id} style={{ position:'absolute', top: top + 8, left:20, right:20 }}>
    <Pressable accessibilityRole="alert" onPress={() => set()} style={{ padding:16, borderRadius:16, backgroundColor: t.bad ? '#B91C1C' : '#15803D', elevation:8 }}>
      <Text style={{ color:'#fff', fontFamily:'Alata_400Regular', fontSize:14 }}>{t.text}</Text>
    </Pressable></Enter>;
}
