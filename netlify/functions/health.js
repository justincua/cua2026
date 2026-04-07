const { json, options, nowIso } = require('../../lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return options();
  return json(200, { ok: true, mode: 'netlify-firebase-bridge', server_time: nowIso() });
};
