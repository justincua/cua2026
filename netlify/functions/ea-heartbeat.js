const {
  db,
  nowIso,
  json,
  options,
  getQuery,
  ensureEaToken,
  pickHeartbeat,
  getIgnored,
  getMergedManual,
  pruneRecent,
} = require('../../lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return options();
  if (event.httpMethod !== 'GET') return json(405, { ok: false, error: 'METHOD_NOT_ALLOWED', server_time: nowIso() });

  try {
    const query = getQuery(event);
    if (!ensureEaToken(query)) {
      return json(401, { ok: false, error: 'UNAUTHORIZED', server_time: nowIso() });
    }

    const hb = pickHeartbeat(query);
    if (!hb.id || !hb.bot || !hb.symbol) {
      return json(400, { ok: false, error: 'MISSING_ID_BOT_SYMBOL', server_time: nowIso() });
    }

    if (await getIgnored(hb.botKey)) {
      return json(200, { ok: true, ignored: true, botKey: hb.botKey, server_time: nowIso() });
    }

    const manual = await getMergedManual(hb.botKey);
    const display = { ...hb, ...(manual.liveOverrides || {}) };

    const updates = {};
    updates[`bots/${hb.botKey}/live`] = display;
    updates[`bots/${hb.botKey}/meta`] = {
      botKey: hb.botKey,
      id: hb.id,
      bot: hb.bot,
      symbol: hb.symbol,
      name: hb.name,
      updatedAt: hb.serverTime,
      updatedTs: hb.heartbeatAt,
    };
    updates[`bots/${hb.botKey}/days/${hb.dayKey}`] = {
      id: hb.id,
      bot: hb.bot,
      symbol: hb.symbol,
      name: hb.name,
      balance: hb.balance,
      equity: hb.equity,
      realProfit: hb.realProfit,
      realPct: hb.realPct,
      dayFloating: hb.dayFloating,
      dayClosed: hb.dayClosed,
      dayTotal: hb.dayTotal,
      dayPct: hb.dayPct,
      dd: hb.dd,
      dayMaxDD: hb.dayMaxDD,
      dayWorstEDD: hb.dayWorstEDD,
      dayBuy: hb.dayBuy,
      daySell: hb.daySell,
      dayOrders: hb.dayOrders,
      dayLots: hb.dayLots,
      dayVolume: hb.dayVolume,
      buyOpen: hb.buyOpen,
      sellOpen: hb.sellOpen,
      pairOpen: hb.pairOpen,
      state: hb.state,
      reason: hb.reason,
      status: hb.status,
      trend: hb.trend,
      updatedAt: hb.serverTime,
      updatedTs: hb.heartbeatAt,
    };

    const recentKey = String(hb.heartbeatAt);
    updates[`bots/${hb.botKey}/recentHeartbeats/${recentKey}`] = hb;
    updates[`indexes/byAccount/${hb.id}/${hb.botKey}`] = true;
    updates[`indexes/byBotName/${hb.bot}/${hb.botKey}`] = true;
    updates[`lastHeartbeat/${hb.botKey}`] = hb.serverTime;

    await db.ref().update(updates);
    pruneRecent(hb.botKey).catch(() => {});

    return json(200, { ok: true, botKey: hb.botKey, saved: true, server_time: nowIso() });
  } catch (error) {
    console.error('/ea/heartbeat error', error);
    return json(500, { ok: false, error: 'SERVER_ERROR', message: error.message, server_time: nowIso() });
  }
};
