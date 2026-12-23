import React, { useEffect, useRef, useState } from 'react';
import { View, Pressable, Animated } from 'react-native';
import { T, Card, Row, Icon, useT, useLoad, Skeleton } from './ui';
import { sb, must } from './supabase';

async function fetchStats() {
  const uid = (await sb.auth.getUser()).data.user.id;
  const items = must(await sb.from('items').select('id, type, status').eq('user_id', uid));
  const claims = must(await sb.from('claims').select('id').eq('claimant_id', uid)).length;
  const likes = items.length ? (await sb.from('likes').select('*', { count:'exact', head:true }).in('item_id', items.map(i => i.id))).count || 0 : 0;
  const back = items.filter(i => i.status === 'reunited');
  return { total: items.length, reunited: back.length, returned: back.filter(i => i.type === 'found').length, claims, likes };
}

function useAnimated(to) {
  const a = useRef(new Animated.Value(0)).current, [v, set] = useState(0);
  useEffect(() => {
    const id = a.addListener(({ value }) => set(value));
    Animated.timing(a, { toValue:to, duration:900, useNativeDriver:false }).start();
    return () => a.removeListener(id);
  }, [to]);
  return v;
}
function Tile({ icon, color, value, label, onPress }) {
  const n = useAnimated(value);
  return <Pressable accessibilityLabel={`${value} ${label}`} onPress={onPress} style={{ width:'46%', flexGrow:1 }}>
    <Card style={{ gap:8 }}>
      <View style={{ width:40, height:40, borderRadius:14, backgroundColor:color + '22', alignItems:'center', justifyContent:'center' }}><Icon n={icon} c={color} /></View>
      <T v="h1">{Math.round(n)}</T><T v="label">{label}</T>
    </Card></Pressable>;
}
function Progress({ reunited, total, returned }) {
  const t = useT(), pct = total ? reunited / total * 100 : 0, w = useAnimated(pct);
  const [level, next] = returned >= 5 ? ['Campus Hero', null] : returned >= 1 ? ['Helper', 5] : ['Newcomer', 1];
  return <Card>
    <Row><Icon n="emoji-events" s={28} c="#F59E0B" /><View style={{ flex:1 }}><T v="title">{level}</T>
      <T>{next ? `Return ${next - returned} more found item${next - returned > 1 ? 's' : ''} to level up` : 'Top level reached'}</T></View></Row>
    <Row><T v="label" style={{ flex:1 }}>Your reports reunited</T><T v="mono">{Math.round(w)}%</T></Row>
    <View style={{ height:12, borderRadius:6, boxShadow:t.inset }}><View style={{ height:12, borderRadius:6, width:`${w}%`, backgroundColor:t.pri }} /></View>
  </Card>;
}
export function Stats({ nav }) {
  const t = useT(), [s] = useLoad(fetchStats);
  if (!s) return <Skeleton n={1} />;
  const mine = view => () => nav.navigate('MyReports', { view });
  return <>
    <Progress {...s} />
    <Row style={{ flexWrap:'wrap', gap:12 }}>
      <Tile icon="campaign" color={t.d ? '#60A5FA' : '#1D4ED8'} value={s.total} label="Reports" onPress={mine('reports')} />
      <Tile icon="handshake" color="#0D9488" value={s.reunited} label="Reunited" onPress={mine('reports')} />
      <Tile icon="verified-user" color="#D97706" value={s.claims} label="Claims made" onPress={mine('claims')} />
      <Tile icon="favorite" color="#E11D48" value={s.likes} label="Likes received" onPress={mine('reports')} />
    </Row>
  </>;
}
