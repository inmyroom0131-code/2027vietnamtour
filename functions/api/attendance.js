// 파일 경로: functions/api/attendance.js
// Cloudflare Pages Settings -> Bindings -> KV namespace 변수명: ATTENDANCE_KV

const TOTAL_MEMBERS = 20;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env.ATTENDANCE_KV) {
    return jsonResponse({ error: 'ATTENDANCE_KV binding missing' }, 500);
  }
  const url = new URL(request.url);
  const session = url.searchParams.get('session') || 'day1_airport';
  const raw = await env.ATTENDANCE_KV.get('att:' + session);
  const state = raw ? JSON.parse(raw) : { records: [], completedAt: null };
  return jsonResponse(state);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.ATTENDANCE_KV) {
    return jsonResponse({ error: 'ATTENDANCE_KV binding missing' }, 500);
  }
  const body = await request.json();
  const session = String(body.session || 'day1_airport');
  const action = String(body.action || 'checkin');
  const name = String(body.name || '').trim();
  const key = 'att:' + session;

  if (action === 'reset') {
    const empty = { records: [], completedAt: null };
    await env.ATTENDANCE_KV.put(key, JSON.stringify(empty));
    return jsonResponse(empty);
  }

  const raw = await env.ATTENDANCE_KV.get(key);
  const state = raw ? JSON.parse(raw) : { records: [], completedAt: null };

  const nowStr = new Date().toLocaleTimeString('ko-KR', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  if (action === 'checkin' && name) {
    if (!state.records.some(r => r.name === name)) {
      state.records.push({ name, time: nowStr });
    }
    if (state.records.length >= TOTAL_MEMBERS && !state.completedAt) {
      state.completedAt = nowStr;
    }
  } else if (action === 'checkout' && name) {
    state.records = state.records.filter(r => r.name !== name);
    if (state.records.length < TOTAL_MEMBERS) {
      state.completedAt = null;
    }
  }

  await env.ATTENDANCE_KV.put(key, JSON.stringify(state));
  return jsonResponse(state);
}
