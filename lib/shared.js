const crypto = require('crypto');
const { db } = require('./firebase');

const EA_TOKEN = process.env.EA_TOKEN || 'cua';
const PANEL_TOKEN = process.env.PANEL_TOKEN || '07072000';

function nowIso() {
  return new Date().toISOString();
}

function json(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'Content-Type',
    },
    body: JSON.stringify(payload),
  };
}

function options() {
  return {
    statusCode: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'Content-Type',
    },
    body: '',
  };
}

function cleanStr(v, fallback = '') {
  if (v === undefined || v === null) return fallback;
  return String(v).trim();
}

function cleanNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function twDayKey(date = new Date()) {
  const tw = new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Taipei' }));
  const y = tw.getFullYear();
  const m = String(tw.getMonth() + 1).padStart(2, '0');
  const d = String(tw.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function makeBotKey({ id, bot, symbol }) {
  const safeId = cleanStr(id, '0');
  const safeBot = cleanStr(bot, 'BOT').replace(/[.#$\[\]/]/g, '_');
  const safeSymbol = cleanStr(symbol, 'SYMBOL').replace(/[.#$\[\]/]/g, '_');
  return `${safeId}__${safeBot}__${safeSymbol}`;
}

function pickHeartbeat(query) {
  const base = {
    id: cleanStr(query.id),
    bot: cleanStr(query.bot),
    name: cleanStr(query.name),
    symbol: cleanStr(query.symbol),

    balance: cleanNum(query.balance),
    equity: cleanNum(query.equity),
    freeMargin: cleanNum(query.freeMargin),
    margin: cleanNum(query.margin),
    marginLevel: cleanNum(query.marginLevel),

    realProfit: cleanNum(query.realProfit),
    realPct: cleanNum(query.realPct),
    dayFloating: cleanNum(query.dayFloating),
    dayClosed: cleanNum(query.dayClosed),
    dayTotal: cleanNum(query.dayTotal),
    dayPct: cleanNum(query.dayPct),

    dd: cleanNum(query.dd),
    dayMaxDD: cleanNum(query.dayMaxDD),
    dayWorstEDD: cleanNum(query.dayWorstEDD),

    buyOpen: cleanNum(query.buyOpen),
    sellOpen: cleanNum(query.sellOpen),
    pairOpen: cleanNum(query.pairOpen),
    buyLotsOpen: cleanNum(query.buyLotsOpen),
    sellLotsOpen: cleanNum(query.sellLotsOpen),

    dayBuy: cleanNum(query.dayBuy),
    daySell: cleanNum(query.daySell),
    dayOrders: cleanNum(query.dayOrders),
    dayLots: cleanNum(query.dayLots),
    dayVolume: cleanNum(query.dayVolume),

    trend: cleanStr(query.trend),
    m1: cleanNum(query.m1),
    m5: cleanNum(query.m5),
    m15: cleanNum(query.m15),
    buyScore: cleanNum(query.buyScore),
    sellScore: cleanNum(query.sellScore),

    spread: cleanNum(query.spread),
    atrPts: cleanNum(query.atrPts),
    rsiM1: cleanNum(query.rsiM1),
    adxM1: cleanNum(query.adxM1),
    rsiM5: cleanNum(query.rsiM5),
    adxM5: cleanNum(query.adxM5),

    hedgeRatio: cleanNum(query.hedgeRatio),
    tpUSD: cleanNum(query.tpUSD),
    state: cleanStr(query.state),
    reason: cleanStr(query.reason),
    status: cleanStr(query.status),
    action: cleanStr(query.action),
    autoTrade: cleanStr(query.autoTrade),
    cooldown: cleanStr(query.cooldown),
    targetReached: cleanStr(query.targetReached),

    eaTs: cleanNum(query.ts),
  };

  base.botKey = makeBotKey(base);
  base.dayKey = twDayKey();
  base.serverTime = nowIso();
  base.heartbeatAt = Date.now();
  base.isAlive = true;
  return base;
}

async function getMergedManual(botKey) {
  const snap = await db.ref(`manual/${botKey}`).get();
  return snap.exists() ? snap.val() : {};
}

async function getIgnored(botKey) {
  const snap = await db.ref(`ignoredBots/${botKey}`).get();
  return !!snap.val();
}

async function pruneRecent(botKey, keep = 200) {
  const ref = db.ref(`bots/${botKey}/recentHeartbeats`).orderByKey().limitToLast(keep + 50);
  const snap = await ref.get();
  if (!snap.exists()) return;
  const keys = Object.keys(snap.val() || {});
  if (keys.length <= keep) return;
  const removeKeys = keys.slice(0, keys.length - keep);
  const updates = {};
  for (const k of removeKeys) updates[`bots/${botKey}/recentHeartbeats/${k}`] = null;
  await db.ref().update(updates);
}

async function readJsonBody(event) {
  if (!event.body) return {};
  if (event.isBase64Encoded) {
    return JSON.parse(Buffer.from(event.body, 'base64').toString('utf8'));
  }
  return JSON.parse(event.body);
}

function getQuery(event) {
  return event.queryStringParameters || {};
}

function ensureEaToken(query) {
  return cleanStr(query.ea_token) === EA_TOKEN;
}

function ensurePanelToken(token) {
  return cleanStr(token) === PANEL_TOKEN;
}

function newNonce() {
  return `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

module.exports = {
  db,
  EA_TOKEN,
  PANEL_TOKEN,
  nowIso,
  json,
  options,
  cleanStr,
  cleanNum,
  twDayKey,
  makeBotKey,
  pickHeartbeat,
  getMergedManual,
  getIgnored,
  pruneRecent,
  readJsonBody,
  getQuery,
  ensureEaToken,
  ensurePanelToken,
  newNonce,
};
