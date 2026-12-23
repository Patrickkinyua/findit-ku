import React, { useEffect, useState } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { registerPush, onPushTap } from './src/push';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { InstrumentSans_600SemiBold, InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans';
import { Alata_400Regular } from '@expo-google-fonts/alata';
import { SplineSansMono_500Medium } from '@expo-google-fonts/spline-sans-mono';
import { Theme, useT } from './src/ui';
import { Toast } from './src/toast';
import { sb } from './src/supabase';
import * as A from './src/auth';
import * as I from './src/items';
import * as C from './src/account';

const S = createNativeStackNavigator();
const navRef = createNavigationContainerRef();
export default function App() {
  const [fonts] = useFonts({ InstrumentSans_600SemiBold, InstrumentSans_700Bold, Alata_400Regular, SplineSansMono_500Medium });
  const [session, set] = useState();
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => set(data.session));
    const { data } = sb.auth.onAuthStateChange((_, s) => set(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (!fonts || session === undefined) return null;
  const screens = session ? { History:I.History, Details:I.Details, Claim:I.Claim, Report:I.Report, MyReports:C.MyReports, Alerts:C.Alerts, Profile:C.Profile } : { Onboarding:A.Onboarding, SignIn:A.SignIn, CreateAccount:A.CreateAccount };
  return <SafeAreaProvider><Theme><Nav screens={screens} /><Toast /></Theme></SafeAreaProvider>;
}

function Nav({ screens }) {
  const t = useT(), signedIn = !!screens.History;
  useEffect(() => {
    if (!signedIn) return;
    registerPush();
    const tap = onPushTap(() => navRef.isReady() && navRef.navigate('Alerts'));
    return () => tap?.remove();
  }, [signedIn]);
  return <NavigationContainer ref={navRef}><S.Navigator screenOptions={{ headerShown:false, animation:'slide_from_right', contentStyle:{ backgroundColor:t.bg } }}>
    {Object.entries(screens).map(([name, c]) => <S.Screen key={name} name={name} component={c} options={['History','Report','Profile'].includes(name) ? { animation:'fade', animationDuration:150 } : undefined} />)}
  </S.Navigator></NavigationContainer>;
}
