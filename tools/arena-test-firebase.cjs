'use strict';
// ARENA Test's Android Firebase identity is independently registered.
// Never copy the Play Android client's identity or its Android OAuth records.
const fs = require('node:fs');
const TEST_PACKAGE = 'com.fatihkoc.arena.mobile.test';
const TEST_APP_ID = '1:869287234944:android:fbb8b29033b1caeb7ac565';
const PROJECT_ID = 'arena-mobile-1453';
const PROJECT_NUMBER = '869287234944';
const TEST_CERT_SHA1 = '3d3a3b511a1fff42b148b98ab5bdc31feb58a93e';
const normalizeHash = s => String(s ?? '').replace(/:/g, '').toLowerCase();
function validate(raw, outputPackage) {
  if (outputPackage !== TEST_PACKAGE) throw Error('ARENA Test package does not match registration');
  if (!raw) throw Error('Dedicated ARENA Test Firebase configuration is required');
  let cfg;
  try { cfg = JSON.parse(raw); } catch { throw Error('Invalid ARENA Test Firebase configuration JSON'); }
  if (cfg?.project_info?.project_id !== PROJECT_ID ||
      String(cfg.project_info.project_number) !== PROJECT_NUMBER) throw Error('Wrong Firebase project');
  const clients = (cfg.client ?? []).filter(c => c?.client_info?.android_client_info?.package_name === TEST_PACKAGE);
  if (clients.length !== 1) throw Error('Dedicated Firebase test client missing or ambiguous');
  const client = clients[0];
  if (client.client_info.mobilesdk_app_id !== TEST_APP_ID) throw Error('Wrong Firebase test application ID');
  const oauth = client.oauth_client ?? [];
  if (!oauth.some(o => o.client_type === 1 && typeof o.client_id === 'string' &&
      o.android_info?.package_name === TEST_PACKAGE &&
      normalizeHash(o.android_info.certificate_hash) === TEST_CERT_SHA1)) throw Error('Verified test signing certificate missing from Android OAuth client');
  if (oauth.some(o => o.client_type === 1 && o.android_info?.package_name !== TEST_PACKAGE))
      throw Error('Unexpected non-test Android OAuth client');
  if (!oauth.some(o => o.client_type === 3 && typeof o.client_id === 'string' && o.client_id.endsWith('.apps.googleusercontent.com')))
      throw Error('Firebase Google sign-in web OAuth client missing');
  if (!client.api_key?.some(k => typeof k.current_key === 'string' && k.current_key.length > 0))
      throw Error('Firebase Android API configuration missing');
  return { ...cfg, client: [client] };
}
if (require.main === module) {
  try {
    const cfg = validate(process.env.ARENA_TEST_FIREBASE_CONFIG, process.argv[2]);
    fs.writeFileSync('android/app/google-services.json', JSON.stringify(cfg, null, 2) + '\n');
    console.log('Verified dedicated ARENA Test Firebase configuration.');
  } catch(e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = { validate, TEST_PACKAGE, TEST_APP_ID, PROJECT_ID, PROJECT_NUMBER, TEST_CERT_SHA1 };

