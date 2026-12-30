export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const session = url.searchParams.get('session') || 'day1_airport';
  const raw = await env.ATTENDANCE_KV.get('att_' + session);
  const checkedIn = raw ? JSON.parse(raw) : {};
  return new Response(JSON.stringify({ session, checkedIn }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}

export async function onRequestPost({ request, env }) {
  const body = await request.json();
  const session = body.session || 'day1_airport';
  const key = 'att_' + session;
  const raw = await env.ATTENDANCE_KV.get(key);
  let checkedIn = raw ? JSON.parse(raw) : {};

  if (body.action === 'reset') {
    checkedIn = {};
  } else if (body.action === 'cancel' && body.nickname) {
    delete checkedIn[body.nickname];
  } else if (body.nickname) {
    const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
    const hh = String(kst.getUTCHours()).padStart(2, '0');
    const mm = String(kst.getUTCMinutes()).padStart(2, '0');
    checkedIn[body.nickname] = hh + ':' + mm;
  }

  await env.ATTENDANCE_KV.put(key, JSON.stringify(checkedIn));
  return new Response(JSON.stringify({ session, checkedIn }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}
