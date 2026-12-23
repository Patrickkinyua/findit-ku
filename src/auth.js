import React, { useState } from 'react';
import { View, Image, Pressable } from 'react-native';
import { Screen, T, Card, Row, Btn, Field, Chips, useT } from './ui';
import { Enter, Float, Dot } from './motion';
import { sb, must } from './supabase';
import { toast } from './toast';

const slides = [
  [require('../assets/onboard1.png'), 'Find Lost Items Across KU', 'Misplaced your laptop, student ID, or keys? Browse real-time reports from Post-Modern Library, Nyayo Hostels, and the Amphitheatre.'],
  [require('../assets/onboard2.png'), 'Instant Match Alerts', 'Get notified the moment a student reports an item matching yours, or when someone submits a verified claim on your post.'],
  [require('../assets/onboard3.png'), 'Verified Student Handoffs', 'Every report is tied to a verified KU student profile. View reporter details, call or email directly, and meet safely at campus security desks.']];
export function Onboarding({ navigation: nav }) {
  const t = useT(), [i, set] = useState(0), [img, h, p] = slides[i];
  return <Screen nav={nav} brand={!i} title={i ? '' : 'FindIt KU'} right={<Pressable onPress={() => nav.replace('SignIn')}><T v="labelL">Skip</T></Pressable>}>
    <View style={{ flex:1, justifyContent:'center', gap:16 }}>
      <Enter key={i} style={{ gap:16 }}>
      <Float><View style={{ borderRadius:24, boxShadow:t.raised }}><Image source={img} style={{ width:'100%', height:256, borderRadius:24 }} /></View></Float>
      <T v="h1" style={{ textAlign:'center' }}>{h}</T><T v="bodyL" style={{ textAlign:'center' }}>{p}</T>
      </Enter>
    </View>
    <Row style={{ justifyContent:'center' }}>{slides.map((_, k) => <Dot key={k} active={k === i} color={t.pri} idle={t.sub + '55'} />)}</Row>
    <Btn title={i < 2 ? 'Next' : 'Get Started'} icon={i < 2 ? 'arrow-forward' : null} onPress={() => i < 2 ? set(i + 1) : nav.replace('SignIn')} />
  </Screen>;
}

function useForm(init) { const [f, set] = useState(init); return [f, k => ({ value: f[k], onChangeText: v => set(x => ({ ...x, [k]: v })) })]; }
function Password(props) { const [show, set] = useState(false); return <Field label="Password" icon="lock-outline" secureTextEntry={!show} right={<Btn small on={false} icon={show ? 'visibility-off' : 'visibility'} onPress={() => set(!show)} />} {...props} />; }
const email = { label:'KU Student Email', icon:'mail-outline', placeholder:'name@students.ku.ac.ke', keyboardType:'email-address', autoCapitalize:'none' };

function SignUp({ campusPicker }) {
  const [f, bind] = useForm({ full_name:'', reg_no:'', phone:'', email:'', password:'' }), [campus, setCampus] = useState('Main (Kahawa)');
  const go = async () => {
    const { email: e, password, ...meta } = f;
    if (Object.values(f).some(v => !v.trim())) throw Error('Fill in every field.');
    const { session } = must(await sb.auth.signUp({ email: e.trim(), password, options: { data: { ...meta, campus } } }));
    if (!session) toast('Check your email to confirm your address, then sign in.');
  };
  return <Card>
    <Field label="Full Name" placeholder="e.g. Brian Mwangi" {...bind('full_name')} />
    <Field label={campusPicker ? 'KU Reg No.' : 'KU Registration Number'} placeholder="E35/4102/2023" {...bind('reg_no')} />
    {campusPicker && <><T v="label">Campus</T><Chips items={['Main (Kahawa)','Parklands','Ruiru','Mombasa']} value={campus} onChange={setCampus} /></>}
    <Field {...email} {...bind('email')} />
    <Field label="Phone Number" icon="call" placeholder="+254 712 345 678" keyboardType="phone-pad" {...bind('phone')} />
    <Password placeholder="Create a strong password" {...bind('password')} />
    <Btn title="Create Student Account" onPress={go} />
  </Card>;
}
export function SignIn({ navigation: nav }) {
  const [tab, setTab] = useState('in'), [f, bind] = useForm({ email:'', password:'' });
  return <Screen nav={nav} brand title="FindIt KU" sub="Kenyatta University">
    <View style={{ flex:1, justifyContent:'center', gap:16 }}>
      <T v="h1">Campus Lost & Found</T><T>Sign in with your KU student account to report lost items or reconnect with finders.</T>
      <Chips items={[['in','Sign In'],['up','Create Account']]} value={tab} onChange={k => k === 'up' ? nav.navigate('CreateAccount') : setTab(k)} />
      <Card>
        <Field {...email} {...bind('email')} /><Password placeholder="Enter your password" {...bind('password')} />
        <Btn small on={false} title="Forgot password?" onPress={async () => { if (!f.email) throw Error('Enter your email first.'); must(await sb.auth.resetPasswordForEmail(f.email.trim())); toast('Reset link sent. Check your inbox.'); }} />
        <Btn title="Sign In to FindIt" onPress={async () => must(await sb.auth.signInWithPassword({ email: f.email.trim(), password: f.password }))} />
      </Card>
    </View>
    <T style={{ textAlign:'center' }}>Verified for Kenyatta University Main & Parklands Campuses</T>
  </Screen>;
}
export const CreateAccount = ({ navigation: nav }) => <Screen nav={nav} brand title="FindIt KU" sub="Kenyatta University">
  <T v="h1">Create Account</T><T>Join FindIt KU with your verified Kenyatta University student details.</T>
  <SignUp campusPicker />
  <Row style={{ justifyContent:'center' }}><T>Already have an account?</T><Pressable onPress={() => nav.goBack()}><T v="labelL">Sign In</T></Pressable></Row>
</Screen>;
