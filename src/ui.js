import React, { createContext, useContext, useState, useCallback } from 'react';
import { View, Image, Text, TextInput, Pressable, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Animated, RefreshControl, ActivityIndicator, StatusBar, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { oops } from './toast';
import { useEnter, Pop } from './motion';
const Tap = Animated.createAnimatedComponent(Pressable);
const inset = 'inset 3px 3px 6px rgba(0,0,0,0.2), inset -2px -2px 6px rgba(255,255,255,0.2)';
function usePress() {
  const [down, set] = useState(false), scale = React.useRef(new Animated.Value(1)).current;
  const to = (v, d) => { set(d); Animated.spring(scale, { toValue:v, friction:3, tension:160, useNativeDriver:true }).start(); };
  return [down, scale, { onPressIn: () => to(0.92, true), onPressOut: () => to(1, false) }];
}

const light = { bg:'#E6EBF2', fg:'#1A202C', sub:'#4A5568', pri:'#1D4ED8', on:'#FFFFFF', pc:'#DBEAFE', opc:'#1E3A8A', sec:'#0F766E',
  raised:'-6px -6px 14px rgba(255,255,255,0.85), 6px 6px 14px rgba(186,197,214,0.75)', sm:'-4px -4px 8px rgba(255,255,255,0.85), 4px 4px 8px rgba(186,197,214,0.75)',
  inset:'inset 4px 4px 8px rgba(186,197,214,0.85), inset -4px -4px 8px rgba(255,255,255,0.9)', glow:'-4px -4px 10px rgba(255,255,255,0.6), 5px 5px 12px rgba(29,78,216,0.35)' };
const dark = { bg:'#1E232B', fg:'#EDF2F7', sub:'#A0AEC0', pri:'#60A5FA', on:'#0F172A', pc:'#1E3A8A', opc:'#DBEAFE', sec:'#5EEAD4',
  raised:'-5px -5px 12px rgba(46,54,66,0.7), 6px 6px 14px rgba(14,17,22,0.85)', sm:'-3px -3px 8px rgba(46,54,66,0.7), 4px 4px 8px rgba(14,17,22,0.85)',
  inset:'inset 4px 4px 8px rgba(14,17,22,0.9), inset -3px -3px 8px rgba(46,54,66,0.65)', glow:'-4px -4px 10px rgba(46,54,66,0.5), 5px 5px 12px rgba(0,0,0,0.6)' };
const Ctx = createContext();
export const useT = () => useContext(Ctx);
export function Theme({ children }) {
  const system = useColorScheme(), [pref, set] = useState(null);
  React.useEffect(() => { AsyncStorage.getItem('theme').then(set).catch(() => {}); }, []);
  const d = (pref || system) === 'dark';
  const flip = () => { const next = d ? 'light' : 'dark'; set(next); AsyncStorage.setItem('theme', next).catch(() => {}); };
  return <Ctx.Provider value={{ ...(d ? dark : light), d, flip }}><StatusBar barStyle={d ? 'light-content' : 'dark-content'} />{children}</Ctx.Provider>;
}

const types = { h1:[24,30,'700'], h2:[20,26,'600'], title:[16,22,'600'], body:[14,20,'400'], bodyL:[16,24,'400'], label:[12,16,'600'], labelL:[14,18,'600'], mono:[12,16,'500'] };
export function T({ v='body', c, style, ...p }) {
  const t = useT(), [fontSize, lineHeight, w] = types[v];
  const fontFamily = v === 'mono' ? 'SplineSansMono_500Medium' : w === '400' ? 'Alata_400Regular' : `InstrumentSans_${w}${w === '700' ? 'Bold' : 'SemiBold'}`;
  return <Text style={[{ fontSize, lineHeight, fontFamily, color: c || (v.startsWith('body') ? t.sub : t.fg) }, style]} {...p} />;
}
export const Icon = ({ n, s=20, c }) => { const t = useT(); return <MaterialIcons name={n} size={s} color={c || t.fg} />; };
export const Card = ({ style, delay, ...p }) => { const t = useT(), enter = useEnter(delay); return <Animated.View style={[{ backgroundColor:t.bg, borderRadius:24, padding:16, gap:12, boxShadow:t.raised }, style, enter]} {...p} />; };
export const Row = ({ style, ...p }) => <View style={[{ flexDirection:'row', alignItems:'center', gap:8 }, style]} {...p} />;

export function Btn({ title, icon, onPress, on=true, small, color, style, busyTitle }) {
  const t = useT(), [busy, setBusy] = useState(false), c = color || (on ? t.on : t.fg), [down, scale, handlers] = usePress();
  const press = async () => { setBusy(true); try { await onPress?.(); } catch (e) { oops(e); } finally { setBusy(false); } };
  return <Tap accessibilityRole="button" disabled={busy} onPress={press} {...handlers} style={[{ minHeight: small ? 36 : 48, paddingHorizontal:16, borderRadius:999, flexDirection:'row', gap:8, alignItems:'center', justifyContent:'center', backgroundColor: on ? t.pri : t.bg, boxShadow: down ? inset : on ? t.glow : t.sm, opacity: busy ? 0.6 : 1, transform:[{ scale }] }, style]}>
    {busy && busyTitle ? <ActivityIndicator size="small" color={c} /> : icon && <Icon n={icon} s={18} c={c} />}{busy && busyTitle ? <T v="labelL" c={c}>{busyTitle}</T> : title ? <T v={small ? 'label' : 'labelL'} c={c}>{title}</T> : null}
  </Tap>;
}
export const Round = ({ n, onPress, label, dot }) => {
  const t = useT(), [down, scale, handlers] = usePress();
  return <Tap accessibilityLabel={label || n} onPress={onPress} {...handlers} style={{ width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center', backgroundColor:t.bg, boxShadow: down ? inset : t.sm, transform:[{ scale }] }}><Pop key={n}><Icon n={n} /></Pop>{dot && <View style={{ position:'absolute', top:9, right:9, width:10, height:10, borderRadius:5, backgroundColor:'#E11D48' }} />}</Tap>;
};
export function Field({ label, icon, right, area, ...p }) {
  const t = useT();
  return <View style={{ gap:4 }}>{label && <T v="label">{label}</T>}
    <Row style={{ minHeight: area ? 96 : 48, borderRadius: area ? 16 : 999, paddingHorizontal:16, boxShadow:t.inset, alignItems: area ? 'flex-start' : 'center' }}>
      {icon && <Icon n={icon} c={t.sub} />}
      <TextInput multiline={area} placeholderTextColor={t.sub} style={{ flex:1, color:t.fg, fontFamily:'Alata_400Regular', fontSize:14, paddingVertical:12, textAlignVertical: area ? 'top' : 'center' }} {...p} />{right}
    </Row></View>;
}
export const Chips = ({ items, value, onChange }) => <Row style={{ flexWrap:'wrap', gap:8 }}>{items.map(x => { const [k, l] = Array.isArray(x) ? x : [x, x]; return <Btn key={k} small title={l} on={k === value} onPress={() => onChange(k)} />; })}</Row>;
export const Badge = ({ kind }) => {
  const t = useT(), bg = { lost:'#B91C1C', found:'#15803D', reunited:t.sec, verify:'#B45309' }[kind];
  return <View style={{ paddingHorizontal:12, paddingVertical:4, borderRadius:999, backgroundColor:bg }}><T v="label" c={kind === 'reunited' ? t.on : '#fff'}>{kind[0].toUpperCase() + kind.slice(1)}</T></View>;
};
export const Avatar = ({ name='', uri, s=36 }) => { const t = useT(); if (uri) return <Image source={{ uri }} style={{ width:s, height:s, borderRadius:s/2 }} />; return <View style={{ width:s, height:s, borderRadius:s/2, backgroundColor:t.pc, alignItems:'center', justifyContent:'center', boxShadow:t.sm }}><T v={s > 50 ? 'h2' : 'label'} c={t.opc}>{name.split(' ').map(w => w[0]).slice(0, 2).join('')}</T></View>; };

export function Screen({ title, sub, brand, back, nav, tab, right, onRefresh, children }) {
  const t = useT(), [pulling, setPulling] = useState(false);
  const refresh = async () => { setPulling(true); await onRefresh(); setPulling(false); };
  const go = k => {
    const state = nav.getState();
    if (state.routes[state.index].name === k) return;
    if (k === 'History') nav.popTo(k); else if (state.index === 0) nav.navigate(k); else nav.replace(k);
  };
  return <SafeAreaView style={{ flex:1, backgroundColor:t.bg }}><KeyboardAvoidingView style={{ flex:1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" refreshControl={onRefresh ? <RefreshControl refreshing={pulling} onRefresh={refresh} colors={[t.pri]} tintColor={t.pri} /> : undefined} contentContainerStyle={{ flexGrow:1, padding:20, gap:16 }}>
      <Row style={{ gap:12 }}>
        {back && <Round n="arrow-back" onPress={() => nav.goBack()} />}
        {brand && <View style={{ width:40, height:40, borderRadius:20, backgroundColor:t.pri, alignItems:'center', justifyContent:'center', boxShadow:t.glow }}><Icon n="travel-explore" c={t.on} /></View>}
        <View style={{ flex:1 }}>{title && <T v="h2">{title}</T>}{sub && <T v="label" c={t.sub}>{sub}</T>}</View>
        {right}<Round n={t.d ? 'light-mode' : 'dark-mode'} onPress={t.flip} label="Toggle theme" />
      </Row>{children}
    </ScrollView>
    {tab && <Row style={{ margin:16, padding:8, borderRadius:999, boxShadow:t.raised, justifyContent:'space-between' }}>{[['History','history'],['Report','add-circle-outline'],['Profile','person-outline']].map(([k, i]) => <Btn key={k} small title={k} icon={i} on={k === tab} onPress={() => go(k)} />)}</Row>}
  </KeyboardAvoidingView></SafeAreaView>;
}
export function useLoad(fn) {
  const [data, set] = useState();
  const load = useCallback(() => fn().then(set).catch(oops), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return [data, load];
}
export const ago = d => { const m = (Date.now() - new Date(d)) / 60000; return m < 60 ? `${Math.floor(m)}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`; };
export const ref = i => `#KU-LF-${String(i.ref).padStart(4, '0')}`;
export function Skeleton({ n = 3 }) {
  const t = useT(), a = React.useRef(new Animated.Value(0.4)).current;
  React.useEffect(() => {
    const step = v => Animated.timing(a, { toValue:v, duration:700, useNativeDriver:true });
    const loop = Animated.loop(Animated.sequence([step(1), step(0.4)])); loop.start(); return () => loop.stop();
  }, []);
  const bar = w => <View style={{ height:14, width:w, borderRadius:7, backgroundColor:t.sub + '30' }} />;
  return <Animated.View accessibilityLabel="Loading" style={{ gap:16, opacity:a }}>{Array.from({ length:n }, (_, i) => <View key={i} style={{ padding:16, gap:12, borderRadius:24, boxShadow:t.raised }}>{bar('60%')}{bar('90%')}{bar('40%')}</View>)}</Animated.View>;
}
