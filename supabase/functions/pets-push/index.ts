// Pets: sends an alert to the owner's phones. Only the database can call it, and it proves itself with a secret kept there.
// Deploy as "pets-push" with JWT verification OFF. It makes its own key pair the first time it runs.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import webpush from 'npm:web-push@3.6.7';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const secret = () => Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;

Deno.serve(async (req) => {
  try {
    const db = createClient(URL_, secret(), { auth: { persistSession: false } });
    const { data: c, error } = await db.from('pets_config').select('push_secret,vapid').single();
    if (error) throw new Error(error.message);
    if (req.headers.get('x-pets-secret') !== c.push_secret) return new Response('forbidden', { status: 403 });
    let vapid = c.vapid;
    if (!vapid) {
      await db.from('pets_config').update({ vapid: webpush.generateVAPIDKeys() }).eq('id', true).is('vapid', null);
      vapid = (await db.from('pets_config').select('vapid').single()).data!.vapid;
    }
    const { title, body } = await req.json();
    if (!title) return Response.json({ ready: true });
    const { data: subs } = await db.from('pets_subs').select('*');
    let sent = 0;
    await Promise.all((subs ?? []).map(async (s) => {
      const r = webpush.generateRequestDetails({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body }),
        { TTL: 43200, urgency: 'high', vapidDetails: { subject: URL_, publicKey: vapid.publicKey, privateKey: vapid.privateKey } });
      for (let i = 0; i < 2; i++) {
        try {
          const res = await fetch(r.endpoint, { method: 'POST', headers: r.headers as any, body: r.body as any, redirect: 'error', signal: AbortSignal.timeout(8000) });
          await res.body?.cancel();
          if (res.ok) { sent++; return; }
          if (res.status === 404 || res.status === 410) { await db.from('pets_subs').delete().eq('endpoint', s.endpoint); return; }
          console.error('push refused', res.status);
          if (res.status < 500 && res.status !== 429) return;
        } catch (err) { console.error('push failed', (err as Error).message); }
        await new Promise((y) => setTimeout(y, 1500));
      }
    }));
    return Response.json({ sent, phones: subs?.length ?? 0 });
  } catch (err) {
    console.error((err as Error).message);
    return new Response('failed', { status: 500 });
  }
});
