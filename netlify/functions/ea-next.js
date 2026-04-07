const {
  db,
  nowIso,
  json,
  options,
  getQuery,
  ensureEaToken,
  makeBotKey,
} = require('../../lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return options();
  if (event.httpMethod !== 'GET') return json(405, { ok: false, error: 'METHOD_NOT_ALLOWED', server_time: nowIso() });

  try {
    const query = getQuery(event);
    if (!ensureEaToken(query)) {
      return json(401, { ok: false, error: 'UNAUTHORIZED', server_time: nowIso() });
    }

    const botKey = makeBotKey(query);
    const snap = await db.ref(`commands/${botKey}`).orderByChild('status').equalTo('queued').limitToFirst(1).get();
    if (!snap.exists()) {
      return json(200, { ok: true, cmd: '', server_time: nowIso() });
    }

    const data = snap.val();
    const [nonce, item] = Object.entries(data)[0];
    await db.ref(`commands/${botKey}/${nonce}/status`).set('sent');
    await db.ref(`commands/${botKey}/${nonce}/sentAt`).set(nowIso());

    return json(200, {
      ok: true,
      nonce,
      cmd: item.cmd || '',
      timemode: item.timemode || '',
      createdAt: item.createdAt || '',
      server_time: nowIso(),
    });
  } catch (error) {
    console.error('/ea/next error', error);
    return json(500, { ok: false, error: 'SERVER_ERROR', message: error.message, server_time: nowIso() });
  }
};
