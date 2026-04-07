NETLIFY FULL BUNDLE
===================

1) Upload the whole folder to Netlify.
2) In Netlify Site configuration -> Environment variables, add:
   - EA_TOKEN=cua
   - PANEL_TOKEN=07072000
   - FIREBASE_DATABASE_URL=https://cua-caro-token-default-rtdb.asia-southeast1.firebasedatabase.app
   - FIREBASE_SERVICE_ACCOUNT_JSON={...service account json one line...}
3) Deploy.
4) Keep index.html as the frontend.
5) In MT5 EA:
   BridgeURL = "https://YOUR-SITE.netlify.app"
   BridgeEaToken = "cua"
6) Do NOT append /.netlify/functions in the EA. netlify.toml already redirects:
   /ea/heartbeat -> /.netlify/functions/heartbeat
   /ea/next      -> /.netlify/functions/next
   /ea/ack       -> /.netlify/functions/ack

Quick test:
- https://YOUR-SITE.netlify.app/ea/heartbeat?id=1&bot=Demo&symbol=XAUUSDm&ea_token=cua
- https://YOUR-SITE.netlify.app/panel/summary?token=07072000
