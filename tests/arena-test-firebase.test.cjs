'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validate, TEST_PACKAGE, TEST_APP_ID, PROJECT_ID, PROJECT_NUMBER, TEST_CERT_SHA1 } = require('../tools/arena-test-firebase.cjs');
const android = { client_type: 1, client_id:'test-client.apps.googleusercontent.com', android_info:{package_name:TEST_PACKAGE, certificate_hash:TEST_CERT_SHA1}};
const web = { client_type:3, client_id:'test-web.apps.googleusercontent.com'};
const valid = () => ({project_info:{project_id:PROJECT_ID,project_number:PROJECT_NUMBER}, client:[{
  client_info:{mobilesdk_app_id:TEST_APP_ID,android_client_info:{package_name:TEST_PACKAGE}},
  oauth_client:[android,web], api_key:[{current_key:'synthetic-not-a-key'}]
}]});
const check = x => validate(JSON.stringify(x), TEST_PACKAGE);
test('accepts only a verified test client and removes unrelated clients', () => {
  let x=valid(); x.client.push({client_info:{android_client_info:{package_name:'com.fatihkoc.arena.mobile'}}});
  assert.equal(check(x).client.length,1);
});
test('missing secret or malformed JSON fails',()=>{ assert.throws(()=>validate('',TEST_PACKAGE),/required/); assert.throws(()=>validate('{',TEST_PACKAGE),/Invalid/);});
test('primary cloned and renamed application fails',()=>{ let x=valid(); x.client[0].client_info.mobilesdk_app_id='primary-app-id';assert.throws(()=>check(x),/application ID/); });
test('wrong project/package/certificate fails',()=>{ let x=valid();x.project_info.project_id='wrong-project';assert.throws(()=>check(x),/project/);
  x=valid();x.client[0].client_info.android_client_info.package_name='com.fatihkoc.arena.mobile';assert.throws(()=>check(x),/missing or ambiguous/);
  x=valid();x.client[0].oauth_client=[{...android,android_info:{...android.android_info,certificate_hash:'a'.repeat(40)}},web];
  assert.throws(()=>check(x),/certificate/);
});
test('no web client or mixed primary Android client fails',()=>{let x=valid();x.client[0].oauth_client=[android];assert.throws(()=>check(x),/web OAuth/);
  x=valid();x.client[0].oauth_client.push({...android,android_info:{...android.android_info,package_name:'com.fatihkoc.arena.mobile'}}); assert.throws(()=>check(x),/non-test Android/);
});

