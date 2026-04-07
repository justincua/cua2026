const admin = require('firebase-admin');

let booted = false;

function bootFirebase() {
  if (booted && admin.apps.length) return admin.database();

  const hasInline = !!process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (hasInline) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: process.env.FIREBASE_DATABASE_URL,
    });
    booted = true;
    return admin.database();
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      databaseURL: process.env.FIREBASE_DATABASE_URL,
    });
    booted = true;
    return admin.database();
  }

  throw new Error('Missing Firebase credentials. Set FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS.');
}

module.exports = {
  admin,
  db: bootFirebase(),
};
