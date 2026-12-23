import React, { useState, useEffect } from 'react';
import { View, Image, Alert, Pressable } from 'react-native';
import { Screen, T, Card, Row, Btn, Field, Chips, Badge, Avatar, Icon, useT, useLoad, ago, ref, Skeleton } from './ui';
import { toast, oops } from './toast';
import { forgetPush } from './push';
import { Stats } from './stats';
import { sb, must, pick, upload, removePhoto } from './supabase';

const uid = async () => (await sb.auth.getUser()).data.user.id;
const profile = async () => must(await sb.from('profiles').select().eq('id', await uid()).single());
function MyClaims({ nav }) {
  const [list] = useLoad(async () => must(await sb.from('claims').select('*, items(*, profiles(full_name)), claim_codes(code)').eq('claimant_id', await uid()).order('created_at', { ascending:false })));
  return <>{!list && <Skeleton />}{list && !list.length && <T>You have not claimed any items yet.</T>}
    {list?.map(c => {
      const state = c.items.status === 'reunited' && c.status === 'accepted' ? 'reunited' : c.status, code = [].concat(c.claim_codes)[0]?.code;
      return <Card key={c.id}>
        <T v="title">{c.items.title}</T><T>Reported by {c.items.profiles.full_name} · {ref(c.items)}</T><T>{c.point}, {c.pickup}</T>
        <T v="labelL">{{ pending:'Waiting for the reporter to accept', accepted:'Accepted. Show this code when you meet.', rejected:'Not accepted', reunited:'Reunited' }[state]}</T>
        {(state === 'pending' || state === 'accepted') && code && <T v="h1">{code.slice(0, 3)}-{code.slice(3)}</T>}
        <Btn small on={false} title="Reporter Details" onPress={() => nav.navigate('Details', { id:c.item_id })} />
      </Card>;
    })}</>;
}
export function MyReports({ navigation: nav, route }) {
  const t = useT(), [f, setF] = useState('all'), [view, setView] = useState(route.params?.view || 'reports');
  useEffect(() => { if (route.params?.view) setView(route.params.view); }, [route.params]);
  const [d, load] = useLoad(async () => ({ p: await profile(), items: must(await sb.from('items').select('*, claims(id,status)').eq('user_id', await uid()).order('created_at', { ascending:false })) }));
  const items = d?.items || [], n = s => items.filter(i => i.status === s).length;
  const remove = i => Alert.alert('Delete report?', i.title, [{ text:'Cancel' }, { text:'Delete', style:'destructive', onPress: async () => { try { must(await sb.from('items').delete().eq('id', i.id)); for (const url of i.image_urls?.length ? i.image_urls : [i.image_url]) await removePhoto(url); } catch (e) { oops(e); } load(); } }]);
  return <Screen nav={nav} onRefresh={view === 'reports' ? load : undefined} back tab="History" title={view === 'claims' ? 'My Claims' : 'My Reports'} sub={d && `${d.p.full_name} · ${d.p.reg_no}`}>
    <Chips items={[['reports','My Reports'],['claims','My Claims']]} value={view} onChange={setView} />
    {view === 'claims' ? <MyClaims nav={nav} /> : <>
    {!d && <Skeleton />}
    <Row style={{ gap:12 }}>{[[items.length,'Total',t.pri],[n('active'),'Active',t.fg],[n('reunited'),'Reunited',t.sec]].map(([v, l, c]) => <Card key={l} style={{ flex:1, alignItems:'center', gap:0, padding:12 }}><T v="h2" c={c}>{v}</T><T v="label">{l}</T></Card>)}</Row>
    <Chips items={[['all',`All (${items.length})`],['active','Active'],['reunited','Reunited']]} value={f} onChange={setF} />
    {items.filter(i => f === 'all' || i.status === f).map(i => <Card key={i.id}>
      <Row style={{ gap:12 }}>{i.image_url ? <Image source={{ uri:i.image_url }} style={{ width:72, height:72, borderRadius:16 }} /> : <Card style={{ width:72, height:72, borderRadius:16, alignItems:'center', justifyContent:'center' }}><Icon n="inventory-2" c={t.pri} /></Card>}
        <View style={{ flex:1 }}><T v="title">{i.title}</T><T>{i.location}</T><T v="mono">{ref(i)} · {ago(i.created_at)}</T></View><Badge kind={i.status === 'reunited' ? 'reunited' : i.type} /></Row>
      {i.status === 'active' && i.claims.some(c => c.status === 'pending') && <Btn small on={false} icon="verified-user" title={`${i.claims.filter(c => c.status === 'pending').length} claim pending review`} onPress={() => nav.navigate('Alerts')} />}
      <Row style={{ justifyContent:'space-between' }}>{i.status === 'active' ? <Btn small icon="check-circle-outline" title="Mark Reunited" onPress={async () => { must(await sb.from('items').update({ status:'reunited' }).eq('id', i.id)); await load(); }} /> : <Btn small on={false} title="View Log" onPress={() => nav.navigate('Details', { id:i.id })} />}
        <Btn small on={false} icon="delete-outline" color="#B91C1C" onPress={() => remove(i)} /></Row>
    </Card>)}
    {d && !items.length && <><T>No reports in this category yet.</T><Btn icon="add" title="Report an Item" onPress={() => nav.navigate('Report')} /></>}
    </>}
  </Screen>;
}
export function Alerts({ navigation: nav }) {
  const t = useT(), [f, setF] = useState('all'), [codes, setCodes] = useState({});
  const [data, load] = useLoad(async () => {
    const list = must(await sb.from('notifications').select().order('created_at', { ascending:false }));
    const ids = list.filter(a => a.kind === 'claim').map(a => a.claim_id);
    const claims = must(await sb.from('claims').select('id, status, items(status)').in('id', ids));
    return { list, claims: Object.fromEntries(claims.map(c => [c.id, c.items.status === 'reunited' ? 'closed' : c.status])) };
  });
  const list = data?.list || [];
  const decide = async (a, accept) => { must(await sb.rpc('decide_claim', { claim:a.claim_id, accept })); await read(a); };
  const read = a => sb.from('notifications').update({ read:true }).eq('id', a.id).then(load);
  return <Screen nav={nav} onRefresh={load} back tab="History" title="Alerts & Matches" sub={`${list.filter(a => !a.read).length} unread campus updates`}>
    <Chips items={[['all',`All (${list.length})`],['match','Matches'],['claim','Claims']]} value={f} onChange={setF} />
    {!data && <Skeleton />}
    {list.filter(a => f === 'all' || (a.kind === 'status' ? 'claim' : a.kind) === f).map(a => <Card key={a.id}>
      <Row style={{ gap:12 }}><Icon n={a.kind === 'match' ? 'auto-awesome' : 'verified-user'} c={t.pri} /><View style={{ flex:1 }}><T v="title">{a.title}</T><T v="mono">{ago(a.created_at)}</T></View>{!a.read && <View style={{ width:8, height:8, borderRadius:4, backgroundColor:t.pri }} />}</Row>
      <T>{a.body}</T>
      {a.kind === 'match' ? <Btn small style={{ alignSelf:'flex-end' }} title="Inspect Match" onPress={async () => { await read(a); nav.navigate('Details', { id:a.item_id }); }} />
      : a.kind === 'status' ? <Btn small style={{ alignSelf:'flex-end' }} on={false} color={t.pri} title="View My Claims" onPress={async () => { await read(a); nav.navigate('MyReports', { view:'claims' }); }} />
      : data.claims[a.claim_id] === 'pending' ? <Row style={{ justifyContent:'flex-end' }}><Btn small on={false} color="#B91C1C" title="Reject" onPress={() => decide(a, false)} /><Btn small title="Accept" onPress={() => decide(a, true)} /></Row>
      : data.claims[a.claim_id] === 'accepted' ? <><Field placeholder="Enter their 6-digit handoff code" keyboardType="number-pad" maxLength={6} value={codes[a.id] || ''} onChangeText={v => setCodes({ ...codes, [a.id]:v })} />
        <Row style={{ justifyContent:'flex-end' }}><Btn small on={false} color="#B91C1C" title="Reject" onPress={() => decide(a, false)} />
        <Btn small title="Verify Handoff" onPress={async () => { if (!must(await sb.rpc('confirm_handoff', { claim:a.claim_id, entered:codes[a.id] || '' }))) throw Error('That code does not match.'); await read(a); toast('Item reunited 🎉'); }} /></Row></>
      : <T v="label">{data.claims[a.claim_id] === 'rejected' ? 'You rejected this claim' : 'This claim is closed'}</T>}
    </Card>)}
  </Screen>;
}
export function Profile({ navigation: nav }) {
  const t = useT(), [p, load] = useLoad(profile), [f, setF] = useState({}), [confirm, setConfirm] = useState(false);
  useEffect(() => { if (p) setF(p); }, [p]);
  const bind = k => ({ value: f[k] || '', onChangeText: v => setF(x => ({ ...x, [k]:v })) });
  const save = async patch => { must(await sb.from('profiles').update(patch).eq('id', p.id)); await load(); };
  return <Screen nav={nav} tab="Profile" brand title="FindIt KU" sub="Profile & Settings">{p && <>
    <Card style={{ alignItems:'center', paddingVertical:24 }}><Pressable accessibilityLabel="Change photo" onPress={async () => { try { const a = await pick(); if (a) await save({ avatar_url: await upload(a) }); } catch (e) { oops(e); } }}>
      <View style={{ width:120, height:120, borderRadius:60, borderWidth:3, borderColor:t.pri, alignItems:'center', justifyContent:'center', boxShadow:t.sm }}>
        {p.avatar_url ? <Image source={{ uri:p.avatar_url }} style={{ width:108, height:108, borderRadius:54 }} /> : <Avatar name={p.full_name} s={108} />}
      </View>
      <View style={{ position:'absolute', right:0, bottom:0, width:36, height:36, borderRadius:18, backgroundColor:t.pri, alignItems:'center', justifyContent:'center' }}><Icon n="photo-camera" s={18} c={t.on} /></View>
    </Pressable><T v="h2">{p.full_name}</T><T v="mono">{p.reg_no}</T></Card>
    <Stats nav={nav} />
    <Card><T v="h2">Edit Profile</T><Field label="Full Name" {...bind('full_name')} /><Field label="Phone Number" icon="call" keyboardType="phone-pad" {...bind('phone')} /><Field label="Campus Hostel / Zone" {...bind('hostel')} />
      <Btn title="Save Changes" onPress={async () => { await save({ full_name:f.full_name, phone:f.phone, hostel:f.hostel }); toast('Profile updated.'); }} /></Card>
    <Card><T v="h2">Account Actions</T><T>Deleting your account permanently removes your profile and active lost/found reports.</T>
      <Btn on={false} icon="sms" title={p.sms_alerts === false ? 'SMS alerts: Off' : 'SMS alerts: On'} onPress={() => save({ sms_alerts: p.sms_alerts === false })} />
      <Btn on={false} title="Log Out" onPress={async () => { await forgetPush(); await sb.auth.signOut(); }} />
      {confirm ? <><T v="title">Confirm permanent account deletion?</T><Row><Btn style={{ flex:1 }} on={false} title="Cancel" onPress={() => setConfirm(false)} /><Btn style={{ flex:1 }} on={false} color="#B91C1C" title="Confirm Delete" onPress={async () => { must(await sb.rpc('delete_me')); await sb.auth.signOut(); }} /></Row></>
      : <Btn on={false} color="#B91C1C" title="Delete Profile" onPress={() => setConfirm(true)} />}</Card>
  </>}</Screen>;
}
