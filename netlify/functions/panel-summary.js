const {
  db,
  nowIso,
  json,
  options,
  getQuery,
  ensurePanelToken,
  cleanStr,
} = require('../../lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return options();
  if (event.httpMethod !== 'GET') return json(405, { ok: false, error: 'METHOD_NOT_ALLOWED', server_time: nowIso() });

  try {
    const query = getQuery(event);
    if (!ensurePanelToken(cleanStr(query.token))) {
      return json(401, { ok: false, error: 'UNAUTHORIZED', server_time: nowIso() });
    }

    const snap = await db.ref('bots').get();
    const raw = snap.val() || {};
    const items = Object.keys(raw).map((botKey) => ({ botKey, ...(raw[botKey].live || {}) }));
    items.sort((a, b) => (b.updatedTs || 0) - (a.updatedTs || 0));

    return json(200, { ok: true, items, count: items.length, server_time: nowIso() });
  } catch (error) {
    console.error('/panel/summary error', error);
    return json(500, { ok: false, error: 'SERVER_ERROR', message: error.message, server_time: nowIso() });
  }
};
