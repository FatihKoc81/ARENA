// Pure operator-side projection from an actual authorized Test-only Firebase GET.
// No fetching, persistence, secret handling, grant, ledger mutation, or deployment.
// Never call with client-controlled data. Caller must establish exact source/UID via authorized live read.
const UID=/^[A-Za-z0-9_-]{6,128}$/;
const SOURCE='arenaMarketV2LicenseTest';
const SCHEMA='arena-test-ad-entitlement-v1';
const int=n=>Number.isSafeInteger(n)&&n>=0;
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const tiers=['arena_premium_monthly','arena_ultra_monthly'];
export function projectObservedLedger({uid,namespace,httpStatus,sourceRevision,observedAt,ledger}){
 if(typeof uid!=='string'||!UID.test(uid)||namespace!==SOURCE||httpStatus!==200||typeof sourceRevision!=='string'||!sourceRevision||sourceRevision.length>256||!int(observedAt)||observedAt<=0)throw Error('unverified_source_read');
 let premiumUntil=0,ultraUntil=0;
 // Only an explicit successful 200 and JSON null from the actual authoritative Test namespace
 // proves absence. Missing/malformed input and stale subscriptions do NOT prove absence.
 if(ledger!==null){
  if(!object(ledger)||ledger.version!==2||!['gold','diamonds','continues','goldDebt','diamondsDebt'].every(k=>int(ledger[k]))||
   !['receipts','spends','subscriptions'].every(k=>object(ledger[k]))||typeof ledger.welcome!=='boolean')throw Error('invalid_test_ledger');
  for(const v of Object.values(ledger.subscriptions)){
   if(!object(v)||!tiers.includes(v.product)||typeof v.entitled!=='boolean'||typeof v.replaced!=='boolean'||!int(v.expiry)||!int(v.verifiedAt)||v.verifiedAt>observedAt)throw Error('invalid_subscription_proof');
   if(v.replaced||v.expiry<=observedAt)continue;
   // A potentially current subscription with an expired verification cannot silently
   // become ad-eligible. Test billing verifier must establish fresh definitive state.
   if(v.verifiedAt+300000<=observedAt)throw Error('stale_subscription_proof');
   if(!v.entitled)continue;
   const until=Math.min(v.expiry,v.verifiedAt+300000);
   if(v.product==='arena_premium_monthly')premiumUntil=Math.max(premiumUntil,until);
   else ultraUntil=Math.max(ultraUntil,until);
  }
 }
 return Object.freeze({schema:SCHEMA,source:SOURCE,testOnly:true,uid,observation:ledger===null?'absent':'present',sourceRevision,observedAt,premiumUntil,ultraUntil,adFree:Math.max(premiumUntil,ultraUntil)>observedAt});
}
