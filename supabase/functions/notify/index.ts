import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (k: string) => Deno.env.get(k);
const key = env('SUPABASE_SECRET_KEYS') ? JSON.parse(env('SUPABASE_SECRET_KEYS')!).default : env('SUPABASE_SERVICE_ROLE_KEY');
const db = createClient(env('SUPABASE_URL')!, key);
const DAILY_SMS_LIMIT = 5;

// 0712 345 678, +254712345678 -> 254712345678
const msisdn = (p = '') => {
  const d = p.replace(/\D/g, '').replace(/^0/, '254');
  return /^254[17]\d{8}$/.test(d) ? d : null;
};

async function push(userId: string, title: string, body: string) {
  const { data } = await db.from('push_tokens').select('token').eq('user_id', userId);
  if (!data?.length) return;
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data.map(t => ({ to: t.token, title, body, sound: 'default', channelId: 'default' }))),
  });
  const out = await res.json();
  const dead = data.filter((_, i) => out.data?.[i]?.details?.error === 'DeviceNotRegistered').map(t => t.token);
  if (dead.length) await db.from('push_tokens').delete().in('token', dead);
  if (!res.ok || out.data?.some((x: any) => x.status === 'error')) console.error('push', JSON.stringify(out));
}

async function sms(n: any) {
  const { data: p } = await db.from('profiles').select('phone, sms_alerts').eq('id', n.user_id).single();
  const to = msisdn(p?.phone);
  if (!p?.sms_alerts || !to) return;
  const { count } = await db.from('notifications').select('id', { count: 'exact', head: true })
    .eq('user_id', n.user_id).eq('sms_sent', true).gte('created_at', new Date(Date.now() - 864e5).toISOString());
  if ((count ?? 0) >= DAILY_SMS_LIMIT) return;
  // fixed wording only: nothing another user typed goes into an SMS
  const res = await fetch('https://sms.texin.co.ke/api/send_sms', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: env('TEXIN_API_KEY'), recipient: to, sender_id: env('TEXIN_SENDER_ID') ?? 'Texin',
      message: `FindIt KU: ${n.title}. Open the app to view it.` }),
  });
  const out = await res.json().catch(() => ({}));
  if (!out.success) return console.error('sms', res.status, out.message);
  await db.from('notifications').update({ sms_sent: true }).eq('id', n.id);
}

Deno.serve(async req => {
  const secret = env('HOOK_SECRET');
  if (!secret || req.headers.get('x-hook-secret') !== secret) return new Response('Forbidden', { status: 403 });
  const { record: n } = await req.json();
  const results = await Promise.allSettled([push(n.user_id, n.title, n.body), sms(n)]);
  results.forEach(r => r.status === 'rejected' && console.error(r.reason));
  return new Response('ok');
});
