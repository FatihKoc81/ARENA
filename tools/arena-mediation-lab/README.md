# ARENA Unity mediation isolated lab / Test322 audit

This is a **separate, disposable package** (`com.fatihkoc.arena.mediationlab`), not a replacement for ARENA Test322 or a published app. The normal app source, APK, signer, production AdMob, Google Play and rewards remain unchanged.

## Evidence and gates

- Exact Test322 APK (com.fatihkoc.arena.mobile.test, version 1483 / 1.0.322, minSDK 24, target 36) contains GMA 23.0.0, UMP, Google official sample application ID. It contains no Unity Ads SDK or Unity mediation adapter; also no Meta/AppLovin/Liftoff.
- Google [official Unity mediation guide](https://developers.google.com/admob/android/mediation/unity) recommends GMA Legacy 25.6.0 + Unity Ads 4.22.0 + Unity mediation 4.22.0.0. Adapter explicitly supports test mode, plus current TCF consent signal support. Older 23.0.0-compatible 4.11.2.0 lacks modern bidder and consent improvements.
- Lab uses Google official sample App ID and rewarded sample ID ONLY. UMP must permit ads and Unity test mode must be true before GMA initializes or sample load can begin. No show, click, reward, real ad unit, Game ID or production user logic. CI runs offline and tests denial + actual classes/version methods. Without valid Unity partner mapping there is no claim of Unity initialization / test fill.
- The separate Capacitor bridge compile isolates compatibility against the actual v6 AdMob plugin (same family as ARENA existing release), using existing ARENA UMP bridge source. It does not modify the original production or release project. The dependency injection script refuses other app IDs or real IDs.
- Later, for a genuine Unity single-source test, verify user's existing Unity property and approved Android Game ID/placement; AdMob test device and Unity test mode on only that device; applicable consent disclosures, ad partners configured, developer site app-ads.txt official Unity lines as provided by partner. Never fabricate IDs or change global production settings. Google sample units cannot exercise Unity. Test via Ad Inspector single source only after both dashboards test mode verified.
- Current repo app-ads.txt contains only Google publisher line. Partner authorized-seller entries must come from partner's verified dashboard; don't invent entries. Store developer URL and public app-ads.txt crawler path must match.
- Current ARENA release lane has a sequence of native APK patch steps; this lab and bridge compile are not verified replacements for that chain. Full native integration requires preserving latest source/patches and a separately reviewed new candidate, real test-only partner IDs and consent handling. No automatic publication or monetization.

Sources: https://developers.google.com/admob/android/mediation/unity ; https://developers.google.com/admob/android/test-ads ; https://support.google.com/admob/answer/9363762
