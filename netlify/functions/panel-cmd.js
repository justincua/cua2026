const {
  db,
  nowIso,
  json,
  options,
  getQuery,
  readJsonBody,
  ensurePanelToken,
  cleanStr,
  newNonce,
} = require('../../lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return options();
  if (!['GET', 'POST'].includes(event.httpMethod)) {
    return json(405, { ok: false, error: 'METHOD_NOT_ALLOWED', server_time: nowIso() });
  }

  try {
    const query = getQuery(event);
    const body = event.httpMethod === 'POST' ? await readJsonBody(event).catch(() => ({})) : {};
    const token = cleanStr(body.token || query.token);
    if (!ensurePanelToken(token)) {
      return json(401, { ok: false, error: 'UNAUTHORIZED', server_time: nowIso() });
    }

    const botKey = cleanStr(body.botKey || query.botKey);
    const cmd = cleanStr(body.cmd || query.cmd);
    const timemode = cleanStr(body.timemode || query.timemode);
    if (!botKey || !cmd) {
      return json(400, { ok: false, error: 'MISSING_BOTKEY_OR_CMD', server_time: nowIso() });
    }

    const nonce = newNonce();
    await db.ref(`commands/${botKey}/${nonce}`).set({
      cmd,
      timemode,
      status: 'queued',
      createdAt: nowIso(),
    });

    return json(200, { ok: true, botKey, nonce, server_time: nowIso() });
  } catch (error) {
    console.error('/panel/cmd error', error);
    return json(500, { ok: false, error: 'SERVER_ERROR', message: error.message, server_time: nowIso() });
  }
};
