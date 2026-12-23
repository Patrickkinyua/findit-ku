import React, { useState, useEffect } from 'react';
import { View, Image, Linking, Pressable, ScrollView } from 'react-native';
import { Screen, T, Card, Row, Btn, Round, Field, Chips, Badge, Avatar, Icon, useT, useLoad, ago, ref, Skeleton } from './ui';
import { toast } from './toast';
import { Gallery } from './gallery';
import { Float, Pop } from './motion';
import { sb, must, pick, pickMany, upload } from './supabase';

const all = () => sb.from('items').select('*, profiles(*)').order('created_at', { ascending:false }).then(must);
const me = async () => (await sb.auth.getUser()).data.user.id;
function Like({ item, likes, uid }) {
  const mine = likes.some(l => l.user_id === uid), [on, set] = useState(mine);
  useEffect(() => set(mine), [mine]);
  const count = likes.length - (mine ? 1 : 0) + (on ? 1 : 0);
  const toggle = async () => {
    const next = !on; set(next);
    const { error } = next ? await sb.from('likes').insert({ item_id:item }) : await sb.from('likes').delete().match({ item_id:item, user_id:uid });
    if (error) { set(!next); throw error; }
  };
  return <Pop key={String(on)}><Btn small on={false} color="#E11D48" icon={on ? 'favorite' : 'favorite-border'} title={count ? String(count) : ''} onPress={toggle} /></Pop>;
}
export function History({ navigation: nav }) {
  const t = useT(), [q, setQ] = useState(''), [f, setF] = useState('all');
  const [d, load] = useLoad(async () => { const uid = await me(); return { unread: (await sb.from('notifications').select('id', { count:'exact', head:true }).eq('read', false)).count, uid, items: await all(), likes: (await sb.from('likes').select()).data || [], name: must(await sb.from('profiles').select('full_name').eq('id', uid).single()).full_name }; });
  const items = d?.items || [], active = items.filter(i => i.status === 'active');
  const list = items.filter(i => (f === 'all' || (f === 'mine' ? i.user_id === d.uid : i.type === f && i.status === 'active')) && `${i.title} ${i.location} ${i.description}`.toLowerCase().includes(q.toLowerCase()));
  return <Screen nav={nav} onRefresh={load} tab="History" brand title="FindIt KU" sub="Reported Items History" right={<Round n="notifications-none" label="Alerts" dot={d?.unread > 0} onPress={() => nav.navigate('Alerts')} />}>
    <Card style={{ backgroundColor:t.d ? t.pc : t.pri, boxShadow:t.glow }}>
      <Row><View style={{ flex:1 }}><T v="h2" c="#fff">Karibu, {d?.name.split(' ')[0]}</T><T c="#DBEAFE">Welcome back to FindIt KU. Help keep Kenyatta University connected by reporting or claiming lost items.</T></View>
        <Float><Image source={require('../assets/welcome.png')} style={{ width:80, height:80, borderRadius:20 }} /></Float></Row>
      <Row><T v="mono" c="#fff">{items.length - active.length} reunited</T><T v="mono" c="#DBEAFE" style={{ flex:1 }}>{active.length} active</T><Btn small icon="add" title="Report" on={false} onPress={() => nav.navigate('Report')} /></Row>
    </Card>
    <Field icon="search" placeholder="Search laptop, ID, Post-Modern Library..." value={q} onChangeText={setQ} />
    <Chips items={[['all',`All (${items.length})`],['lost','Lost'],['found','Found'],['mine','My Reports']]} value={f} onChange={k => k === 'mine' ? nav.navigate('MyReports') : setF(k)} />
    {!d && <Skeleton />}
    {d && !list.length && <T>No items match. Try another search or report one.</T>}
    {list.map((i, n) => <Pressable key={i.id} onPress={() => nav.navigate('Details', { id:i.id })}><Card delay={Math.min(n, 5) * 90}>
      {i.image_url && <Image source={{ uri:i.image_url }} style={{ width:'100%', aspectRatio:1, borderRadius:16 }} />}
      <Row><View style={{ flex:1 }}><T v="title">{i.title}</T><T>{i.location}</T>{i.image_urls?.length > 1 && <T v="mono">{i.image_urls.length} photos</T>}</View><Like item={i.id} uid={d.uid} likes={d.likes.filter(l => l.item_id === i.id)} /><Badge kind={i.status === 'reunited' ? 'reunited' : i.type} /></Row>
      <T>{i.description}</T>
      <Row><Avatar name={i.profiles.full_name} uri={i.profiles.avatar_url} /><View style={{ flex:1 }}><T v="label">{i.profiles.full_name}</T><T v="mono">{ago(i.created_at)}</T></View><Btn small on={false} color={t.pri} title="View Item" onPress={() => nav.navigate('Details', { id:i.id })} /></Row>
    </Card></Pressable>)}
  </Screen>;
}
export function Details({ navigation: nav, route }) {
  const t = useT(), [i, load] = useLoad(async () => ({ ...must(await sb.from('items').select('*, profiles(*)').eq('id', route.params.id).single()), mine: await me(),
    claimed: must(await sb.from('claims').select('id').eq('item_id', route.params.id).eq('claimant_id', await me()).neq('status', 'rejected')).length > 0 }));
  const p = i?.profiles;
  return <Screen nav={nav} onRefresh={load} back tab="History" title="Report Details">{!i && <Skeleton n={2} />}{i && <>
    <Card>{i.image_url && <Gallery urls={i.image_urls?.length ? i.image_urls : [i.image_url]} />}
      <Row><View style={{ flex:1 }}><T v="h2">{i.title}</T><T v="mono">REF {ref(i)}</T></View><Badge kind={i.status === 'reunited' ? 'reunited' : i.type} /></Row>
      <T>{i.description}</T>
      <Row style={{ alignItems:'stretch', gap:12 }}>{[['Campus Location', i.location], ['Reported Time', ago(i.created_at)]].map(([k, v]) => <Card key={k} style={{ flex:1, padding:12, gap:4, borderRadius:16 }}><T v="label">{k}</T><T v="title">{v}</T></Card>)}</Row>
    </Card>
    <Card><Row><T v="h2" style={{ flex:1 }}>Reported By</T><Icon n="verified" c="#15803D" /><T v="label">KU Student</T></Row>
      <Row style={{ gap:12 }}><Avatar name={p.full_name} uri={p.avatar_url} s={56} /><View><T v="title">{p.full_name}</T><T v="mono">{p.reg_no}</T><T>{[p.campus, p.hostel].filter(Boolean).join(' • ')}</T></View></Row>
      <Row><Icon n="call" c={t.pri} /><T v="mono">{p.phone}</T></Row><Row><Icon n="mail-outline" c={t.pri} /><T v="mono">{p.email}</T></Row>
      <Row style={{ gap:12 }}><Btn style={{ flex:1 }} icon="call" title="Call" onPress={() => Linking.openURL(`tel:${p.phone}`)} /><Btn style={{ flex:1 }} on={false} icon="mail-outline" title="Email" onPress={() => Linking.openURL(`mailto:${p.email}`)} /></Row>
    </Card>
    {i.claimed && <Btn icon="qr-code-2" title="View My Claim" onPress={() => nav.navigate('MyReports', { view:'claims' })} />}
    {!i.claimed && i.user_id !== i.mine && i.status === 'active' && <Btn icon="verified-user" title={i.type === 'found' ? 'Claim This Item' : 'I Found This'} onPress={() => nav.navigate('Claim', { item:i })} />}
  </>}</Screen>;
}
export function Claim({ navigation: nav, route }) {
  const { item } = route.params, points = ['Post-Modern Library Security Desk','Main Gate Security Office','Student Centre (BSSC) Reception','Nyayo Hostels Warden Desk'];
  const [proof, setProof] = useState(''), [point, setPoint] = useState(points[0]), [pickup, setPickup] = useState('Today, 2:00 PM'), [code, setCode] = useState();
  const go = async () => {
    if (!proof.trim()) throw Error('Describe your proof of ownership.');
    const c = must(await sb.from('claims').insert({ item_id:item.id, proof, point, pickup }).select().single());
    setCode(must(await sb.from('claim_codes').select('code').eq('claim_id', c.id).single()).code);
  };
  return <Screen nav={nav} back title="Claim & Handoff">
    <Card><Row><View style={{ flex:1 }}><T v="mono">REF {ref(item)}</T><T v="title">{item.title}</T><T>Reported by {item.profiles.full_name}</T></View><Badge kind="verify" /></Row></Card>
    {code ? <Card style={{ alignItems:'center' }}><Pop><Icon n="qr-code-2" s={64} /></Pop><T v="h2">Handoff Code Ready</T><T style={{ textAlign:'center' }}>The reporter needs to accept your claim first. Then share this code when you meet. You can find it again under My Claims.</T><T v="h1">{code.slice(0, 3)}-{code.slice(3)}</T></Card>
    : <Card><Field area label="Proof of Ownership" placeholder="Describe a unique mark, lockscreen wallpaper, or last 4 characters of the serial number..." value={proof} onChangeText={setProof} />
      <T v="label">Safe Campus Handoff Point</T><Chips items={points} value={point} onChange={setPoint} />
      <T v="label">Preferred Pickup Window</T><Chips items={['Today, 2:00 PM','Today, 4:30 PM','Tomorrow, 10:00 AM']} value={pickup} onChange={setPickup} />
      <Btn icon="verified-user" title="Generate Handoff Code" onPress={go} /></Card>}
  </Screen>;
}
export function Report({ navigation: nav }) {
  const locs = ['Post-Modern Library','Nyayo Hostels','KU Amphitheatre','Science Complex','Business & Student Services (BSSC)','Main Gate Security Desk'];
  const blank = { type:'lost', title:'', category:'Electronics', location:locs[0], description:'' };
  const t = useT(), [f, setF] = useState(blank), [photos, setPhotos] = useState([]), set = k => v => setF(x => ({ ...x, [k]:v }));
  const cats = ['Electronics','IDs & Cards','Books','Keys'];
  const picker = (key, options, placeholder) => {
    const custom = !options.includes(f[key]);
    return <><Chips items={[...options, 'Other']} value={custom ? 'Other' : f[key]} onChange={v => set(key)(v === 'Other' ? '' : v)} />
      {custom && <Field placeholder={placeholder} maxLength={60} value={f[key]} onChangeText={set(key)} />}</>;
  };
  const go = async () => {
    if (!f.title.trim() || !f.description.trim()) throw Error('Add an item name and description.');
    if (!f.category.trim() || !f.location.trim()) throw Error('Type the category and location, or pick one from the list.');
    const urls = [];
    for (const p of photos) urls.push(await upload(p));
    must(await sb.from('items').insert({ ...f, category: f.category.trim(), location: f.location.trim(), image_urls: urls, image_url: urls[0] || null }));
    setF(blank); setPhotos([]); toast('Report published to KU Lost & Found feed.'); nav.popTo('History');
  };
  return <Screen nav={nav} back tab="Report" title="Report Item">
    <Chips items={[['lost','I Lost Something'],['found','I Found Something']]} value={f.type} onChange={set('type')} />
    <Card><Field label="Item Name" placeholder="e.g. Black Leather Wallet, KU Student ID" value={f.title} onChangeText={set('title')} />
      <T v="label">Category</T>{picker('category', cats, 'Type a category, e.g. Clothing')}
      <T v="label">Campus Location</T>{picker('location', locs, 'Type the location, e.g. Lecture Hall 3')}
      <Field area label="Description & Identifying Marks" placeholder="Color, stickers, engravings, or exact spot where it was last seen..." value={f.description} onChangeText={set('description')} />
      <T v="label">Photos (optional, up to 5)</T>
      {photos.length > 0 && <ScrollView horizontal contentContainerStyle={{ gap:12 }}>{photos.map((p, n) => <View key={p.uri} style={{ gap:8 }}>
        <Image source={{ uri:p.uri }} style={{ width:110, height:110, borderRadius:16 }} />
        <Btn small on={false} color="#B91C1C" title="Remove" onPress={() => setPhotos(x => x.filter((_, k) => k !== n))} /></View>)}</ScrollView>}
      {photos.length < 5 && <Row style={{ gap:12 }}>
        <Btn style={{ flex:1 }} on={false} color={t.pri} icon="photo-camera" title="Take Photo" onPress={async () => { const a = await pick(true); if (a) setPhotos(x => [...x, a].slice(0, 5)); }} />
        <Btn style={{ flex:1 }} on={false} color={t.pri} icon="photo-library" title="Gallery" onPress={async () => { const list = await pickMany(5 - photos.length); setPhotos(x => [...x, ...list].slice(0, 5)); }} /></Row>}
      <Btn busyTitle={photos.length ? 'Uploading photos…' : 'Publishing…'} title="Publish Report" onPress={go} /></Card>
  </Screen>;
}
