const {
  db,
  nowIso,
  json,
  options,
  getQuery,
  ensureEaToken,
  makeBotKey,
  cleanStr,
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
    const nonce = cleanStr(query.nonce);
    if (!nonce) {
      return json(400, { ok: false, error: 'MISSING_NONCE', server_time: nowIso() });
    }

    await db.ref(`commands/${botKey}/${nonce}`).update({
      status: 'acked',
      result: cleanStr(query.result),
      ackAt: nowIso(),
    });

    return json(200, { ok: true, botKey, nonce, server_time: nowIso() });
  } catch (error) {
    console.error('/ea/ack error', error);
    return json(500, { ok: false, error: 'SERVER_ERROR', message: error.message, server_time: nowIso() });
  }
};
