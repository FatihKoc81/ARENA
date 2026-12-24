var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// arena-market-v2.mjs
var product = /* @__PURE__ */ __name((wallet, amount, priceKurus) => Object.freeze({ wallet, amount, priceKurus }), "product");
var CATALOG = Object.freeze({
  arena_gold_1000: product("gold", 1e3, 2999),
  arena_gold_3000: product("gold", 3e3, 6999),
  arena_gold_7500: product("gold", 7500, 14999),
  arena_gold_20000: product("gold", 2e4, 34999),
  arena_diamonds_20: product("diamonds", 20, 2999),
  arena_diamonds_60: product("diamonds", 60, 6999),
  arena_diamonds_150: product("diamonds", 150, 14999),
  arena_diamonds_400: product("diamonds", 400, 34999)
});
var PREMIUM = Object.freeze({ id: "arena_premium_monthly", basePlan: "monthly", priceKurus: 2999, welcome: 650 });
var ULTRA = Object.freeze({ id: "arena_ultra_monthly", basePlan: "monthly", priceKurus: 4999, welcome: 0, voiceVerified: false });
var CONTINUES = Object.freeze({ continue_5: { cost: 200, rights: 5 }, continue_15: { cost: 500, rights: 15 } });
var result = /* @__PURE__ */ __name((status3, value) => ({ status: status3, result: value }), "result");
var owns = /* @__PURE__ */ __name((o, k) => Object.prototype.hasOwnProperty.call(o, k), "owns");
var validToken = /* @__PURE__ */ __name((t) => typeof t === "string" && t.length >= 12 && t.length <= 4096 && !/[\s\x00-\x1f]/.test(t), "validToken");
var validUid = /* @__PURE__ */ __name((u) => typeof u === "string" && u.length > 0 && u.length <= 128 && !/[.#$\[\]/]/.test(u), "validUid");
var integer = /* @__PURE__ */ __name((n) => Number.isSafeInteger(n) && n >= 0, "integer");
var map = /* @__PURE__ */ __name((o) => o && typeof o === "object" && !Array.isArray(o), "map");
var empty = /* @__PURE__ */ __name(() => ({ version: 2, gold: 0, diamonds: 0, continues: 0, goldDebt: 0, diamondsDebt: 0, receipts: {}, spends: {}, subscriptions: {}, welcome: false }), "empty");
function ledger(prior) {
  const x = prior === null ? empty() : prior;
  if (x.version !== 2 || !["gold", "diamonds", "continues", "goldDebt", "diamondsDebt"].every((k) => integer(x[k])) || !["receipts", "spends", "subscriptions"].every((k) => map(x[k])) || typeof x.welcome !== "boolean") throw Error("invalid_ledger");
  return x;
}
__name(ledger, "ledger");
function grant(x, wallet, amount) {
  const debtKey = wallet + "Debt", rePay = Math.min(x[debtKey], amount);
  const sum = x[wallet] + amount - rePay;
  if (!integer(sum)) throw Error("overflow");
  return { ...x, [wallet]: sum, [debtKey]: x[debtKey] - rePay };
}
__name(grant, "grant");
function reverse(x, wallet, amount) {
  const debtKey = wallet + "Debt", debt = x[debtKey] + Math.max(0, amount - x[wallet]);
  if (!integer(debt)) throw Error("overflow");
  return { ...x, [wallet]: Math.max(0, x[wallet] - amount), [debtKey]: debt };
}
__name(reverse, "reverse");
function status(x, now) {
  const until = /* @__PURE__ */ __name((tier) => Math.max(0, ...Object.values(x.subscriptions).map((v) => v.product === tier && v.entitled === true && !v.replaced && integer(v.expiry) && integer(v.verifiedAt) ? Math.min(v.expiry, v.verifiedAt + 3e5) : 0)), "until");
  const premiumUntil = until(PREMIUM.id), ultraUntil = until(ULTRA.id);
  return { gold: x.gold, diamonds: x.diamonds, continues: x.continues, goldDebt: x.goldDebt, diamondsDebt: x.diamondsDebt, premium: premiumUntil > now, premiumUntil, ultra: ultraUntil > now, ultraUntil, adFree: Math.max(premiumUntil, ultraUntil) > now, voiceAvailable: false, welcome: x.welcome };
}
__name(status, "status");
async function verifyMarketPurchase({ uid, productId, token, testOnly }, d) {
  if (testOnly !== true || !validUid(uid) || !validToken(token) || !owns(CATALOG, productId)) return result(400, { error: "invalid_test_receipt" });
  const p = CATALOG[productId], hash = await digest(token), account = await accountId(uid);
  let v;
  try {
    v = await d.getPlayPurchase(productId, token);
  } catch {
    return result(502, { error: "play_verification_failed" });
  }
  if (!v || v.purchaseType !== 0 || v.obfuscatedExternalAccountId !== account || v.productId && v.productId !== productId) return result(403, { error: "receipt_account_or_mode" });
  let b;
  try {
    b = await d.walletCAS(uid, hash, (prior) => {
      let x = ledger(prior), old = x.receipts[hash];
      if (old && (old.product !== productId || old.wallet !== p.wallet || old.amount !== p.amount)) throw Error("receipt_conflict");
      if (v.purchaseState === 1) {
        if (!old || old.refunded) return { next: null, value: { ...status(x, Date.now()), revoked: true } };
        x = reverse(x, p.wallet, p.amount);
        return { next: { ...x, receipts: { ...x.receipts, [hash]: { ...old, refunded: true } } }, value: { ...status(x, Date.now()), revoked: true } };
      }
      if (v.purchaseState !== 0 || Number(v.quantity ?? 1) !== 1 || ![0, 1].includes(v.consumptionState) || old?.refunded) return { next: null, value: { error: "purchase_unavailable" } };
      if (old) return { next: null, value: { ...status(x, Date.now()), duplicate: true } };
      if (v.consumptionState !== 0) throw Error("already_consumed_without_ledger");
      x = grant(x, p.wallet, p.amount);
      return { next: { ...x, receipts: { ...x.receipts, [hash]: { product: productId, wallet: p.wallet, amount: p.amount, refunded: false } } }, value: { ...status(x, Date.now()), duplicate: false } };
    });
  } catch {
    return result(503, { error: "wallet_not_committed" });
  }
  if (b.revoked) return result(409, { error: "purchase_canceled", ...b });
  if (b.error) return result(409, b);
  if (v.consumptionState === 0) try {
    await d.consumePlayPurchase(productId, token);
  } catch {
    return result(503, { error: "consume_pending" });
  }
  return result(200, { ok: true, testOnly: true, ...b });
}
__name(verifyMarketPurchase, "verifyMarketPurchase");
async function exchangeContinues({ uid, actionId, item, testOnly }, d) {
  if (testOnly !== true || !validUid(uid) || typeof actionId !== "string" || !/^[a-zA-Z0-9_-]{22,96}$/.test(actionId) || !owns(CONTINUES, item)) return result(400, { error: "invalid_test_exchange" });
  const p = CONTINUES[item], hash = await digest("exchange:" + actionId);
  try {
    const v = await d.walletCAS(uid, hash, (prior) => {
      const x = ledger(prior), old = x.spends[hash];
      if (old) {
        if (old.item !== item) throw Error("action_conflict");
        return { next: null, value: { ...status(x, Date.now()), duplicate: true } };
      }
      if (x.goldDebt || x.gold < p.cost) return { next: null, value: { error: "insufficient_test_gold" } };
      if (!integer(x.continues + p.rights)) throw Error("overflow");
      const next = { ...x, gold: x.gold - p.cost, continues: x.continues + p.rights, spends: { ...x.spends, [hash]: { item, cost: p.cost, rights: p.rights } } };
      return { next, value: { ...status(next, Date.now()), duplicate: false } };
    });
    return result(v.error ? 409 : 200, { testOnly: true, ...v });
  } catch {
    return result(503, { error: "exchange_not_committed" });
  }
}
__name(exchangeContinues, "exchangeContinues");
var entitledStates = /* @__PURE__ */ new Set(["SUBSCRIPTION_STATE_ACTIVE", "SUBSCRIPTION_STATE_IN_GRACE_PERIOD", "SUBSCRIPTION_STATE_CANCELED"]);
var acceptedStates = /* @__PURE__ */ new Set([...entitledStates, "SUBSCRIPTION_STATE_PENDING", "SUBSCRIPTION_STATE_PAUSED", "SUBSCRIPTION_STATE_ON_HOLD", "SUBSCRIPTION_STATE_EXPIRED", "SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED"]);
async function verifyPremium({ uid, token, testOnly, productId = PREMIUM.id }, d, now = Date.now()) {
  const tier = productId === PREMIUM.id ? PREMIUM : productId === ULTRA.id ? ULTRA : null;
  if (!tier || testOnly !== true || !validUid(uid) || !validToken(token) || !integer(now)) return result(400, { error: "invalid_test_subscription" });
  const hash = await digest(token), account = await accountId(uid);
  let v;
  try {
    v = await d.getPlaySubscription(token);
  } catch {
    return result(502, { error: "play_subscription_failed" });
  }
  if (!v || !map(v.testPurchase) || v.externalAccountIdentifiers?.obfuscatedExternalAccountId !== account || !acceptedStates.has(v.subscriptionState) || !Array.isArray(v.lineItems) || v.lineItems.length !== 1 || v.lineItems[0].productId !== tier.id || v.lineItems[0].offerDetails?.basePlanId !== tier.basePlan || !v.lineItems[0].autoRenewingPlan || v.lineItems[0].offerDetails?.offerId || !["ACKNOWLEDGEMENT_STATE_PENDING", "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED"].includes(v.acknowledgementState))
    return result(403, { error: "subscription_account_or_product_or_mode" });
  const expiry = Date.parse(v.lineItems[0].expiryTime || "");
  const entitled = entitledStates.has(v.subscriptionState) && Number.isSafeInteger(expiry) && expiry > now;
  const paidFirst = tier.id === PREMIUM.id && v.subscriptionState === "SUBSCRIPTION_STATE_ACTIVE" && entitled && typeof v.lineItems[0].latestSuccessfulOrderId === "string" && v.lineItems[0].latestSuccessfulOrderId.length > 0;
  const linked = validToken(v.linkedPurchaseToken) ? await digest(v.linkedPurchaseToken) : null;
  let b;
  try {
    b = await d.walletCAS(uid, hash, (prior) => {
      let x = ledger(prior), old = x.subscriptions[hash];
      if (old && old.product !== tier.id) throw Error("subscription_conflict");
      if (old && (old.verifiedAt > now || old.replaced)) return { next: null, value: status(x, now) };
      const subs = { ...x.subscriptions, [hash]: { product: tier.id, verifiedAt: now, expiry: integer(expiry) ? expiry : 0, entitled, state: v.subscriptionState, replaced: false } };
      if (linked && linked !== hash && owns(subs, linked) && entitled) subs[linked] = { ...subs[linked], entitled: false, replaced: true };
      x = { ...x, subscriptions: subs };
      if (paidFirst && !x.welcome) {
        x = grant(x, "gold", PREMIUM.welcome);
        x = { ...x, welcome: true };
      }
      return { next: x, value: status(x, now) };
    });
  } catch {
    return result(503, { error: "subscription_ledger_failed" });
  }
  if (entitled && v.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING") try {
    await d.acknowledgePlaySubscription(tier.id, token);
  } catch {
    return result(503, { error: "acknowledge_pending" });
  }
  return result(200, { ok: true, testOnly: true, ...b });
}
__name(verifyPremium, "verifyPremium");
async function marketBalance(uid, d, now = Date.now()) {
  return d.walletCAS(uid, "", (prior) => ({ next: null, value: status(ledger(prior), now) }));
}
__name(marketBalance, "marketBalance");

// arena-solo-milyoner-questions.mjs
var SOLO_QUESTIONS = Object.freeze([{ "text": "Uzun hortumu ve iri kulaklar\u0131yla tan\u0131nan hayvan hangisidir?", "options": ["Z\xFCrafa", "Fil", "Su ayg\u0131r\u0131", "Gergedan"], "answer": 1 }, { "text": "Elektrik\xE7iler elektrik \xE7arpmas\u0131na kar\u015F\u0131 genellikle hangi malzemeden eldiven giyer?", "options": ["Deri", "Pamuk", "Y\xFCn", "Kau\xE7uk"], "answer": 3 }, { "text": "A\u011F\u0131r bir cismi bir destek noktas\u0131 etraf\u0131nda d\xF6nen \xE7ubukla az kuvvetle kald\u0131rmaya yarayan basit makine hangisidir?", "options": ["E\u011Fik d\xFCzlem", "Kald\u0131ra\xE7", "Makara", "\xC7\u0131kr\u0131k"], "answer": 1 }, { "text": "K\xFCba Devrimi'nde Fidel Castro'nun yan\u0131nda sava\u015Fan Arjantin do\u011Fumlu devrimci kimdir?", "options": ["Emiliano Zapata", "Ra\xFAl Castro", "Sim\xF3n Bol\xEDvar", "Che Guevara"], "answer": 3 }, { "text": "Malatya'n\u0131n en \xFCnl\xFC tar\u0131m \xFCr\xFCn\xFC hangisidir?", "options": ["\xDCz\xFCm", "\u0130ncir", "Kay\u0131s\u0131", "F\u0131nd\u0131k"], "answer": 2 }, { "text": "Kulakl\u0131kla dinlenen ta\u015F\u0131nabilir kaset\xE7alar Walkman'i hangi \u015Firket piyasaya s\xFCrm\xFC\u015Ft\xFCr?", "options": ["Samsung", "Panasonic", "Philips", "Sony"], "answer": 3 }, { "text": "G\xFCne\u015F \u0131\u015F\u0131\u011F\u0131yla deride sentezlenen vitamin hangisidir?", "options": ["C vitamini", "D vitamini", "K vitamini", "B12 vitamini"], "answer": 1 }, { "text": "Alexander Fleming penisilini hangi y\u0131l ke\u015Ffetmi\u015Ftir?", "options": ["1905", "1928", "1945", "1953"], "answer": 1 }, { "text": "Zenginli\u011Fiyle \xFCn salm\u0131\u015F son Lidya kral\u0131 kimdir?", "options": ["Midas", "Alyattes", "Krez\xFCs", "Gyges"], "answer": 2 }, { "text": "Bir \xFC\xE7gende \xFC\xE7 kenarortay\u0131n kesi\u015Fti\u011Fi noktaya ne denir?", "options": ["Diklik merkezi", "A\u011F\u0131rl\u0131k merkezi", "\u0130\xE7 te\u011Fet merkezi", "\xC7evrel merkez"], "answer": 1 }, { "text": "Divri\u011Fi Ulu Camii ve Dar\xFC\u015F\u015Fifas\u0131 hangi ilimizdedir?", "options": ["Sivas", "Tokat", "Erzincan", "Malatya"], "answer": 0 }, { "text": "D\xFCnya'n\u0131n yar\u0131\xE7ap\u0131n\u0131 hesaplamas\u0131yla tan\u0131nan, Gazneli saray\u0131nda bulunmu\u015F bilgin kimdir?", "options": ["Ulu\u011F Bey", "\xD6mer Hayyam", "Biruni", "Farabi"], "answer": 2 }, { "text": "Kanuni Sultan S\xFCleyman'\u0131n annesi kimdir?", "options": ["Nurbanu Sultan", "Hafsa Sultan", "Mihrimah Sultan", "H\xFCrrem Sultan"], "answer": 1 }, { "text": "I. Ha\xE7l\u0131 Seferi s\u0131ras\u0131nda Bizans taht\u0131nda bulunan imparator kimdir?", "options": ["Romanos Diogenes", "II. Basileios", "I. Aleksios Komnenos", "VIII. Mikhail"], "answer": 2 }, { "text": "\u0130lk nesne y\xF6nelimli programlama dili kabul edilen, Norve\xE7'te geli\u015Ftirilen dil hangisidir?", "options": ["Simula", "Smalltalk", "Ada", "Eiffel"], "answer": 0 }, { "text": "Bal yapan b\xF6cek hangisidir?", "options": ["Sinek", "Kar\u0131nca", "Kelebek", "Ar\u0131"], "answer": 3 }, { "text": "1789'da g\xF6reve ba\u015Flayan, ABD'nin ilk ba\u015Fkan\u0131 kimdir?", "options": ["Thomas Jefferson", "Abraham Lincoln", "John Adams", "George Washington"], "answer": 3 }, { "text": "Cibuti'nin ba\u015Fkenti neresidir?", "options": ["Cibuti", "Berbera", "Asmara", "Tadjoura"], "answer": 0 }, { "text": "Bakteri, vir\xFCs ve mantar gibi mikroskobik canl\u0131lar\u0131 inceleyen bilim dal\u0131 hangisidir?", "options": ["Ekoloji", "Paleontoloji", "Sitoloji", "Mikrobiyoloji"], "answer": 3 }, { "text": "Mario karakteri hangi \u015Firkete aittir?", "options": ["Sony", "Sega", "Nintendo", "Atari"], "answer": 2 }, { "text": "Elektrik ak\u0131m\u0131n\u0131n birimine ad\u0131n\u0131 veren Frans\u0131z fizik\xE7i kimdir?", "options": ["Blaise Pascal", "Pierre Curie", "Charles de Coulomb", "Andr\xE9-Marie Amp\xE8re"], "answer": 3 }, { "text": "5 ki\u015Filik bir gruptan 2 ki\u015Filik bir komite ka\xE7 farkl\u0131 \u015Fekilde se\xE7ilebilir?", "options": ["5", "10", "15", "20"], "answer": 1 }, { "text": "Mercan resiflerinin olu\u015Fturdu\u011Fu, ortas\u0131nda lag\xFCn bulunan halka bi\xE7imli adaya ne ad verilir?", "options": ["Delta", "K\u0131stak", "Fiyort", "Atol"], "answer": 3 }, { "text": "Dolu ve g\xF6k g\xFCr\xFClt\xFCl\xFC sa\u011Fanaklara yol a\xE7an, dikine \xE7ok geli\u015Fmi\u015F bulut t\xFCr\xFC hangisidir?", "options": ["K\xFCm\xFClonimbus", "Altok\xFCm\xFCl\xFCs", "Stratus", "Sirrus"], "answer": 0 }, { "text": "Bizans donanmas\u0131n\u0131n kulland\u0131\u011F\u0131, suyla s\xF6nmeyen \xFCnl\xFC yan\u0131c\u0131 silaha ne ad verilir?", "options": ["Molotof", "Rum ate\u015Fi", "Barut", "Napalm"], "answer": 1 }, { "text": "DNS'in temel g\xF6revi nedir?", "options": ["A\u011F h\u0131z\u0131n\u0131 \xF6l\xE7mek", "E-posta g\xF6ndermek", "Alan adlar\u0131n\u0131 IP adreslerine \xE7evirmek", "Dosya \u015Fifrelemek"], "answer": 2 }, { "text": "Anadolu Sel\xE7uklu Devleti hangi y\u0131l sona ermi\u015Ftir?", "options": ["1176", "1243", "1308", "1453"], "answer": 2 }, { "text": "Galen hangi metalin ba\u015Fl\u0131ca cevheridir?", "options": ["Kur\u015Fun", "C\u0131va", "Nikel", "Kalay"], "answer": 0 }, { "text": "N\xF6trinonun varl\u0131\u011F\u0131n\u0131 1930'da \xF6ng\xF6ren fizik\xE7i kimdir?", "options": ["Wolfgang Pauli", "Enrico Fermi", "James Chadwick", "Niels Bohr"], "answer": 0 }, { "text": "Meml\xFCk Sultan\u0131 Baybars'\u0131n 1277'de Mo\u011Follar\u0131 yendi\u011Fi sava\u015F hangisidir?", "options": ["K\xF6seda\u011F Sava\u015F\u0131", "Ayn Calut Sava\u015F\u0131", "Yass\u0131\xE7emen Sava\u015F\u0131", "Elbistan Sava\u015F\u0131"], "answer": 3 }, { "text": "\u0130nsan\u0131n sesleri alg\u0131lamas\u0131n\u0131 sa\u011Flayan duyu organ\u0131 hangisidir?", "options": ["Dil", "Burun", "Kulak", "Deri"], "answer": 2 }, { "text": "Kot pantolon kuma\u015F\u0131 genellikle hangi bitkinin lifinden yap\u0131l\u0131r?", "options": ["J\xFCt", "Pamuk", "Keten", "Kenevir"], "answer": 1 }, { "text": "Kalahari \xC7\xF6l\xFC Afrika'n\u0131n hangi kesiminde yer al\u0131r?", "options": ["G\xFCneyinde", "Do\u011Fusunda", "Kuzeyinde", "Bat\u0131s\u0131nda"], "answer": 0 }, { "text": "Yeti\u015Fkin bir insan\u0131n v\xFCcudunda yakla\u015F\u0131k ka\xE7 litre kan bulunur?", "options": ["1", "5", "12", "20"], "answer": 1 }, { "text": "2 \xFCzeri 7 ka\xE7t\u0131r?", "options": ["49", "64", "128", "256"], "answer": 2 }, { "text": "\u0130nternet ba\u011Flant\u0131 h\u0131z\u0131 genellikle hangi birimle ifade edilir?", "options": ["GHz", "rpm", "dpi", "Mbps"], "answer": 3 }, { "text": "\u0130lahi Komedya'n\u0131n yazar\u0131 kimdir?", "options": ["Machiavelli", "Boccaccio", "Petrarca", "Dante Alighieri"], "answer": 3 }, { "text": "Mavi Tuna Valsi'nin bestecisi kimdir?", "options": ["Johann Strauss", "Fr\xE9d\xE9ric Chopin", "Franz Leh\xE1r", "Franz Liszt"], "answer": 0 }, { "text": "Matematikte t\xFCrevi kendisine e\u015Fit olan tek \xFCsl\xFC fonksiyon hangisidir?", "options": ["2^x", "10^x", "x\xB2", "e^x"], "answer": 3 }, { "text": "Hem Karadeniz'e hem Marmara Denizi'ne k\u0131y\u0131s\u0131 olan ilimiz hangisidir?", "options": ["Kocaeli", "Tekirda\u011F", "Sakarya", "Bursa"], "answer": 0 }, { "text": "Mimar Sinan hangi ilimizin A\u011F\u0131rnas k\xF6y\xFCnde do\u011Fmu\u015Ftur?", "options": ["Ni\u011Fde", "Nev\u015Fehir", "Kayseri", "Sivas"], "answer": 2 }, { "text": "Edirne'deki \xDC\xE7 \u015Eerefeli Camii'yi yapt\u0131ran padi\u015Fah kimdir?", "options": ["Fatih Sultan Mehmed", "I. Murad", "II. Murad", "II. Bayezid"], "answer": 2 }, { "text": "Filipinler'in y\xFCz\xF6l\xE7\xFCm\xFC en b\xFCy\xFCk adas\u0131 hangisidir?", "options": ["Palawan", "Cebu", "Luzon", "Mindanao"], "answer": 2 }, { "text": "III. Mehmed'in 1596 Macaristan seferinde ald\u0131\u011F\u0131 kale hangisidir?", "options": ["E\u011Fri", "Budin", "Zigetvar", "Belgrad"], "answer": 0 }, { "text": "Senegal'in ba\u015Fkenti Dakar hangi yar\u0131mada \xFCzerinde kuruludur?", "options": ["Somali Yar\u0131madas\u0131", "\xDCmit Burnu Yar\u0131madas\u0131", "Sina Yar\u0131madas\u0131", "Ye\u015Fil Burun Yar\u0131madas\u0131"], "answer": 3 }, { "text": "Toplama i\u015Flemini g\xF6steren sembol hangisidir?", "options": ["\xD7", "\u2212", "\xF7", "+"], "answer": 3 }, { "text": "Nab\u0131z genellikle v\xFCcudun hangi b\xF6lgesinden parmakla \xF6l\xE7\xFCl\xFCr?", "options": ["Avu\xE7 i\xE7i", "Diz", "Dirsek ucu", "El bile\u011Fi"], "answer": 3 }, { "text": "Hangisi asidik bir maddedir?", "options": ["Sirke", "Sabun", "Kabartma tozu", "\xC7ama\u015F\u0131r sodas\u0131"], "answer": 0 }, { "text": "Oda s\u0131cakl\u0131\u011F\u0131nda s\u0131v\u0131 halde bulunan metal hangisidir?", "options": ["Bak\u0131r", "Demir", "Kur\u015Fun", "C\u0131va"], "answer": 3 }, { "text": "log\u2082(64) ka\xE7t\u0131r?", "options": ["5", "6", "7", "8"], "answer": 1 }, { "text": "A\u015Fa\u011F\u0131daki \xFClkelerden hangisinin Balt\u0131k Denizi'ne k\u0131y\u0131s\u0131 vard\u0131r?", "options": ["Polonya", "Avusturya", "Belarus", "\xC7ekya"], "answer": 0 }, { "text": "\u0130nsan\u0131n Ay'a ilk ayak bast\u0131\u011F\u0131 Apollo 11 g\xF6revi hangi y\u0131l ger\xE7ekle\u015Fmi\u015Ftir?", "options": ["1957", "1961", "1969", "1975"], "answer": 2 }, { "text": "Alternatif ak\u0131m (AC) sistemini savunan ve geli\u015Ftiren mucit kimdir?", "options": ["James Watt", "Thomas Edison", "Guglielmo Marconi", "Nikola Tesla"], "answer": 3 }, { "text": "J\xFCl Sezar'\u0131n ordusuyla ge\xE7erek Roma'da i\xE7 sava\u015F\u0131 ba\u015Flatt\u0131\u011F\u0131 \u0131rmak hangisidir?", "options": ["Rubicon", "Ren", "Tiber", "Po"], "answer": 0 }, { "text": "Osmanl\u0131 donanmas\u0131n\u0131n Akdeniz'de yayg\u0131n olarak kulland\u0131\u011F\u0131 k\xFCrekli sava\u015F gemisi hangisidir?", "options": ["Kad\u0131rga", "Kalyon", "Korvet", "F\u0131rkateyn"], "answer": 0 }, { "text": "Hangisi bir alkali metal de\u011Fildir?", "options": ["Sodyum", "Potasyum", "Lityum", "Kalsiyum"], "answer": 3 }, { "text": "1829'daki Rainhill yar\u0131\u015Fmas\u0131n\u0131 kazanan Rocket lokomotifi hangi m\xFChendis ailesinin eseridir?", "options": ["Stephenson", "Watt", "Trevithick", "Brunel"], "answer": 0 }, { "text": "Avrupa'da s\u0131n\u0131r kontrollerini kald\u0131ran Schengen Anla\u015Fmas\u0131 hangi \xFClkedeki bir k\xF6yde imzalanm\u0131\u015Ft\u0131r?", "options": ["L\xFCksemburg", "Fransa", "Bel\xE7ika", "Hollanda"], "answer": 0 }, { "text": "K\xF6\u015Felerini Hawaii, Yeni Zelanda ve Paskalya Adas\u0131'n\u0131n olu\u015Fturdu\u011Fu \xFC\xE7gen bi\xE7imli ada b\xF6lgesi hangisidir?", "options": ["Melanezya", "Polinezya", "Avustralasya", "Mikronezya"], "answer": 1 }, { "text": "Rakamlar\u0131 tersten yaz\u0131l\u0131nca ba\u015Fka bir asal say\u0131 veren en k\xFC\xE7\xFCk asal say\u0131 ka\xE7t\u0131r?", "options": ["11", "13", "17", "31"], "answer": 1 }, { "text": "Y\xFCksek binalarda insanlar\u0131 katlar aras\u0131nda ta\u015F\u0131yan icat hangisidir?", "options": ["Forklift", "Teleferik", "Asans\xF6r", "Vin\xE7"], "answer": 2 }, { "text": "'K\u0131z\u0131l Ordu' hangi devletin ordusuydu?", "options": ["Almanya", "\u0130talya", "Japonya", "Sovyetler Birli\u011Fi"], "answer": 3 }, { "text": "Safranbolu evleriyle \xFCnl\xFC ilimiz hangisidir?", "options": ["Bolu", "Zonguldak", "Karab\xFCk", "Bart\u0131n"], "answer": 2 }, { "text": "Sinir sisteminin yap\u0131 birimi olan h\xFCcre hangisidir?", "options": ["Alyuvar", "Akyuvar", "N\xF6ron", "Kas h\xFCcresi"], "answer": 2 }, { "text": "Anna Karenina roman\u0131n\u0131n yazar\u0131 kimdir?", "options": ["Nikolay Gogol", "Fyodor Dostoyevski", "Lev Tolstoy", "\u0130van Turgenyev"], "answer": 2 }, { "text": "Kam\xE7atka Yar\u0131madas\u0131 hangi \xFClkededir?", "options": ["Kanada", "Rusya", "\xC7in", "Japonya"], "answer": 1 }, { "text": "Hangi ilimiz \u0130\xE7 Anadolu B\xF6lgesi'nde yer al\u0131r?", "options": ["K\u0131r\u0131kkale", "Bilecik", "Sakarya", "Kocaeli"], "answer": 0 }, { "text": "G\xFCne\u015F'in y\xFCzey s\u0131cakl\u0131\u011F\u0131 yakla\u015F\u0131k ka\xE7 \xB0C'dir?", "options": ["5500", "550", "1.000.000", "55000"], "answer": 0 }, { "text": "'Vah\u015Fetin \xC7a\u011Fr\u0131s\u0131' roman\u0131n\u0131n yazar\u0131 kimdir?", "options": ["Ernest Hemingway", "Jack London", "Mark Twain", "John Steinbeck"], "answer": 1 }, { "text": "Haiti hangi adada yer al\u0131r?", "options": ["Jamaika", "K\xFCba", "Porto Riko", "Hispanyola"], "answer": 3 }, { "text": "Hangi yazar 'Araba Sevdas\u0131' roman\u0131n\u0131n yazar\u0131d\u0131r?", "options": ["Halit Ziya", "Nam\u0131k Kemal", "Ahmet Mithat", "Recaizade Mahmud Ekrem"], "answer": 3 }, { "text": "Fenolftalein bazik bir \xE7\xF6zeltide hangi rengi al\u0131r?", "options": ["Mavi", "Sar\u0131", "Pembe", "Ye\u015Fil"], "answer": 2 }, { "text": "D\xF6rt renk teoremine g\xF6re kom\u015Fu b\xF6lgeler farkl\u0131 renkte olacak bi\xE7imde her d\xFCzlemsel haritay\u0131 boyamaya ka\xE7 renk yeter?", "options": ["3", "4", "5", "6"], "answer": 1 }, { "text": "1 + 1/2 + 1/3 + 1/4 + ... harmonik serisi i\xE7in ne s\xF6ylenir?", "options": ["e'ye yak\u0131nsar", "\u03C0'ye yak\u0131nsar", "Iraksakt\u0131r", "2'ye yak\u0131nsar"], "answer": 2 }, { "text": "1962'de Ven\xFCs'\xFCn yan\u0131ndan ge\xE7erek bir gezegeni yak\u0131ndan inceleyen ilk ba\u015Far\u0131l\u0131 uzay arac\u0131 hangisidir?", "options": ["Mariner 2", "Venera 1", "Pioneer 10", "Mariner 4"], "answer": 0 }, { "text": "'Ormanlar kral\u0131' olarak an\u0131lan hayvan hangisidir?", "options": ["Kaplan", "Ay\u0131", "Aslan", "Fil"], "answer": 2 }, { "text": "Bilimsel bir ara\u015Ft\u0131rmada \xF6l\xE7\xFCm ve g\xF6zlemlerle toplanan bilgilere ne ad verilir?", "options": ["Yasa", "Hipotez", "Veri", "Kuram"], "answer": 2 }, { "text": "G\xFCne\u015F Sistemi'nin en k\xFC\xE7\xFCk gezegeni hangisidir?", "options": ["Mars", "Nept\xFCn", "Ven\xFCs", "Merk\xFCr"], "answer": 3 }, { "text": "Ha\xE7l\u0131lardan Kud\xFCs'\xFC geri alan Eyyubi h\xFCk\xFCmdar\u0131 kimdir?", "options": ["Baybars", "Selahaddin Eyyubi", "Nureddin Zengi", "Kutuz"], "answer": 1 }, { "text": "\u0130stanbul'un fethi hangi y\u0131l ger\xE7ekle\u015Fmi\u015Ftir?", "options": ["1071", "1299", "1453", "1517"], "answer": 2 }, { "text": "D\xFC\u015Fman\u0131 sahte geri \xE7ekilmeyle tuza\u011Fa \xE7ekip ku\u015Fatmaya dayanan eski T\xFCrk sava\u015F takti\u011Fi hangisidir?", "options": ["Turan takti\u011Fi", "Y\u0131pratma sava\u015F\u0131", "Testudo d\xFCzeni", "Falanks d\xFCzeni"], "answer": 0 }, { "text": "Elektrik direncinin birimi nedir?", "options": ["Watt", "Volt", "Ohm", "Amper"], "answer": 2 }, { "text": "Protein sentezinde bir kodon ka\xE7 n\xFCkleotitten olu\u015Fur?", "options": ["2", "3", "4", "6"], "answer": 1 }, { "text": "Bir canl\u0131n\u0131n d\u0131\u015Far\u0131dan g\xF6zlemlenebilen \xF6zelliklerinin t\xFCm\xFCne ne ad verilir?", "options": ["Karyotip", "Genom", "Genotip", "Fenotip"], "answer": 3 }, { "text": "Erzurum'da bir heyelan\u0131n vadiyi kapatmas\u0131yla olu\u015Fan ve \xFCnl\xFC bir \u015Felaleyi besleyen g\xF6l hangisidir?", "options": ["Tortum G\xF6l\xFC", "Bal\u0131k G\xF6l\xFC", "\xC7\u0131ld\u0131r G\xF6l\xFC", "Hazar G\xF6l\xFC"], "answer": 0 }, { "text": "Alan Turing'in II. D\xFCnya Sava\u015F\u0131'nda \xE7\xF6zmeye \xE7al\u0131\u015Ft\u0131\u011F\u0131 Alman \u015Fifreleme makinesi hangisidir?", "options": ["Enigma", "Lorenz", "ENIAC", "Colossus"], "answer": 0 }, { "text": "\xC7in'in son imparatoru kimdir?", "options": ["Guangxu", "Qianlong", "Kangxi", "Puyi"], "answer": 3 }, { "text": "Rachel Carson'\u0131n 'Sessiz Bahar' kitab\u0131 en \xE7ok hangi kimyasal\u0131n zararlar\u0131n\u0131 g\xFCndeme getirmi\u015Ftir?", "options": ["Kur\u015Fun", "Asbest", "DDT", "CFC"], "answer": 2 }, { "text": "12.345.679 \xD7 9 i\u015Fleminin sonucu ka\xE7t\u0131r?", "options": ["111.111.101", "99.999.999", "111.111.111", "123.456.789"], "answer": 2 }, { "text": "Butan'\u0131n resm\xEE dili hangisidir?", "options": ["Dzongkha", "Nepalce", "Sikkimce", "Tibet\xE7e"], "answer": 0 }, { "text": "Uzaktaki biriyle sesli olarak kar\u015F\u0131l\u0131kl\u0131 konu\u015Fmam\u0131z\u0131 sa\u011Flayan icat hangisidir?", "options": ["Telefon", "Foto\u011Fraf makinesi", "Daktilo", "Pusula"], "answer": 0 }, { "text": "Antik Roma'da yurtta\u015Flar\u0131n bedene dolayarak giydi\u011Fi uzun giysiye ne denirdi?", "options": ["Sari", "Toga", "Kaftan", "Kimono"], "answer": 1 }, { "text": "Kutup b\xF6lgelerinde gece g\xF6ky\xFCz\xFCnde g\xF6r\xFClen renkli \u0131\u015F\u0131k perdelerine ne ad verilir?", "options": ["Kutup \u0131\u015F\u0131klar\u0131", "G\xF6kku\u015Fa\u011F\u0131", "Serap", "Hale"], "answer": 0 }, { "text": "\u0130nsan v\xFCcut h\xFCcrelerinde ka\xE7 kromozom bulunur?", "options": ["23", "44", "46", "48"], "answer": 2 }, { "text": "Futbolda bir tak\u0131m sahaya ka\xE7 oyuncuyla \xE7\u0131kar?", "options": ["9", "10", "11", "12"], "answer": 2 }, { "text": "Wright karde\u015Flerin ilk motorlu u\xE7a\u011F\u0131 itme g\xFCc\xFCn\xFC hangi par\xE7alarla sa\u011Fl\u0131yordu?", "options": ["Roketler", "Yelkenler", "Jet motorlar\u0131", "Pervaneler"], "answer": 3 }, { "text": "Pel\xE9 D\xFCnya Kupas\u0131'n\u0131 ka\xE7 kez kazanm\u0131\u015Ft\u0131r?", "options": ["1", "2", "3", "4"], "answer": 2 }, { "text": "\u0130slamiyet'i kabul eden ilk T\xFCrk h\xFCk\xFCmdar\u0131 olarak bilinen ki\u015Fi kimdir?", "options": ["Alp Arslan", "Bumin Ka\u011Fan", "Satuk Bu\u011Fra Han", "Mahmud Gazneli"], "answer": 2 }, { "text": "Tamamen Fransa topraklar\u0131nda akan en uzun nehir hangisidir?", "options": ["Sen", "Loire", "Garonne", "Rh\xF4ne"], "answer": 1 }, { "text": "Kafatas\u0131n\u0131n hareket edebilen tek kemi\u011Fi olan alt \xE7ene kemi\u011Finin t\u0131bbi ad\u0131 nedir?", "options": ["Zigoma", "Vomer", "Maksilla", "Mandibula"], "answer": 3 }, { "text": "Yeni Zelanda'n\u0131n ba\u015Fkenti neresidir?", "options": ["Wellington", "Christchurch", "Auckland", "Canberra"], "answer": 0 }, { "text": "Bir ortam\u0131n k\u0131r\u0131lma indisi hangi oranla bulunur?", "options": ["I\u015F\u0131\u011F\u0131n bo\u015Fluktaki h\u0131z\u0131 / ortamdaki h\u0131z\u0131", "I\u015F\u0131\u011F\u0131n frekans\u0131 / dalga boyu", "Gelme a\xE7\u0131s\u0131 / k\u0131r\u0131lma a\xE7\u0131s\u0131", "Ortam\u0131n yo\u011Funlu\u011Fu / suyun yo\u011Funlu\u011Fu"], "answer": 0 }, { "text": "Topkap\u0131 Saray\u0131'nda d\u0131\u015F hizmetlerin y\xFCr\xFCt\xFCld\xFC\u011F\xFC b\xF6l\xFCme ne ad verilirdi?", "options": ["Has Oda", "Birun", "Enderun", "Harem"], "answer": 1 }, { "text": "\u015Eanl\u0131urfa'daki Ta\u015F Tepeler b\xF6lgesinde yer alan, G\xF6beklitepe'ye benzer Neolitik alan hangisidir?", "options": ["Karahantepe", "Hac\u0131lar", "\xC7ay\xF6n\xFC", "A\u015F\u0131kl\u0131 H\xF6y\xFCk"], "answer": 0 }, { "text": "Ba\u015Fka bir gezegenin y\xFCzeyine 1970'te inip veri g\xF6nderen ilk uzay arac\u0131 hangisidir?", "options": ["Viking 1", "Venera 7", "Mariner 10", "Mars 3"], "answer": 1 }, { "text": "100'\xFCn yar\u0131s\u0131 ka\xE7t\u0131r?", "options": ["20", "25", "50", "200"], "answer": 2 }, { "text": "Kilimanjaro hangi k\u0131tan\u0131n en y\xFCksek da\u011F\u0131d\u0131r?", "options": ["G\xFCney Amerika", "Afrika", "Asya", "Avrupa"], "answer": 1 }, { "text": "Y\xFCz\xF6l\xE7\xFCm\xFC bak\u0131m\u0131ndan ABD'nin en b\xFCy\xFCk eyaleti hangisidir?", "options": ["Kaliforniya", "Alaska", "Montana", "Teksas"], "answer": 1 }, { "text": "Amazon Nehri hangi okyanusa d\xF6k\xFCl\xFCr?", "options": ["Atlas Okyanusu", "Pasifik Okyanusu", "Hint Okyanusu", "Arktik Okyanusu"], "answer": 0 }, { "text": "Osmanl\u0131 Devleti'nin kurucusu kimdir?", "options": ["I. Murad", "Orhan Bey", "Osman Bey", "Ertu\u011Frul Gazi"], "answer": 2 }, { "text": "Rafting parkuruyla bilinen F\u0131rt\u0131na Deresi hangi ilimizdedir?", "options": ["Rize", "Ordu", "Giresun", "Artvin"], "answer": 0 }, { "text": "Moha\xE7 Meydan Muharebesi'ni kazanan padi\u015Fah kimdir?", "options": ["Kanuni Sultan S\xFCleyman", "II. Bayezid", "Yavuz Sultan Selim", "Fatih Sultan Mehmed"], "answer": 0 }, { "text": "Euro 2008 yar\u0131 finalinde T\xFCrkiye'yi eleyen tak\u0131m hangisidir?", "options": ["Almanya", "Rusya", "H\u0131rvatistan", "\u0130spanya"], "answer": 0 }, { "text": "Sel\xE7uklularda vergi geliri hizmet kar\u015F\u0131l\u0131\u011F\u0131nda askerlere b\u0131rak\u0131lan toprak sistemine ne denir?", "options": ["Vak\u0131f", "\u0130ltizam", "M\xFClk", "\u0130kta"], "answer": 3 }, { "text": "Bal ar\u0131lar\u0131 insanlar\u0131n g\xF6remedi\u011Fi hangi \u0131\u015F\u0131\u011F\u0131 g\xF6rebilir?", "options": ["X \u0131\u015F\u0131n\u0131", "K\u0131z\u0131l\xF6tesi", "Mor\xF6tesi", "Mikrodalga"], "answer": 2 }, { "text": "Truva Sava\u015F\u0131'n\u0131n \xE7\u0131kmas\u0131nda Helena'y\u0131 ka\xE7\u0131ran Truval\u0131 prens kimdir?", "options": ["Aeneas", "Hektor", "Paris", "Priamos"], "answer": 2 }, { "text": "Preveze Deniz Sava\u015F\u0131'nda Ha\xE7l\u0131 donanmas\u0131n\u0131 y\xF6neten Cenevizli amiral kimdir?", "options": ["Don Juan", "Andrea Doria", "Kristof Kolomb", "Francis Drake"], "answer": 1 }, { "text": "Karadeniz'in derin sular\u0131nda yo\u011Fun olarak bulunan, oksijensizli\u011Fin g\xF6stergesi olan gaz hangisidir?", "options": ["Karbon monoksit", "Metan", "Hidrojen s\xFClf\xFCr", "Amonyak"], "answer": 2 }, { "text": "Pekin'i Hangzhou'ya ba\u011Flayan tarih\xEE yapay su yolu hangisidir?", "options": ["B\xFCy\xFCk Kanal", "Erie Kanal\u0131", "Kiel Kanal\u0131", "Midi Kanal\u0131"], "answer": 0 }, { "text": "1901'de ilk Nobel Kimya \xD6d\xFCl\xFC'n\xFC kazanan Hollandal\u0131 kimyager kimdir?", "options": ["Wilhelm Ostwald", "Hendrik Lorentz", "Jacobus van 't Hoff", "Svante Arrhenius"], "answer": 2 }, { "text": "G\xF6rme duyusunu hangi organ\u0131m\u0131z sa\u011Flar?", "options": ["Burun", "Kulak", "Dil", "G\xF6z"], "answer": 3 }, { "text": "Niagara \u015Eelalesi hangi iki \xFClkenin s\u0131n\u0131r\u0131ndad\u0131r?", "options": ["ABD ve Meksika", "Kanada ve Gr\xF6nland", "Brezilya ve Arjantin", "ABD ve Kanada"], "answer": 3 }, { "text": "Tren raylar\u0131 aras\u0131nda k\xFC\xE7\xFCk bo\u015Fluklar b\u0131rak\u0131lmas\u0131n\u0131n nedeni nedir?", "options": ["Raylar\u0131 hafifletmek", "Is\u0131yla genle\u015Fmeye yer a\xE7mak", "Tekerleklerin sesini art\u0131rmak", "Ya\u011Fmur suyunu ak\u0131tmak"], "answer": 1 }, { "text": "En uzun boylu hayvan hangisidir?", "options": ["Deve", "Fil", "Deveku\u015Fu", "Z\xFCrafa"], "answer": 3 }, { "text": "15 \xD7 15 i\u015Fleminin sonucu ka\xE7t\u0131r?", "options": ["215", "225", "235", "255"], "answer": 1 }, { "text": "17'nin karesi ka\xE7t\u0131r?", "options": ["269", "279", "289", "299"], "answer": 2 }, { "text": "Formula 1 T\xFCrkiye Grand Prix'si hangi pistte yap\u0131lm\u0131\u015Ft\u0131r?", "options": ["Spa-Francorchamps", "\u0130stanbul Park", "Monza", "Silverstone"], "answer": 1 }, { "text": "Kandaki kalsiyum d\xFCzeyini y\xFCkselten hormon hangisidir?", "options": ["\u0130ns\xFClin", "Paratiroit hormonu", "Oksitosin", "Adrenalin"], "answer": 1 }, { "text": "Pers h\xFCk\xFCmdarlar\u0131 i\xE7in kullan\u0131lan, 'krallar kral\u0131' anlam\u0131na gelen unvan hangisidir?", "options": ["Firavun", "Sezar", "\u015Eahin\u015Fah", "Ka\u011Fan"], "answer": 2 }, { "text": "Kutup b\xF6lgelerinde y\u0131l boyunca donmu\u015F kalan topra\u011Fa ne ad verilir?", "options": ["Permafrost", "Tundra", "L\xF6s", "Buzul"], "answer": 0 }, { "text": "T\xFCrkiye'nin en \xE7ok m\u0131s\u0131r \xFCreten b\xF6lgesi hangisidir?", "options": ["Karadeniz", "Marmara", "Akdeniz", "Ege"], "answer": 2 }, { "text": "Cebindeki \xE7ikolatan\u0131n radar cihaz\u0131n\u0131n yan\u0131nda eridi\u011Fini fark ederek mikrodalga f\u0131r\u0131n\u0131 geli\u015Ftiren m\xFChendis kimdir?", "options": ["Nikola Tesla", "Thomas Edison", "Percy Spencer", "Willis Carrier"], "answer": 2 }, { "text": "Bayburt'un plaka kodu ka\xE7t\u0131r?", "options": ["66", "69", "72", "75"], "answer": 1 }, { "text": "Ahtapotlar\u0131n derisinde h\u0131zl\u0131 renk de\u011Fi\u015Fimini sa\u011Flayan pigment h\xFCcrelerine ne ad verilir?", "options": ["L\xF6kosit", "Kondrosit", "Kromatofor", "Knidosit"], "answer": 2 }, { "text": "Sel\xE7uklularda adalet i\u015Flerinde sultan ad\u0131na g\xF6rev yapan yetkili hangisidir?", "options": ["Emir-i Candar", "Emir-i Dad", "Emir-i Alem", "Emir-i Ahur"], "answer": 1 }, { "text": "Bir karenin ka\xE7 k\xF6\u015Fesi vard\u0131r?", "options": ["3", "4", "5", "6"], "answer": 1 }, { "text": "Vancouver hangi \xFClkededir?", "options": ["Avustralya", "\u0130ngiltere", "ABD", "Kanada"], "answer": 3 }, { "text": "Titanik hangi y\u0131l batm\u0131\u015Ft\u0131r?", "options": ["1898", "1905", "1912", "1920"], "answer": 2 }, { "text": "Hangi ku\u015F u\xE7amaz?", "options": ["Kartal", "Leylek", "Penguen", "Bayku\u015F"], "answer": 2 }, { "text": "Metan gaz\u0131n\u0131n form\xFCl\xFC nedir?", "options": ["CH4", "C2H6", "CO2", "C2H4"], "answer": 0 }, { "text": "Bizans d\xF6neminde at arabas\u0131 yar\u0131\u015Flar\u0131n\u0131n yap\u0131ld\u0131\u011F\u0131 bug\xFCnk\xFC Sultanahmet Meydan\u0131'n\u0131n o d\xF6nemki ad\u0131 nedir?", "options": ["Akropolis", "Hipodrom", "Agora", "Forum"], "answer": 1 }, { "text": "tan 45\xB0 ka\xE7t\u0131r?", "options": ["\u221A3", "1/2", "1", "0"], "answer": 2 }, { "text": "Kubadabad Saray\u0131 hangi g\xF6l\xFCn k\u0131y\u0131s\u0131ndad\u0131r?", "options": ["Burdur G\xF6l\xFC", "Van G\xF6l\xFC", "E\u011Firdir G\xF6l\xFC", "Bey\u015Fehir G\xF6l\xFC"], "answer": 3 }, { "text": "\xC7i\xE7ekte polenlerin \xFCretildi\u011Fi k\u0131s\u0131m hangisidir?", "options": ["\xC7anak yaprak", "Yumurtal\u0131k", "Ba\u015F\xE7\u0131k", "Di\u015Ficik borusu"], "answer": 2 }, { "text": "Mozambik Kanal\u0131, Afrika anakaras\u0131n\u0131 hangi adadan ay\u0131r\u0131r?", "options": ["Madagaskar", "Zanzibar", "Sri Lanka", "Mauritius"], "answer": 0 }, { "text": "Orfeus Yunan mitolojisinde hangi sanatla ili\u015Fkilendirilir?", "options": ["M\xFCzik", "Heykel", "Tiyatro", "Resim"], "answer": 0 }, { "text": "Edirne'de dar\xFC\u015F\u015Fifas\u0131nda m\xFCzikle tedavi yap\u0131ld\u0131\u011F\u0131 bilinen, bug\xFCn Sa\u011Fl\u0131k M\xFCzesi olan k\xFClliye hangisidir?", "options": ["Muradiye K\xFClliyesi", "S\xFCleymaniye K\xFClliyesi", "Selimiye K\xFClliyesi", "II. Bayezid K\xFClliyesi"], "answer": 3 }, { "text": "Kongo'nun ba\u011F\u0131ms\u0131zl\u0131k sonras\u0131 ilk h\xFCk\xFBmet ba\u015Fkan\u0131 olan ve 1961'de \xF6ld\xFCr\xFClen lider kimdir?", "options": ["Mobutu Sese Seko", "Patrice Lumumba", "Kwame Nkrumah", "Jomo Kenyatta"], "answer": 1 }, { "text": "Pauli d\u0131\u015Farlama ilkesine uyan, bu\xE7uklu spinli par\xE7ac\u0131klara ne ad verilir?", "options": ["Fermiyon", "Bozon", "Gluon", "Foton"], "answer": 0 }, { "text": "\u03C0 say\u0131s\u0131n\u0131n a\u015Fk\u0131n (transandant) oldu\u011Funu 1882'de kan\u0131tlayan matematik\xE7i kimdir?", "options": ["Georg Cantor", "Ferdinand von Lindemann", "Charles Hermite", "Felix Klein"], "answer": 1 }, { "text": "Yumurtadan yeni \xE7\u0131km\u0131\u015F tavuk yavrusuna ne ad verilir?", "options": ["Tay", "Enik", "Civciv", "Kuzu"], "answer": 2 }, { "text": "Ekmek hamurunun kabarmas\u0131n\u0131 sa\u011Flayan canl\u0131 hangisidir?", "options": ["Maya", "K\xFCf", "Vir\xFCs", "Yosun"], "answer": 0 }, { "text": "Demir tozlar\u0131 bir \xE7ubuk m\u0131knat\u0131s\u0131n en \xE7ok hangi b\xF6lgesinde toplan\u0131r?", "options": ["Her yerinde e\u015Fit", "U\xE7lar\u0131nda (kutuplar\u0131nda)", "Hi\xE7bir yerinde", "Tam ortas\u0131nda"], "answer": 1 }, { "text": "Gemi ve u\xE7aklar\u0131 radyo dalgalar\u0131yla uzaktan alg\u0131lamay\u0131 sa\u011Flayan sistem hangisidir?", "options": ["Periskop", "Radar", "Pusula", "Sonar"], "answer": 1 }, { "text": "8 gram radyoaktif maddenin yar\u0131 \xF6mr\xFC 2 g\xFCnd\xFCr. 6 g\xFCn sonra ka\xE7 gram kal\u0131r?", "options": ["0,5", "1", "2", "4"], "answer": 1 }, { "text": "Periyodik tabloda 1A grubundaki lityum, sodyum ve potasyum gibi metallere ne denir?", "options": ["Ge\xE7i\u015F metalleri", "Halojenler", "Alkali metaller", "Toprak alkali metaller"], "answer": 2 }]);

// arena-solo-milyoner.mjs
var GOAL = 15;
var LIVES = 3;
var TTL = 24 * 36e5;
var result2 = /* @__PURE__ */ __name((status3, result5) => ({ status: status3, result: result5 }), "result");
var own = /* @__PURE__ */ __name((o, k) => Object.hasOwn(o, k), "own");
var obj = /* @__PURE__ */ __name((o) => o && typeof o === "object" && !Array.isArray(o), "obj");
var int = /* @__PURE__ */ __name((n) => Number.isSafeInteger(n) && n >= 0, "int");
var ident = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[A-Za-z0-9_-]{22,96}$/.test(x), "ident");
var runId = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[a-f0-9]{32}$/.test(x), "runId");
var uidOk = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[A-Za-z0-9_-]{6,128}$/.test(x), "uidOk");
var newId = /* @__PURE__ */ __name(() => crypto.randomUUID().replace(/-/g, ""), "newId");
var validMode = /* @__PURE__ */ __name((d, m) => d?.mode === m && typeof d.walletCAS === "function" && (m === "live" || m === "license"), "validMode");
var isTest = /* @__PURE__ */ __name((m) => m === "license", "isTest");
function ledger2(prior, mode) {
  const version = isTest(mode) ? 2 : 3;
  let x = prior === null ? { version, gold: 0, diamonds: 0, continues: 0, goldDebt: 0, diamondsDebt: 0, receipts: {}, spends: {}, subscriptions: {}, welcome: false } : { ...prior, receipts: prior.receipts ?? {}, spends: prior.spends ?? {}, subscriptions: prior.subscriptions ?? {} };
  if (x.version !== version || !["gold", "diamonds", "continues", "goldDebt", "diamondsDebt"].every((k) => int(x[k])) || !["receipts", "spends", "subscriptions"].every((k) => obj(x[k])) || typeof x.welcome !== "boolean") throw Error("invalid_solo_wallet");
  if (x.soloRun !== void 0 && x.soloRun !== null) {
    const priorRun = x.soloRun, r = { ...priorRun, actions: priorRun.actions ?? {}, usedLosses: priorRun.usedLosses ?? {}, lossId: priorRun.lossId ?? null, lastResult: priorRun.lastResult ?? null };
    if (!obj(r) || !runId(r.runId) || !ident(r.startAction) || !Array.isArray(r.order) || r.order.length !== SOLO_QUESTIONS.length || new Set(r.order).size !== r.order.length || r.order.some((i) => !int(i) || i >= SOLO_QUESTIONS.length) || !int(r.cursor) || r.cursor > r.order.length || !int(r.correct) || r.correct > GOAL || !int(r.lives) || r.lives > LIVES || !["active", "lost", "won", "expired"].includes(r.phase) || !int(r.expiresAt) || !obj(r.actions) || Object.keys(r.actions).length > SOLO_QUESTIONS.length * 2 || !obj(r.usedLosses) || r.lossId !== null && !runId(r.lossId)) throw Error("invalid_solo_run");
    x = { ...x, soloRun: r };
  }
  return x;
}
__name(ledger2, "ledger");
function phase(r, now) {
  return !r ? null : r.expiresAt <= now || r.cursor >= r.order.length && r.phase !== "won" ? "expired" : r.phase;
}
__name(phase, "phase");
function qid(r) {
  return r.runId + "_" + r.cursor;
}
__name(qid, "qid");
function view(wallet, mode, now, extra = {}) {
  const r = wallet.soloRun, p = phase(r, now), q = p === "active" ? SOLO_QUESTIONS[r.order[r.cursor]] : null;
  return { ok: true, testOnly: isTest(mode), run: r ? { runId: r.runId, phase: p, lives: r.lives, correct: r.correct, goal: GOAL, question: q ? { id: qid(r), text: q.text, options: q.options.slice() } : null, lossId: p === "lost" ? r.lossId : null, lastResult: r.lastResult ?? null } : null, gold: wallet.gold, diamonds: wallet.diamonds, continues: wallet.continues, goldDebt: wallet.goldDebt, diamondsDebt: wallet.diamondsDebt, ...extra };
}
__name(view, "view");
function shuffled() {
  const ids = SOLO_QUESTIONS.map((_, i) => i);
  let random = crypto.getRandomValues(new Uint32Array(ids.length));
  for (let i = ids.length - 1; i > 0; i--) {
    const j = random[i] % (i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
__name(shuffled, "shuffled");
function failValue(error) {
  return { next: null, value: { error } };
}
__name(failValue, "failValue");
function finish(mode, value) {
  return value?.error ? result2(409, { testOnly: isTest(mode), ...value }) : result2(200, value);
}
__name(finish, "finish");
function knownAction(r, id, signature) {
  if (!own(r.actions, id)) return null;
  return r.actions[id] === signature ? "duplicate" : "conflict";
}
__name(knownAction, "knownAction");
function soloItems() {
  return Object.freeze({ ...CONTINUES, diamond_to_gold: Object.freeze({ diamonds: 5, gold: 250 }) });
}
__name(soloItems, "soloItems");
async function soloState({ uid, mode }, d, now = Date.now()) {
  if (!validMode(d, mode) || !uidOk(uid) || !int(now)) return result2(403, { error: "solo_unavailable" });
  try {
    return finish(mode, await d.walletCAS(uid, "", (prior) => ({ next: null, value: view(ledger2(prior, mode), mode, now) })));
  } catch {
    return result2(503, { error: "solo_unavailable" });
  }
}
__name(soloState, "soloState");
async function soloStart({ uid, mode, actionId, previousRunId }, d, now = Date.now()) {
  if (!validMode(d, mode) || !uidOk(uid) || !ident(actionId) || !(previousRunId === null || runId(previousRunId)) || !int(now)) return result2(400, { error: "invalid_solo_start" });
  const init = { runId: newId(), startAction: actionId, order: shuffled(), cursor: 0, lives: LIVES, correct: 0, phase: "active", lossId: null, expiresAt: now + TTL, actions: {}, usedLosses: {}, lastResult: null };
  try {
    return finish(mode, await d.walletCAS(uid, "", (prior) => {
      const w = ledger2(prior, mode), old = w.soloRun, p = phase(old, now);
      if (old?.startAction === actionId) return { next: null, value: view(w, mode, now, { duplicate: true }) };
      if (old && (!previousRunId || old.runId !== previousRunId || p === "active")) return { next: null, value: view(w, mode, now, { resumed: true }) };
      if (!old && previousRunId !== null) return failValue("solo_run_changed");
      const next = { ...w, soloRun: init };
      return { next, value: view(next, mode, now) };
    }));
  } catch {
    return result2(503, { error: "solo_start_pending" });
  }
}
__name(soloStart, "soloStart");
async function soloAnswer({ uid, mode, actionId, runId: id, questionId, choice }, d, now = Date.now()) {
  if (!validMode(d, mode) || !uidOk(uid) || !ident(actionId) || !runId(id) || typeof questionId !== "string" || questionId.length > 44 || !Number.isInteger(choice) || choice < 0 || choice > 3 || !int(now)) return result2(400, { error: "invalid_solo_answer" });
  const lossId = newId(), sig = "answer:" + questionId + ":" + choice;
  try {
    return finish(mode, await d.walletCAS(uid, "", (prior) => {
      let w = ledger2(prior, mode), r = w.soloRun;
      if (!r || r.runId !== id) return failValue("solo_run_changed");
      const prev = knownAction(r, actionId, sig);
      if (prev) return prev === "duplicate" ? { next: null, value: view(w, mode, now, { duplicate: true }) } : failValue("solo_action_conflict");
      if (phase(r, now) !== "active" || qid(r) !== questionId) return failValue("solo_question_changed");
      const q = SOLO_QUESTIONS[r.order[r.cursor]], ok = choice === q.answer;
      let lives = r.lives - (ok ? 0 : 1), correct = r.correct + (ok ? 1 : 0), cursor = r.cursor + 1;
      const nextPhase = correct >= GOAL ? "won" : cursor >= r.order.length ? "expired" : lives === 0 ? "lost" : "active";
      r = { ...r, lives, correct, cursor, phase: nextPhase, lossId: nextPhase === "lost" ? lossId : null, lastResult: { correct: ok, answer: q.options[q.answer] }, actions: { ...r.actions, [actionId]: sig } };
      const next = { ...w, soloRun: r };
      return { next, value: view(next, mode, now) };
    }));
  } catch {
    return result2(503, { error: "solo_answer_pending" });
  }
}
__name(soloAnswer, "soloAnswer");
async function soloContinue({ uid, mode, actionId, runId: id, lossId }, d, now = Date.now()) {
  if (!validMode(d, mode) || !uidOk(uid) || !ident(actionId) || !runId(id) || !runId(lossId) || !int(now)) return result2(400, { error: "invalid_solo_continue" });
  const sig = "continue:" + lossId;
  try {
    return finish(mode, await d.walletCAS(uid, "", (prior) => {
      let w = ledger2(prior, mode), r = w.soloRun;
      if (!r || r.runId !== id) return failValue("solo_run_changed");
      const prev = knownAction(r, actionId, sig);
      if (prev) return prev === "duplicate" ? { next: null, value: view(w, mode, now, { duplicate: true }) } : failValue("solo_action_conflict");
      if (own(r.usedLosses, lossId)) return { next: null, value: view(w, mode, now, { duplicate: true }) };
      if (phase(r, now) !== "lost" || r.lives !== 0 || r.lossId !== lossId) return failValue("solo_continue_not_authorized");
      if (w.goldDebt || w.diamondsDebt || w.continues < 1) return failValue("solo_continue_unavailable");
      r = { ...r, lives: LIVES, phase: "active", lossId: null, lastResult: null, actions: { ...r.actions, [actionId]: sig }, usedLosses: { ...r.usedLosses, [lossId]: true } };
      const next = { ...w, continues: w.continues - 1, soloRun: r };
      return { next, value: view(next, mode, now) };
    }));
  } catch {
    return result2(503, { error: "solo_continue_pending" });
  }
}
__name(soloContinue, "soloContinue");
async function soloExchange({ uid, mode, actionId, item }, d, now = Date.now()) {
  const items = soloItems();
  if (!validMode(d, mode) || !uidOk(uid) || !ident(actionId) || typeof item !== "string" || !own(items, item) || !int(now)) return result2(400, { error: "invalid_solo_exchange" });
  const p = items[item], hash = await digest("exchange:" + actionId);
  try {
    return finish(mode, await d.walletCAS(uid, hash, (prior) => {
      const w = ledger2(prior, mode), old = w.spends[hash];
      if (old) return old.item === item ? { next: null, value: view(w, mode, now, { duplicate: true }) } : failValue("solo_action_conflict");
      if (w.goldDebt || w.diamondsDebt) return failValue("wallet_debt");
      let next;
      if (item === "diamond_to_gold") {
        if (w.diamonds < p.diamonds || !int(w.gold + p.gold)) return failValue("insufficient_diamonds");
        next = { ...w, diamonds: w.diamonds - p.diamonds, gold: w.gold + p.gold, spends: { ...w.spends, [hash]: { item, diamonds: p.diamonds, gold: p.gold } } };
      } else {
        if (w.gold < p.cost || !int(w.continues + p.rights)) return failValue("insufficient_gold");
        next = { ...w, gold: w.gold - p.cost, continues: w.continues + p.rights, spends: { ...w.spends, [hash]: { item, cost: p.cost, rights: p.rights } } };
      }
      return { next, value: view(next, mode, now) };
    }));
  } catch {
    return result2(503, { error: "solo_exchange_pending" });
  }
}
__name(soloExchange, "soloExchange");
var exact = /* @__PURE__ */ __name((obj4, keys) => obj4 && typeof obj4 === "object" && !Array.isArray(obj4) && Object.keys(obj4).length === keys.length && keys.every((k) => own(obj4, k)), "exact");
async function routeSolo({ uid, mode, method, path, body }, d, now = Date.now()) {
  if (method === "GET" && path === "/state") return soloState({ uid, mode }, d, now);
  if (method !== "POST") return result2(404, { error: "not_found" });
  const shape = { "/start": ["actionId", "previousRunId"], "/answer": ["actionId", "runId", "questionId", "choice"], "/continue": ["actionId", "runId", "lossId"], "/exchange": ["actionId", "item"] }[path];
  if (!shape) return result2(404, { error: "not_found" });
  if (!exact(body, shape)) return result2(400, { error: "invalid_solo_action" });
  const args = { ...body, uid, mode };
  return path === "/start" ? soloStart(args, d, now) : path === "/answer" ? soloAnswer(args, d, now) : path === "/continue" ? soloContinue(args, d, now) : soloExchange(args, d, now);
}
__name(routeSolo, "routeSolo");

// arena-billing-server.mjs
var APK = "com.fatihkoc.arena.mobile";
var GOLD_PACKS = Object.freeze({ altin100: 100, altin550: 550, altin1200: 1200 });
var getPack = /* @__PURE__ */ __name((id) => Object.prototype.hasOwnProperty.call(GOLD_PACKS, id) ? GOLD_PACKS[id] : 0, "getPack");
async function digest(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(digest, "digest");
var accountId = /* @__PURE__ */ __name((uid) => digest("arena-play-billing-v1:" + uid), "accountId");
var response = /* @__PURE__ */ __name((status3, result5) => ({ status: status3, result: result5 }), "response");
async function verifyAndGrant({ uid, productId, token, testOnly }, deps) {
  if (typeof uid !== "string" || !uid || uid.length > 128 || /[.#$\[\]/]/.test(uid) || !getPack(productId) || typeof token !== "string" || token.length < 12 || token.length > 4096 || /[\s\x00-\x1f]/.test(token)) return response(400, { error: "invalid_receipt" });
  const hash = await digest(token);
  const account = await accountId(uid);
  let purchase;
  try {
    purchase = await deps.getPlayPurchase(productId, token);
  } catch {
    return response(502, { error: "play_verification_unavailable" });
  }
  if (!purchase || purchase.productId && purchase.productId !== productId || purchase.obfuscatedExternalAccountId !== account) return response(403, { error: "receipt_account_mismatch" });
  if (testOnly !== true || purchase.purchaseType !== 0) return response(403, { error: "only_license_testing_enabled" });
  if (purchase.purchaseState === 1) {
    try {
      const reversed = await reverseLicenseReceipt(uid, hash, productId, deps);
      return response(409, { error: "purchase_canceled", gold: reversed.gold, debt: reversed.debt });
    } catch {
      return response(503, { error: "refund_reconciliation_pending" });
    }
  }
  if (purchase.purchaseState !== 0 || Number(purchase.quantity ?? 1) !== 1) return response(409, { error: "not_fulfilled" });
  if (purchase.consumptionState !== 0 && purchase.consumptionState !== 1) return response(409, { error: "invalid_consumption_state" });
  let ledger4;
  try {
    ledger4 = await deps.walletCAS(uid, hash, (prior) => {
      const data = validateLedger(prior);
      if (Object.prototype.hasOwnProperty.call(data.receipts, hash)) {
        const receipt = data.receipts[hash];
        if (receipt.product !== productId || receipt.amount !== getPack(productId)) throw Error("receipt_conflict");
        if (receipt.refunded === true) throw Error("receipt_already_reversed");
        return { next: null, value: { gold: data.gold, alreadyGranted: true } };
      }
      if (purchase.consumptionState !== 0) throw Error("consumed_without_ledger");
      const amount = getPack(productId), repay = Math.min(data.debt, amount);
      const gold = data.gold + amount - repay, debt = data.debt - repay;
      if (!Number.isSafeInteger(gold)) throw Error("ledger_overflow");
      return { next: { ...data, gold, debt, receipts: { ...data.receipts, [hash]: { product: productId, amount, grantedAt: Date.now() } } }, value: { gold, alreadyGranted: false } };
    });
  } catch {
    return response(503, { error: "ledger_not_committed" });
  }
  if (purchase.consumptionState === 0) {
    try {
      await deps.consumePlayPurchase(productId, token);
    } catch {
      return response(503, { error: "consume_pending", gold: ledger4.gold });
    }
  } else if (purchase.consumptionState !== 1) {
    return response(503, { error: "unexpected_consumption_state" });
  }
  return response(200, { ok: true, testOnly: true, gold: ledger4.gold, alreadyGranted: ledger4.alreadyGranted });
}
__name(verifyAndGrant, "verifyAndGrant");
var TEST_COST = Object.freeze({ quiz_continue_fixture: 50 });
function validateLedger(prior) {
  const data = prior === null ? { gold: 0, debt: 0, receipts: {}, spends: {} } : prior;
  const debt = data?.debt ?? 0, receipts = data?.receipts ?? {}, spends = data?.spends ?? {};
  if (!data || !Number.isSafeInteger(data.gold) || data.gold < 0 || !Number.isSafeInteger(debt) || debt < 0 || !receipts || typeof receipts !== "object" || Array.isArray(receipts) || !spends || typeof spends !== "object" || Array.isArray(spends)) throw Error("broken_ledger");
  return { ...data, debt, receipts, spends };
}
__name(validateLedger, "validateLedger");
async function reverseLicenseReceipt(uid, hash, productId, deps) {
  if (!getPack(productId) || !/^[a-f0-9]{64}$/.test(hash)) throw Error("invalid_refund");
  return deps.walletCAS(uid, hash, (prior) => {
    const data = validateLedger(prior), receipt = data.receipts[hash];
    if (!receipt) return { next: null, value: { gold: data.gold, debt: data.debt, alreadyReversed: false } };
    if (receipt.product !== productId || receipt.amount !== getPack(productId)) throw Error("incorrect_refund");
    if (receipt.refunded === true) return { next: null, value: { gold: data.gold, debt: data.debt, alreadyReversed: true } };
    const remaining = Math.max(0, data.gold - receipt.amount), debt = data.debt + Math.max(0, receipt.amount - data.gold);
    if (!Number.isSafeInteger(debt)) throw Error("ledger_overflow");
    return { next: { ...data, gold: remaining, debt, receipts: { ...data.receipts, [hash]: { ...receipt, refunded: true, refundedAt: Date.now() } } }, value: { gold: remaining, debt, alreadyReversed: false } };
  });
}
__name(reverseLicenseReceipt, "reverseLicenseReceipt");
async function readLicenseWallet(uid, deps) {
  return deps.walletCAS(uid, "", (prior) => {
    const b = validateLedger(prior);
    return { next: null, value: { gold: b.gold, debt: b.debt } };
  });
}
__name(readLicenseWallet, "readLicenseWallet");
async function spendLicenseGold({ uid, actionId, item, testOnly }, deps) {
  if (testOnly !== true || typeof actionId !== "string" || !/^[a-zA-Z0-9_-]{22,96}$/.test(actionId) || !Object.hasOwn(TEST_COST, item))
    return response(400, { error: "invalid_test_spend" });
  const amount = TEST_COST[item], hash = await digest("spend:" + actionId);
  try {
    const value = await deps.walletCAS(uid, hash, (prior) => {
      const b = validateLedger(prior), prev = b.spends[hash];
      if (prev) {
        if (prev.item !== item || prev.amount !== amount) throw Error("spend_conflict");
        return { next: null, value: { gold: b.gold, debt: b.debt, duplicate: true } };
      }
      if (b.debt !== 0 || b.gold < amount) return { next: null, value: { gold: b.gold, debt: b.debt, insufficient: true } };
      const gold = b.gold - amount;
      return { next: { ...b, gold, spends: { ...b.spends, [hash]: { item, amount, at: Date.now() } } }, value: { gold, debt: 0, duplicate: false } };
    });
    return value.insufficient ? response(409, { error: "insufficient_test_gold", gold: value.gold, debt: value.debt }) : response(200, { ok: true, testOnly: true, ...value });
  } catch {
    return response(503, { error: "spend_not_committed" });
  }
}
__name(spendLicenseGold, "spendLicenseGold");
var playAccess = null;
async function playToken(env, { fresh = false, onStatus } = {}) {
  const now = Math.floor(Date.now() / 1e3);
  if (!fresh && playAccess && playAccess.exp > now + 90) return playAccess.token;
  const sa = JSON.parse(env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT || "");
  if (!sa.client_email || !sa.private_key) throw Error("not_configured");
  const encodeBytes = /* @__PURE__ */ __name((b) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "encodeBytes");
  const enc = /* @__PURE__ */ __name((s) => encodeBytes(new TextEncoder().encode(s)), "enc");
  const header = enc(JSON.stringify({ alg: "RS256", typ: "JWT" })), payload = enc(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3500 }));
  const data = header + "." + payload;
  const raw = Uint8Array.from(atob(sa.private_key.replace(/-----(BEGIN|END) PRIVATE KEY-----|\s/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", raw, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(data));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: data + "." + encodeBytes(new Uint8Array(sig)) }), redirect: "error", signal: AbortSignal.timeout(15e3) });
  if (typeof onStatus === "function") onStatus(r.status);
  if (!r.ok) {
    try {
      await r.body?.cancel();
    } catch {
    }
    ;
    throw Error("publisher_oauth_failed");
  }
  const j = await r.json();
  if (!j.access_token) throw Error("publisher_oauth_failed");
  if (fresh) return j.access_token;
  playAccess = { token: j.access_token, exp: now + Math.min(3500, Number(j.expires_in) || 3500) };
  return playAccess.token;
}
__name(playToken, "playToken");
function licenseProductIds(env) {
  return [...new Set((env.ARENA_PLAY_BILLING_LICENSE_TEST_PRODUCTS || "").split(",").map((x) => x.trim()).filter((id) => Object.hasOwn(CATALOG, id) || id === PREMIUM.id))];
}
__name(licenseProductIds, "licenseProductIds");
function checkoutArmed(env, uid) {
  return licenseProductIds(env).length > 0 && env.ARENA_PLAY_BILLING_LICENSE_TEST === "true" && env.ARENA_MARKET_V2_LICENSE_TEST === "true" && env.ARENA_PLAY_BILLING_CHECKOUT_ARMED === "true" && !!env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT && (env.ARENA_PLAY_BILLING_LICENSE_UIDS || "").split(",").map((x) => x.trim()).includes(uid) && (env.ARENA_PLAY_LICENSE_TESTER_VERIFIED_UIDS || "").split(",").map((x) => x.trim()).includes(uid);
}
__name(checkoutArmed, "checkoutArmed");
async function checkoutPreflight(env, uid, productId) {
  if (!checkoutArmed(env, uid)) return response(403, { error: "license_checkout_not_armed" });
  if (!licenseProductIds(env).includes(productId)) return response(403, { error: "checkout_product_not_allowed" });
  return response(200, { testOnly: true, checkoutEnabled: true, accountId: await accountId(uid), productId });
}
__name(checkoutPreflight, "checkoutPreflight");
async function serveBilling(request, env, { uid, dbAccessToken, databaseUrl }) {
  const enabled = env.ARENA_PLAY_BILLING_LICENSE_TEST === "true" && !!env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT;
  if (!enabled) return response(503, { error: "billing_not_enabled" });
  const u = new URL(request.url);
  const v2 = u.pathname.startsWith("/billing/v2/");
  if (v2 && env.ARENA_MARKET_V2_LICENSE_TEST !== "true") return response(503, { error: "market_v2_not_enabled" });
  if (v2 && u.pathname === "/billing/v2/config" && request.method === "GET") return response(200, { testOnly: true, checkoutEnabled: checkoutArmed(env, uid), allowedProducts: checkoutArmed(env, uid) ? licenseProductIds(env) : [], accountId: await accountId(uid), catalog: CATALOG, premium: PREMIUM, ultra: ULTRA, soloEnabled: true, continues: soloItems() });
  if (u.pathname === "/billing/config" && request.method === "GET") return response(200, { testOnly: true, accountId: await accountId(uid) });
  if (v2 && u.pathname === "/billing/v2/preflight" && request.method === "POST") {
    let b;
    try {
      const raw = await request.text();
      if (raw.length > 512) return response(413, { error: "large_request" });
      b = JSON.parse(raw);
    } catch {
      return response(400, { error: "bad_json" });
    }
    return checkoutPreflight(env, uid, b?.productId);
  }
  const isBalance = ["/billing/balance", "/billing/v2/balance"].includes(u.pathname) && request.method === "GET";
  const isSpend = ["/billing/spend", "/billing/v2/spend"].includes(u.pathname) && request.method === "POST";
  const isVerify = ["/billing/verify", "/billing/v2/verify"].includes(u.pathname) && request.method === "POST";
  const isSubscription = u.pathname === "/billing/v2/subscription" && request.method === "POST";
  const isSolo = u.pathname.startsWith("/billing/v2/solo/") && ["GET", "POST"].includes(request.method);
  if (!isBalance && !isSpend && !isVerify && !isSubscription && !isSolo) return response(404, { error: "not_found" });
  let body;
  if (!isBalance && !(isSolo && request.method === "GET")) try {
    const raw = await request.text();
    if (raw.length > 7e3) return response(413, { error: "large_request" });
    body = JSON.parse(raw);
  } catch {
    return response(400, { error: "bad_json" });
  }
  const deps = {
    mode: "license",
    async getPlayPurchase(product2, token) {
      const at = await playToken(env);
      const url = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + APK + "/purchases/products/" + encodeURIComponent(product2) + "/tokens/" + encodeURIComponent(token);
      const r = await fetch(url, { headers: { Authorization: "Bearer " + at }, redirect: "error", signal: AbortSignal.timeout(15e3) });
      if (!r.ok) throw Error("verification_rejected");
      return r.json();
    },
    async consumePlayPurchase(product2, token) {
      const at = await playToken(env);
      const url = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + APK + "/purchases/products/" + encodeURIComponent(product2) + "/tokens/" + encodeURIComponent(token) + ":consume";
      const r = await fetch(url, { method: "POST", headers: { Authorization: "Bearer " + at }, redirect: "error", signal: AbortSignal.timeout(15e3) });
      if (!r.ok) throw Error("consume_rejected");
    },
    async getPlaySubscription(token) {
      const at = await playToken(env);
      const url = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + APK + "/purchases/subscriptionsv2/tokens/" + encodeURIComponent(token);
      const r = await fetch(url, { headers: { Authorization: "Bearer " + at }, redirect: "error", signal: AbortSignal.timeout(15e3) });
      if (!r.ok) throw Error("subscription_verification_rejected");
      return r.json();
    },
    async acknowledgePlaySubscription(product2, token) {
      const at = await playToken(env);
      const url = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + APK + "/purchases/subscriptions/" + encodeURIComponent(product2) + "/tokens/" + encodeURIComponent(token) + ":acknowledge";
      const r = await fetch(url, { method: "POST", headers: { Authorization: "Bearer " + at, "Content-Type": "application/json" }, body: "{}", redirect: "error", signal: AbortSignal.timeout(15e3) });
      if (!r.ok) throw Error("subscription_acknowledge_rejected");
    },
    async walletCAS(uid2, hash, update) {
      const url = databaseUrl + (v2 ? "/arenaMarketV2LicenseTest/" : "/arenaBillingLicenseTest/") + encodeURIComponent(uid2) + ".json";
      const headers = { Authorization: "Bearer " + dbAccessToken };
      for (let i = 0; i < 8; i++) {
        const r = await fetch(url, { headers: { ...headers, "X-Firebase-ETag": "true" }, redirect: "error", signal: AbortSignal.timeout(12e3) });
        if (!r.ok || !r.headers.get("etag")) throw Error("wallet_read_failed");
        const { next, value } = update(await r.json());
        if (next === null) return value;
        const w = await fetch(url, { method: "PUT", headers: { ...headers, "If-Match": r.headers.get("etag"), "Content-Type": "application/json" }, body: JSON.stringify(next), redirect: "error", signal: AbortSignal.timeout(12e3) });
        if (w.ok) return value;
        if (w.status !== 412) throw Error("wallet_write_failed");
      }
      throw Error("wallet_contention");
    }
  };
  if (v2) {
    if (isSolo) return routeSolo({ uid, mode: "license", method: request.method, path: u.pathname.slice("/billing/v2/solo".length), body }, deps);
    if (isBalance) try {
      return response(200, { testOnly: true, ...await marketBalance(uid, deps) });
    } catch {
      return response(503, { error: "wallet_unavailable" });
    }
    if (isSpend) return exchangeContinues({ uid, actionId: body?.actionId, item: body?.item, testOnly: true }, deps);
    if (isSubscription) return verifyPremium({ uid, productId: body?.productId, token: body?.purchaseToken, testOnly: true }, deps);
    return verifyMarketPurchase({ uid, productId: body?.productId, token: body?.purchaseToken, testOnly: true }, deps);
  }
  if (isBalance) try {
    return response(200, { testOnly: true, ...await readLicenseWallet(uid, deps) });
  } catch {
    return response(503, { error: "wallet_unavailable" });
  }
  if (isSpend) return spendLicenseGold({ uid, actionId: body?.actionId, item: body?.item, testOnly: true }, deps);
  return verifyAndGrant({ uid, productId: body?.productId, token: body?.purchaseToken, testOnly: true }, deps);
}
__name(serveBilling, "serveBilling");

// arena-billing-owner-health.mjs
var OWNER_HEALTH_PATH = "/billing/owner/v1/publisher-health";
var ORIGINS = /* @__PURE__ */ new Set(["https://arenagame.com.tr", "https://www.arenagame.com.tr"]);
var EXPECTED_SA = "arena-play-billing@arena-mobile-1453.iam.gserviceaccount.com";
var EXPECTED_PROJECT = "arena-mobile-1453";
var PUBLISHER = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.fatihkoc.arena.mobile/purchases/voidedpurchases?maxResults=1&type=1";
var UID = /^[A-Za-z0-9_-]{6,128}$/;
var deny = /* @__PURE__ */ __name(() => ({ status: 404, result: { error: "not_found" } }), "deny");
var unavailable = /* @__PURE__ */ __name(() => ({ ok: false, oauth: false, publisher: false, publisherStatus: 0, checkoutEnabled: false }), "unavailable");
var gates = ["ARENA_PLAY_BILLING_LICENSE_TEST", "ARENA_MARKET_V2_LICENSE_TEST", "ARENA_PLAY_BILLING_CHECKOUT_ARMED", "ARENA_MARKET_V3_LIVE_FULFILLMENT", "ARENA_PLAY_BILLING_LIVE_CHECKOUT_ARMED", "ARENA_PLAY_BILLING_LIVE_RECONCILIATION_ENABLED"];
function configuration(env, now) {
  const until = Number(env?.ARENA_BILLING_OWNER_DIAGNOSTIC_EXPIRES_AT);
  return env?.ARENA_BILLING_OWNER_DIAGNOSTIC === "true" && typeof env?.ARENA_BILLING_OWNER_DIAGNOSTIC_UID === "string" && UID.test(env.ARENA_BILLING_OWNER_DIAGNOSTIC_UID) && Number.isSafeInteger(now) && Number.isSafeInteger(until) && until > now && until - now <= 6e5 && gates.every((key) => env[key] !== "true");
}
__name(configuration, "configuration");
var lastProbe = 0;
var active = false;
async function serveOwnerPublisherHealth(request, env, { verifyAccount, getPublisherToken, fetchImpl = fetch, now = Date.now(), throttle = true } = {}) {
  const u = new URL(request.url);
  if (u.pathname !== OWNER_HEALTH_PATH || u.search || u.hash || request.method !== "GET" || !ORIGINS.has(request.headers.get("Origin")) || !configuration(env, now)) return deny();
  let identity;
  try {
    identity = await verifyAccount(request, env);
  } catch {
    return deny();
  }
  if (identity?.uid !== env.ARENA_BILLING_OWNER_DIAGNOSTIC_UID || identity?.provider !== "google.com") return deny();
  if (throttle && (active || lastProbe && now - lastProbe < 3e4)) return { status: 429, result: { ...unavailable(), error: "diagnostic_rate_limited" } };
  if (throttle) {
    active = true;
    lastProbe = now;
  }
  try {
    let sa;
    try {
      sa = JSON.parse(env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT || "");
    } catch {
      return { status: 200, result: unavailable() };
    }
    if (sa?.project_id !== EXPECTED_PROJECT || sa?.client_email !== EXPECTED_SA || typeof sa.private_key !== "string" || !sa.private_key) return { status: 200, result: unavailable() };
    let accessToken;
    try {
      accessToken = await getPublisherToken(env);
    } catch {
      return { status: 200, result: unavailable() };
    }
    if (typeof accessToken !== "string" || !accessToken || accessToken.length > 8192) return { status: 200, result: unavailable() };
    try {
      const r = await fetchImpl(PUBLISHER, { method: "GET", headers: { Authorization: "Bearer " + accessToken }, redirect: "error", signal: AbortSignal.timeout(12e3) });
      try {
        await r.body?.cancel();
      } catch {
      }
      const status3 = Number.isInteger(r.status) && r.status >= 200 && r.status <= 599 ? r.status : 0, ok = r.ok === true && status3 >= 200 && status3 < 300;
      return { status: 200, result: { ok, oauth: true, publisher: ok, publisherStatus: status3, checkoutEnabled: false } };
    } catch {
      return { status: 200, result: { ...unavailable(), oauth: true } };
    }
  } finally {
    if (throttle) active = false;
  }
}
__name(serveOwnerPublisherHealth, "serveOwnerPublisherHealth");

// arena-scheduled-publisher-probe.mjs
var DB = "https://arena-mobile-1453-default-rtdb.europe-west1.firebasedatabase.app";
var ROOT = "arenaBillingOwnerProbePrivate";
var PUBLISHER2 = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.fatihkoc.arena.mobile/purchases/voidedpurchases?maxResults=1&type=1";
var SALES = ["ARENA_PLAY_BILLING_LICENSE_TEST", "ARENA_MARKET_V2_LICENSE_TEST", "ARENA_PLAY_BILLING_CHECKOUT_ARMED", "ARENA_MARKET_V3_LIVE_FULFILLMENT", "ARENA_PLAY_BILLING_LIVE_CHECKOUT_ARMED", "ARENA_PLAY_BILLING_LIVE_RECONCILIATION_ENABLED", "ARENA_BILLING_OWNER_DIAGNOSTIC"];
var idPattern = /^[a-f0-9]{32}$/;
function validStatus(s) {
  return Number.isInteger(s) && s >= 200 && s <= 599 ? s : 0;
}
__name(validStatus, "validStatus");
function validToken2(t) {
  return typeof t === "string" && t.length > 0 && t.length <= 8192;
}
__name(validToken2, "validToken");
function cronAt(ms) {
  const d = new Date(ms);
  return d.getUTCMinutes() + " " + d.getUTCHours() + " " + d.getUTCDate() + " " + (d.getUTCMonth() + 1) + " *";
}
__name(cronAt, "cronAt");
function scheduledProbeConfig(event, env, now = Date.now()) {
  const id = env?.ARENA_BILLING_SERVER_PROBE_ID, scheduled = Number(env?.ARENA_BILLING_SERVER_PROBE_SCHEDULED_AT), expires = Number(env?.ARENA_BILLING_SERVER_PROBE_EXPIRES_AT);
  if (env?.ARENA_BILLING_SERVER_PROBE_ENABLED !== "true" || typeof id !== "string" || !idPattern.test(id) || !Number.isSafeInteger(now) || !Number.isSafeInteger(scheduled) || scheduled <= 0 || scheduled % 6e4 !== 0 || !Number.isSafeInteger(expires) || expires <= scheduled || expires - scheduled > 3e5 || now < scheduled || now >= expires || event?.scheduledTime !== scheduled || event?.cron !== cronAt(scheduled) || SALES.some((k) => env[k] === "true")) return null;
  return { id, scheduled, expires, cron: cronAt(scheduled) };
}
__name(scheduledProbeConfig, "scheduledProbeConfig");
function saMatches(env) {
  try {
    const x = JSON.parse(env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT || "");
    return x.project_id === "arena-mobile-1453" && x.client_email === "arena-play-billing@arena-mobile-1453.iam.gserviceaccount.com" && typeof x.private_key === "string" && !!x.private_key;
  } catch {
    return false;
  }
}
__name(saMatches, "saMatches");
async function stopBody(r) {
  try {
    await r?.body?.cancel();
  } catch {
  }
}
__name(stopBody, "stopBody");
async function getRecord(fetchImpl, url, token) {
  const r = await fetchImpl(url, { method: "GET", headers: { Authorization: "Bearer " + token, "X-Firebase-ETag": "true" }, redirect: "error", signal: AbortSignal.timeout(8e3) });
  if (!r.ok) {
    await stopBody(r);
    return null;
  }
  const etag = r.headers.get("ETag");
  if (!etag || etag.length > 256) {
    await stopBody(r);
    return null;
  }
  const text = await r.text();
  if (text.length > 2048) return null;
  try {
    return { etag, value: JSON.parse(text) };
  } catch {
    return null;
  }
}
__name(getRecord, "getRecord");
async function putRecord(fetchImpl, url, token, etag, value) {
  const r = await fetchImpl(url, { method: "PUT", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "If-Match": etag, "X-Firebase-ETag": "true" }, body: JSON.stringify(value), redirect: "error", signal: AbortSignal.timeout(8e3) });
  const out = { ok: r.ok === true, status: validStatus(r.status), etag: r.headers.get("ETag") || "" };
  await stopBody(r);
  return out;
}
__name(putRecord, "putRecord");
async function runScheduledPublisherProbe(event, env, { getDbToken, getPublisherToken, fetchImpl = fetch, now = Date.now } = {}) {
  const cfg = scheduledProbeConfig(event, env, now());
  if (!cfg) return { attempted: false, reason: "disabled_or_outside_window" };
  const url = DB + "/" + ROOT + "/" + cfg.id + ".json";
  let token;
  try {
    token = await getDbToken(env);
    if (!validToken2(token)) return { attempted: false, reason: "private_claim_unavailable" };
  } catch {
    return { attempted: false, reason: "private_claim_unavailable" };
  }
  const marker = { schema: 1, phase: "started", scheduledAt: cfg.scheduled, startedAt: now() };
  let claim;
  try {
    if (!scheduledProbeConfig(event, env, now())) return { attempted: false, reason: "expired" };
    const old = await getRecord(fetchImpl, url, token);
    if (!old || old.value !== null) return { attempted: false, reason: "already_claimed_or_private_claim_unavailable" };
    const r = await putRecord(fetchImpl, url, token, old.etag, marker);
    if (!r.ok || r.status !== 200) return { attempted: false, reason: "already_claimed_or_private_claim_unavailable" };
    claim = r.etag;
    if (!claim || claim.length > 256) {
      const current = await getRecord(fetchImpl, url, token);
      if (!current || JSON.stringify(current.value) !== JSON.stringify(marker)) return { attempted: false, reason: "claim_readback_unavailable" };
      claim = current.etag;
    }
  } catch {
    return { attempted: false, reason: "private_claim_unavailable" };
  }
  const result5 = { ...marker, phase: "finished", finishedAt: marker.startedAt, oauth: false, oauthStatus: 0, publisher: false, publisherStatus: 0, ok: false, stage: "expired" };
  if (scheduledProbeConfig(event, env, now())) {
    if (!saMatches(env)) result5.stage = "service_account";
    else {
      let publisherToken;
      try {
        result5.stage = "oauth";
        publisherToken = await getPublisherToken(env, { fresh: true, onStatus: /* @__PURE__ */ __name((s) => {
          result5.oauthStatus = validStatus(s);
        }, "onStatus") });
        result5.oauth = validToken2(publisherToken) && result5.oauthStatus >= 200 && result5.oauthStatus < 300;
      } catch {
      }
      if (result5.oauth && scheduledProbeConfig(event, env, now())) {
        result5.stage = "publisher";
        try {
          const r = await fetchImpl(PUBLISHER2, { method: "GET", headers: { Authorization: "Bearer " + publisherToken }, redirect: "error", signal: AbortSignal.timeout(12e3) });
          result5.publisherStatus = validStatus(r.status);
          result5.publisher = r.ok === true && result5.publisherStatus >= 200 && result5.publisherStatus < 300;
          result5.ok = result5.publisher;
          await stopBody(r);
        } catch {
        }
      }
    }
  }
  result5.finishedAt = now();
  try {
    const w = await putRecord(fetchImpl, url, token, claim, result5);
    return { attempted: true, recorded: w.ok === true && w.status === 200, ok: result5.ok };
  } catch {
    return { attempted: true, recorded: false, ok: result5.ok };
  }
}
__name(runScheduledPublisherProbe, "runScheduledPublisherProbe");

// arena-billing-auth.mjs
var UID2 = /^[A-Za-z0-9_-]{6,128}$/;
var allowedProvider = /* @__PURE__ */ new Set(["google.com", "phone", "password"]);
var decode = /* @__PURE__ */ __name((s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0)))), "decode");
async function billingIdentity(token, { verifySignedToken, apiKey, fallbackApiKey, projectId, fetchImpl = fetch, now = Date.now() } = {}) {
  if (typeof token !== "string" || token.length > 8192 || !/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(token) || !apiKey && !fallbackApiKey || !projectId) return null;
  try {
    const uid = await verifySignedToken(token);
    if (typeof uid !== "string" || !UID2.test(uid)) return null;
    const p = decode(token.split(".")[1]), t = Math.floor(now / 1e3), provider = p.firebase?.sign_in_provider;
    if (p.sub !== uid || p.aud !== projectId || p.iss !== "https://securetoken.google.com/" + projectId || !Number.isSafeInteger(p.exp) || p.exp <= t || !Number.isSafeInteger(p.iat) || p.iat > t + 30 || p.iat < t - 3600 || !Number.isSafeInteger(p.auth_time) || p.auth_time > t + 30 || p.auth_time > p.iat + 30 || !allowedProvider.has(provider)) return null;
    const keys = [...new Set([apiKey, fallbackApiKey].filter((k) => typeof k === "string" && k.length > 0))];
    let users;
    for (const key of keys) {
      try {
        const r = await fetchImpl(
          "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(key),
          { method: "POST", headers: { "Content-Type": "application/json", Referer: "https://arenagame.com.tr/" }, body: JSON.stringify({ idToken: token }), redirect: "error", signal: AbortSignal.timeout(8e3) }
        );
        if (!r.ok) {
          try {
            await r.body?.cancel();
          } catch {
          }
          ;
          continue;
        }
        const body = await r.json();
        users = body?.users;
        break;
      } catch {
        continue;
      }
    }
    if (!Array.isArray(users) || users.length !== 1 || users[0].localId !== uid || users[0].disabled === true) return null;
    const since = users[0].validSince;
    if (since !== void 0 && (!/^\d{1,14}$/.test(String(since)) || !Number.isSafeInteger(Number(since)) || Number(since) > p.auth_time)) return null;
    return { uid, provider, issuedAt: p.iat };
  } catch {
    return null;
  }
}
__name(billingIdentity, "billingIdentity");
function bearerBillingToken(request) {
  const h = request.headers.get("Authorization") || "";
  return /^Bearer ([-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+)$/.exec(h)?.[1] ?? null;
}
__name(bearerBillingToken, "bearerBillingToken");

// arena-market-v3.mjs
var liveAccountId = /* @__PURE__ */ __name((uid) => digest("arena-play-billing-live-v1:" + uid), "liveAccountId");
var result3 = /* @__PURE__ */ __name((status3, value) => ({ status: status3, result: value }), "result");
var owns2 = /* @__PURE__ */ __name((o, k) => Object.prototype.hasOwnProperty.call(o, k), "owns");
var obj2 = /* @__PURE__ */ __name((o) => o && typeof o === "object" && !Array.isArray(o), "obj");
var validUid2 = /* @__PURE__ */ __name((u) => typeof u === "string" && u.length > 0 && u.length <= 128 && !/[.#$\[\]/\x00-\x1f\x7f]/.test(u), "validUid");
var validToken3 = /* @__PURE__ */ __name((t) => typeof t === "string" && t.length >= 12 && t.length <= 4096 && !/[\s\x00-\x1f]/.test(t), "validToken");
var orderOk = /* @__PURE__ */ __name((o) => typeof o === "string" && /^GPA\.[A-Za-z0-9.\-]{1,123}$/.test(o), "orderOk");
var integer2 = /* @__PURE__ */ __name((n) => Number.isSafeInteger(n) && n >= 0, "integer");
var empty2 = /* @__PURE__ */ __name(() => ({ version: 3, gold: 0, diamonds: 0, continues: 0, goldDebt: 0, diamondsDebt: 0, receipts: {}, spends: {}, subscriptions: {}, subscriptionVoids: {}, welcome: false }), "empty");
function ledger3(prior) {
  const x = prior === null ? empty2() : { ...prior, receipts: prior.receipts ?? {}, spends: prior.spends ?? {}, subscriptions: prior.subscriptions ?? {}, subscriptionVoids: prior.subscriptionVoids ?? {} };
  if (x.version !== 3 || !["gold", "diamonds", "continues", "goldDebt", "diamondsDebt"].every((k) => integer2(x[k])) || !["receipts", "spends", "subscriptions", "subscriptionVoids"].every((k) => obj2(x[k])) || typeof x.welcome !== "boolean") throw Error("invalid_live_wallet");
  return x;
}
__name(ledger3, "ledger");
function grant2(x, wallet, amount) {
  const debtKey = wallet + "Debt", repay = Math.min(x[debtKey], amount), sum = x[wallet] + amount - repay;
  if (!integer2(sum)) throw Error("overflow");
  return { ...x, [wallet]: sum, [debtKey]: x[debtKey] - repay };
}
__name(grant2, "grant");
function reverse2(x, wallet, amount) {
  const debtKey = wallet + "Debt", debt = x[debtKey] + Math.max(0, amount - x[wallet]);
  if (!integer2(debt)) throw Error("overflow");
  return { ...x, [wallet]: Math.max(0, x[wallet] - amount), [debtKey]: debt };
}
__name(reverse2, "reverse");
function status2(x, now) {
  const until = Math.max(0, ...Object.values(x.subscriptions).map((v) => v.product === PREMIUM.id && v.entitled === true && !v.replaced && integer2(v.expiry) && integer2(v.verifiedAt) ? Math.min(v.expiry, v.verifiedAt + 3e5) : 0));
  return { gold: x.gold, diamonds: x.diamonds, continues: x.continues, goldDebt: x.goldDebt, diamondsDebt: x.diamondsDebt, premium: until > now, premiumUntil: until, ultra: false, ultraUntil: 0, adFree: until > now, voiceAvailable: false, welcome: x.welcome };
}
__name(status2, "status");
var ready = /* @__PURE__ */ __name((d, enabled) => enabled === true && d?.mode === "live" && typeof d.claimToken === "function" && typeof d.walletCAS === "function" && typeof d.getClaim === "function", "ready");
var voided = /* @__PURE__ */ __name((claim, order) => orderOk(order) && Object.values(claim?.voids ?? {}).some((x) => x.orderId === order && x.quantity === 1), "voided");
var matching = /* @__PURE__ */ __name((c, uid, product2, kind) => c && c.uid === uid && c.productId === product2 && c.kind === kind, "matching");
function verifiedPurchase(v, productId, account) {
  return v && !owns2(v, "purchaseType") && v.obfuscatedExternalAccountId === account && (!v.productId || v.productId === productId) && Number(v.quantity ?? 1) === 1 && [0, 1, 2].includes(v.purchaseState);
}
__name(verifiedPurchase, "verifiedPurchase");
async function reverseInapp(d, claim, hash, order, now) {
  const p = CATALOG[claim.productId];
  return d.walletCAS(claim.uid, hash, (prior) => {
    let x = ledger3(prior), old = x.receipts[hash];
    if (old && (old.product !== claim.productId || old.wallet !== p.wallet || old.amount !== p.amount || old.orderId !== order)) throw Error("receipt_conflict");
    if (old?.refunded) return { next: null, value: { ...status2(x, now), duplicate: true } };
    if (old) x = reverse2(x, p.wallet, p.amount);
    return { next: { ...x, receipts: { ...x.receipts, [hash]: { product: claim.productId, wallet: p.wallet, amount: p.amount, orderId: order, refunded: true } } }, value: { ...status2(x, now), duplicate: false } };
  });
}
__name(reverseInapp, "reverseInapp");
async function verifyLiveMarketPurchase({ uid, productId, token, enabled = false }, d, now = Date.now()) {
  if (!ready(d, enabled)) return result3(503, { error: "live_billing_disabled" });
  if (!validUid2(uid) || !validToken3(token) || !owns2(CATALOG, productId) || !integer2(now)) return result3(400, { error: "invalid_receipt" });
  const p = CATALOG[productId], hash = await digest(token), account = await liveAccountId(uid);
  let v;
  try {
    v = await d.getPlayPurchase(productId, token);
  } catch {
    return result3(502, { error: "play_verification_failed" });
  }
  if (!verifiedPurchase(v, productId, account)) return result3(403, { error: "receipt_account_or_mode" });
  let order = orderOk(v.orderId) ? v.orderId : null;
  if (v.purchaseState === 0 && (!order || ![0, 1].includes(v.consumptionState))) return result3(409, { error: "purchase_not_available" });
  try {
    if (!await d.claimToken(hash, { uid, productId, kind: "inapp", orderId: order }, token)) return result3(403, { error: "receipt_owned_elsewhere" });
    let claim = await d.getClaim(hash);
    if (!matching(claim, uid, productId, "inapp")) throw Error("claim_missing");
    order = claim.orderId ?? order;
    if (v.purchaseState === 2 && !claim.canceled && !voided(claim, order)) return result3(409, { error: "purchase_pending" });
    if (v.purchaseState === 1 || claim.canceled || voided(claim, order)) {
      if (v.purchaseState === 1 && typeof d.markCanceled === "function") {
        claim = await d.markCanceled(hash);
        order = claim.orderId ?? order;
      }
      if (order) await reverseInapp(d, claim, hash, order, now);
      await d.markSettled(hash, true);
      return result3(409, { error: "purchase_canceled" });
    }
    if (!order) return result3(409, { error: "purchase_not_available" });
    const b = await d.walletCAS(uid, hash, (prior) => {
      let x = ledger3(prior), old = x.receipts[hash];
      if (old && (old.product !== productId || old.wallet !== p.wallet || old.amount !== p.amount || old.orderId !== order)) throw Error("receipt_conflict");
      if (old?.refunded) return { next: null, value: { error: "receipt_revoked" } };
      if (old) return { next: null, value: { ...status2(x, now), duplicate: true } };
      if (v.consumptionState !== 0) throw Error("consumed_without_durable_ledger");
      x = grant2(x, p.wallet, p.amount);
      return { next: { ...x, receipts: { ...x.receipts, [hash]: { product: productId, wallet: p.wallet, amount: p.amount, orderId: order, refunded: false } } }, value: { ...status2(x, now), duplicate: false } };
    });
    if (b.error) return result3(409, b);
    if (v.consumptionState === 0) {
      let fresh;
      try {
        fresh = await d.getPlayPurchase(productId, token);
      } catch {
        return result3(503, { error: "consume_pending" });
      }
      if (!verifiedPurchase(fresh, productId, account) || fresh.orderId !== order) return result3(503, { error: "consume_pending" });
      claim = await d.getClaim(hash);
      if (fresh.purchaseState === 1 || claim.canceled || voided(claim, order)) {
        if (fresh.purchaseState === 1 && typeof d.markCanceled === "function") claim = await d.markCanceled(hash);
        await reverseInapp(d, claim, hash, order, now);
        await d.markSettled(hash, true);
        return result3(409, { error: "purchase_canceled" });
      }
      if (fresh.purchaseState !== 0 || ![0, 1].includes(fresh.consumptionState)) return result3(503, { error: "consume_pending" });
      if (fresh.consumptionState === 0) try {
        await d.consumePlayPurchase(productId, token);
      } catch {
        try {
          const q = await d.getPlayPurchase(productId, token);
          if (!verifiedPurchase(q, productId, account) || q.orderId !== order || q.purchaseState !== 0 || q.consumptionState !== 1) return result3(503, { error: "consume_pending" });
        } catch {
          return result3(503, { error: "consume_pending" });
        }
      }
    }
    await d.markSettled(hash, true);
    return result3(200, { ok: true, testOnly: false, ...b });
  } catch {
    return result3(503, { error: "live_wallet_not_committed" });
  }
}
__name(verifyLiveMarketPurchase, "verifyLiveMarketPurchase");
var entitledStates2 = /* @__PURE__ */ new Set(["SUBSCRIPTION_STATE_ACTIVE", "SUBSCRIPTION_STATE_IN_GRACE_PERIOD", "SUBSCRIPTION_STATE_CANCELED"]);
var acceptedStates2 = /* @__PURE__ */ new Set([...entitledStates2, "SUBSCRIPTION_STATE_PENDING", "SUBSCRIPTION_STATE_PAUSED", "SUBSCRIPTION_STATE_ON_HOLD", "SUBSCRIPTION_STATE_EXPIRED", "SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED"]);
function validSub(v, account) {
  return v && !owns2(v, "testPurchase") && v.externalAccountIdentifiers?.obfuscatedExternalAccountId === account && acceptedStates2.has(v.subscriptionState) && Array.isArray(v.lineItems) && v.lineItems.length === 1 && v.lineItems[0].productId === PREMIUM.id && v.lineItems[0].offerDetails?.basePlanId === PREMIUM.basePlan && v.lineItems[0].autoRenewingPlan && !v.lineItems[0].offerDetails?.offerId && ["ACKNOWLEDGEMENT_STATE_PENDING", "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED"].includes(v.acknowledgementState);
}
__name(validSub, "validSub");
async function verifyLivePremium({ uid, token, productId = PREMIUM.id, enabled = false }, d, now = Date.now()) {
  if (!ready(d, enabled)) return result3(503, { error: "live_billing_disabled" });
  if (productId !== PREMIUM.id || !validUid2(uid) || !validToken3(token) || !integer2(now)) return result3(400, { error: "invalid_live_subscription" });
  const hash = await digest(token), account = await liveAccountId(uid);
  let v;
  try {
    v = await d.getPlaySubscription(token);
  } catch {
    return result3(502, { error: "play_subscription_failed" });
  }
  if (!validSub(v, account)) return result3(403, { error: "subscription_account_or_product_or_mode" });
  const item = v.lineItems[0], expiry = Date.parse(item.expiryTime || ""), order = orderOk(item.latestSuccessfulOrderId) ? item.latestSuccessfulOrderId : null;
  try {
    const linked = validToken3(v.linkedPurchaseToken) ? await digest(v.linkedPurchaseToken) : null;
    if (linked && linked !== hash) {
      const other = await d.getClaim(linked);
      if (other && !matching(other, uid, PREMIUM.id, "subs")) return result3(403, { error: "linked_subscription_owned_elsewhere" });
    }
    if (!await d.claimToken(hash, { uid, productId: PREMIUM.id, kind: "subs", orderId: null }, token)) return result3(403, { error: "subscription_owned_elsewhere" });
    const claim = await d.getClaim(hash);
    if (!matching(claim, uid, PREMIUM.id, "subs")) throw Error("claim_missing");
    const entitled = entitledStates2.has(v.subscriptionState) && Number.isSafeInteger(expiry) && expiry > now && !voided(claim, order);
    const paidFirst = v.subscriptionState === "SUBSCRIPTION_STATE_ACTIVE" && entitled && order !== null, voidKey = order ? await digest(hash + ":" + order) : null;
    const b = await d.walletCAS(uid, hash, (prior) => {
      let x = ledger3(prior), old = x.subscriptions[hash];
      if (old && old.product !== PREMIUM.id) throw Error("subscription_conflict");
      if (old && (old.verifiedAt > now || old.replaced)) return { next: null, value: { ...status2(x, now), entitledCurrent: false } };
      const entitledCurrent2 = entitled && !(voidKey && owns2(x.subscriptionVoids, voidKey));
      const subs = { ...x.subscriptions, [hash]: { product: PREMIUM.id, verifiedAt: now, expiry: integer2(expiry) ? expiry : 0, entitled: entitledCurrent2, state: v.subscriptionState, replaced: false, orderId: order } };
      if (linked && linked !== hash && owns2(subs, linked) && entitledCurrent2) subs[linked] = { ...subs[linked], entitled: false, replaced: true };
      x = { ...x, subscriptions: subs };
      if (paidFirst && entitledCurrent2 && !x.welcome) {
        x = grant2(x, "gold", PREMIUM.welcome);
        x = { ...x, welcome: true, welcomeOrigin: { tokenHash: hash, orderId: order, refunded: false } };
      }
      return { next: x, value: { ...status2(x, now), entitledCurrent: entitledCurrent2 } };
    });
    if (b.entitledCurrent && v.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING") {
      try {
        await d.acknowledgePlaySubscription(PREMIUM.id, token);
      } catch {
        try {
          const q = await d.getPlaySubscription(token);
          if (!validSub(q, account) || q.acknowledgementState !== "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED") return result3(503, { error: "acknowledge_pending" });
        } catch {
          return result3(503, { error: "acknowledge_pending" });
        }
      }
    }
    await d.markSettled(hash, v.acknowledgementState === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED" || b.entitledCurrent);
    const { entitledCurrent, ...publicState } = b;
    return result3(200, { ok: true, testOnly: false, ...publicState });
  } catch {
    return result3(503, { error: "live_subscription_ledger_failed" });
  }
}
__name(verifyLivePremium, "verifyLivePremium");
async function reverseLiveVoidedPurchase({ token, orderId, enabled = false }, d, now = Date.now()) {
  if (!ready(d, enabled) || typeof d.verifiedVoidedPurchase !== "function") return result3(503, { error: "live_billing_disabled" });
  if (!validToken3(token) || !orderOk(orderId)) return result3(400, { error: "invalid_void" });
  const hash = await digest(token);
  try {
    const v = await d.verifiedVoidedPurchase(token, orderId), claim = await d.getClaim(hash);
    if (!v || v.purchaseToken !== token || v.orderId !== orderId || Number(v.voidedQuantity ?? 1) !== 1) return result3(403, { error: "verified_void_required" });
    if (!claim) return result3(200, { ok: true, testOnly: false, unclaimed: true });
    if (claim.kind === "inapp") {
      if (claim.orderId !== orderId || !owns2(CATALOG, claim.productId)) return result3(403, { error: "void_order_mismatch" });
      const b2 = await reverseInapp(d, claim, hash, orderId, now);
      await d.markSettled(hash, true);
      return result3(200, { ok: true, testOnly: false, ...b2 });
    }
    if (claim.kind !== "subs" || claim.productId !== PREMIUM.id) return result3(403, { error: "void_product_mismatch" });
    const voidKey = await digest(hash + ":" + orderId);
    const b = await d.walletCAS(claim.uid, hash, (prior) => {
      let x = ledger3(prior), changed = false;
      const origin = x.welcomeOrigin;
      if (!owns2(x.subscriptionVoids, voidKey)) {
        if (Object.keys(x.subscriptionVoids).length >= 256) throw Error("subscription_void_limit");
        x = { ...x, subscriptionVoids: { ...x.subscriptionVoids, [voidKey]: { tokenHash: hash, orderId } } };
        changed = true;
      }
      if (origin?.tokenHash === hash && origin.orderId === orderId && !origin.refunded) {
        x = reverse2(x, "gold", PREMIUM.welcome);
        x = { ...x, welcomeOrigin: { ...origin, refunded: true } };
        changed = true;
      }
      const sub = x.subscriptions[hash];
      if (sub?.orderId === orderId && sub.entitled) {
        x = { ...x, subscriptions: { ...x.subscriptions, [hash]: { ...sub, entitled: false } } };
        changed = true;
      }
      return { next: changed ? x : null, value: { ...status2(x, now), duplicate: !changed } };
    });
    return result3(200, { ok: true, testOnly: false, ...b });
  } catch {
    return result3(503, { error: "live_refund_pending" });
  }
}
__name(reverseLiveVoidedPurchase, "reverseLiveVoidedPurchase");
async function liveBalance(uid, d, now = Date.now()) {
  if (d?.mode !== "live" || !validUid2(uid)) throw Error("live_wallet_disabled");
  return d.walletCAS(uid, "", (prior) => ({ next: null, value: status2(ledger3(prior), now) }));
}
__name(liveBalance, "liveBalance");
async function liveMarketBalance(uid, d, now = Date.now()) {
  if (d?.mode !== "live" || !validUid2(uid) || !integer2(now)) throw Error("live_wallet_disabled");
  const stale = await d.walletCAS(uid, "", (prior) => ({ next: null, value: Object.entries(ledger3(prior).subscriptions).filter(([, v]) => v.product === PREMIUM.id && !v.replaced && v.entitled === true && integer2(v.expiry) && v.expiry > now && integer2(v.verifiedAt) && v.verifiedAt + 3e5 <= now + 3e4).slice(0, 2).map(([hash]) => hash) }));
  for (const hash of stale) {
    try {
      const row = await d.claimTokenForRequery(hash);
      if (row && matching(row.claim, uid, PREMIUM.id, "subs")) await verifyLivePremium({ uid, token: row.token, enabled: true }, d, now);
    } catch {
    }
  }
  return liveBalance(uid, d, now);
}
__name(liveMarketBalance, "liveMarketBalance");
async function reconcileLiveBilling(d, { enabled = false, now = Date.now(), maxPages = 1, maxClaims = 2, maxVoidsPerPage = 2 } = {}) {
  if (!ready(d, enabled) || !integer2(now) || !Number.isInteger(maxPages) || maxPages < 1 || maxPages > 3 || !Number.isInteger(maxClaims) || maxClaims < 1 || maxClaims > 5 || !Number.isInteger(maxVoidsPerPage) || maxVoidsPerPage < 1 || maxVoidsPerPage > 5) return result3(503, { error: "live_reconcile_disabled" });
  let s;
  try {
    s = await d.beginReconciliation();
  } catch {
    return result3(503, { error: "live_reconcile_unavailable" });
  }
  if (!s) return result3(409, { error: "live_reconcile_busy" });
  const id = s.lease.id;
  let voidedCount = 0, checked = 0, failures = 0;
  try {
    if (s.windowStart === null || s.windowStart === void 0) {
      s = await d.checkpointReconciliation(id, { windowStart: Math.max(0, s.lastComplete - 36e5), windowEnd: now, pageToken: null });
    }
    for (let i = 0; i < maxPages; i++) {
      let page2;
      try {
        page2 = await d.listVerifiedVoids({ start: s.windowStart, end: s.windowEnd, pageToken: s.pageToken, maxResults: maxVoidsPerPage });
      } catch (err) {
        if (s.pageToken && [400, 410].includes(err?.status)) await d.checkpointReconciliation(id, { pageToken: null });
        throw err;
      }
      for (const v of page2.rows) {
        const row = await d.claimTokenForRequery(v.hash);
        if (!row) continue;
        const r = await reverseLiveVoidedPurchase({ token: row.token, orderId: v.orderId, enabled: true }, d, now);
        if (r.status !== 200) throw Error("void_processing_failed");
        voidedCount++;
      }
      if (!page2.next) {
        s = await d.checkpointReconciliation(id, { lastComplete: s.windowEnd, lastSuccessfulAt: now, windowStart: null, windowEnd: null, pageToken: null });
        break;
      }
      s = await d.checkpointReconciliation(id, { pageToken: page2.next });
    }
    const page = await d.claimPage(s.claimCursor ?? null, maxClaims);
    for (const hash of page.hashes) {
      try {
        const row = await d.claimTokenForRequery(hash);
        if (!row) continue;
        const c = row.claim;
        if (c.kind === "inapp" && c.settled) continue;
        const r = c.kind === "inapp" ? await verifyLiveMarketPurchase({ uid: c.uid, productId: c.productId, token: row.token, enabled: true }, d, now) : await verifyLivePremium({ uid: c.uid, token: row.token, enabled: true }, d, now);
        checked++;
        if (r.status !== 200 && !(r.status === 409 && ["purchase_pending", "purchase_canceled", "receipt_revoked"].includes(r.result.error))) failures++;
      } catch {
        failures++;
      }
    }
    const sweepFailures = (s.claimCursor ? Number(s.claimSweepFailures ?? 0) : 0) + failures;
    await d.checkpointReconciliation(id, page.next ? { claimCursor: page.next, claimSweepFailures: sweepFailures, claimFailures: Math.max(Number(s.claimFailures ?? 0), sweepFailures) } : { claimCursor: null, claimSweepFailures: 0, claimFailures: sweepFailures, lastClaimSweepAt: now });
    return result3(failures ? 503 : 200, { ok: failures === 0, voidedCount, checked, failures, moreVoids: !!s.pageToken });
  } catch {
    return result3(503, { error: "live_reconcile_pending", voidedCount, checked, failures });
  } finally {
    await d.releaseReconciliation(id).catch(() => {
    });
  }
}
__name(reconcileLiveBilling, "reconcileLiveBilling");

// arena-billing-live-adapter.mjs
var APK2 = "com.fatihkoc.arena.mobile";
var DAY = 864e5;
var CLAIMS = "arenaMarketV3LiveClaims";
var WALLETS = "arenaMarketV3LiveWallets";
var RECON = "arenaMarketV3LiveReconcile/state";
var obj3 = /* @__PURE__ */ __name((x) => x && typeof x === "object" && !Array.isArray(x), "obj");
var validUid3 = /* @__PURE__ */ __name((x) => typeof x === "string" && x.length > 0 && x.length <= 128 && !/[.#$\[\]/\x00-\x1f\x7f]/.test(x), "validUid");
var validHash = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[a-f0-9]{64}$/.test(x), "validHash");
var tokenOk = /* @__PURE__ */ __name((x) => typeof x === "string" && x.length >= 12 && x.length <= 4096 && !/[\s\x00-\x1f]/.test(x), "tokenOk");
var productOk = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[a-z0-9_]{1,90}$/.test(x), "productOk");
var orderOk2 = /* @__PURE__ */ __name((x) => typeof x === "string" && /^GPA\.[A-Za-z0-9.\-]{1,123}$/.test(x), "orderOk");
var safeInt = /* @__PURE__ */ __name((x) => Number.isSafeInteger(x) && x >= 0, "safeInt");
var encode = /* @__PURE__ */ __name((b) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "encode");
var decode2 = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), "decode");
var bytes = /* @__PURE__ */ __name((x) => new TextEncoder().encode(x), "bytes");
var eq = /* @__PURE__ */ __name((a, b) => a.uid === b.uid && a.productId === b.productId && a.kind === b.kind, "eq");
var cleanClaim = /* @__PURE__ */ __name((r) => r?.binding ? { ...r.binding, voids: r.voids ?? {}, settled: r.settled ?? false, canceled: r.canceled === true, updatedAt: r.updatedAt ?? 0 } : null, "cleanClaim");
var boundedJson = /* @__PURE__ */ __name(async (r) => {
  if (Number(r.headers?.get?.("content-length") ?? 0) > 2e6) throw Error("response_too_large");
  const raw = await r.text();
  if (raw.length > 2e6) throw Error("response_too_large");
  return JSON.parse(raw);
}, "boundedJson");
var jsonSize = /* @__PURE__ */ __name((x) => bytes(JSON.stringify(x)).length, "jsonSize");
function validateRecord(row) {
  if (row === null) return { v: 3, binding: null, vault: null, voids: {}, settled: false, updatedAt: 0 };
  if (!obj3(row) || row.v !== 3 || row.voids !== void 0 && !obj3(row.voids) || Object.keys(row.voids ?? {}).length > 256 || row.binding && (!validUid3(row.binding.uid) || !productOk(row.binding.productId) || !["inapp", "subs"].includes(row.binding.kind) || row.binding.orderId != null && !orderOk2(row.binding.orderId)) || row.binding && !obj3(row.vault) || !safeInt(row.updatedAt)) throw Error("invalid_live_claim");
  return { ...row, binding: row.binding ? { ...row.binding, orderId: row.binding.orderId ?? null } : null, voids: row.voids ?? {}, vault: row.vault ?? null };
}
__name(validateRecord, "validateRecord");
function createLiveBillingAdapter({ env, dbAccessToken, databaseUrl, fetchImpl = fetch, now = Date.now, publisherToken, requestBudget = 42 }) {
  if (env?.ARENA_MARKET_V3_LIVE_FULFILLMENT !== "true") throw Error("live_fulfillment_disabled");
  const u = new URL(databaseUrl);
  if (u.protocol !== "https:" || u.port || u.username || u.password || u.pathname !== "/" || u.search || u.hash || !/^[a-z0-9-]+\.firebaseio\.com$|^[a-z0-9-]+(?:\.[a-z0-9-]+)?\.firebasedatabase\.app$/i.test(u.hostname)) throw Error("live_database_invalid");
  if (typeof dbAccessToken !== "string" || !dbAccessToken || dbAccessToken.length > 8192) throw Error("live_database_auth_missing");
  const encodedKey = env.ARENA_MARKET_V3_VAULT_KEY_B64;
  if (typeof encodedKey !== "string" || !/^[A-Za-z0-9+/_-]{43}=?$/.test(encodedKey) || decode2(encodedKey).length !== 32) throw Error("live_vault_key_missing");
  if (!Number.isInteger(requestBudget) || requestBudget < 5 || requestBudget > 45) throw Error("live_request_budget_invalid");
  let requests = 0;
  const limitedFetch = /* @__PURE__ */ __name((url, init) => {
    if (++requests > requestBudget) throw Error("live_request_budget");
    return fetchImpl(url, init);
  }, "limitedFetch");
  const keyPromise = crypto.subtle.importKey("raw", decode2(encodedKey), { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  const headers = /* @__PURE__ */ __name(() => ({ Authorization: "Bearer " + dbAccessToken }), "headers");
  const dbUrl = /* @__PURE__ */ __name((p, query) => u.origin + "/" + p + ".json" + (query ? "?" + query : ""), "dbUrl");
  async function get(p, query) {
    const r = await limitedFetch(dbUrl(p, query), { headers: headers(), redirect: "error", signal: AbortSignal.timeout(12e3) });
    if (!r.ok) throw Error("live_db_read_failed");
    return boundedJson(r);
  }
  __name(get, "get");
  async function cas(p, update) {
    for (let i = 0; i < 3; i++) {
      const r = await limitedFetch(dbUrl(p), { headers: { ...headers(), "X-Firebase-ETag": "true" }, redirect: "error", signal: AbortSignal.timeout(12e3) });
      if (!r.ok || !r.headers.get("etag")) throw Error("live_db_etag_failed");
      const prior = await boundedJson(r), { next, value } = await update(prior);
      if (next === null) return value;
      if (jsonSize(next) > 7e5) throw Error("live_db_document_limit");
      const w = await limitedFetch(dbUrl(p), { method: "PUT", headers: { ...headers(), "If-Match": r.headers.get("etag"), "Content-Type": "application/json" }, body: JSON.stringify(next), redirect: "error", signal: AbortSignal.timeout(12e3) });
      if (w.ok) return value;
      if (w.status !== 412) throw Error("live_db_write_failed");
    }
    throw Error("live_db_contention");
  }
  __name(cas, "cas");
  const aad = /* @__PURE__ */ __name((hash, b) => bytes(JSON.stringify(["arena-live-v3", hash, b.uid, b.kind, b.productId, b.orderId])), "aad");
  async function seal(hash, b, token) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad(hash, b) }, await keyPromise, bytes(token));
    return { v: 1, iv: encode(iv), ct: encode(new Uint8Array(ct)) };
  }
  __name(seal, "seal");
  async function open(hash, row) {
    if (!row.binding || row.vault?.v !== 1 || typeof row.vault.iv !== "string" || typeof row.vault.ct !== "string" || row.vault.ct.length > 5600) throw Error("live_vault_invalid");
    try {
      const token = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode2(row.vault.iv), additionalData: aad(hash, row.binding) }, await keyPromise, decode2(row.vault.ct)));
      if (!tokenOk(token) || await digest(token) !== hash) throw Error();
      return token;
    } catch {
      throw Error("live_vault_integrity");
    }
  }
  __name(open, "open");
  let access = null;
  async function accessToken() {
    if (publisherToken) {
      const x = await publisherToken();
      if (typeof x !== "string" || !x) throw Error("publisher_auth_failed");
      return x;
    }
    if (access && access.exp > now() + 9e4) return access.token;
    let sa;
    try {
      sa = JSON.parse(env.ARENA_PLAY_BILLING_SERVICE_ACCOUNT || "");
    } catch {
      throw Error("publisher_auth_missing");
    }
    if (typeof sa?.client_email !== "string" || !sa.client_email.endsWith(".iam.gserviceaccount.com") || typeof sa.private_key !== "string") throw Error("publisher_auth_missing");
    const t = Math.floor(now() / 1e3), h = encode(bytes(JSON.stringify({ alg: "RS256", typ: "JWT" }))), p = encode(bytes(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: t, exp: t + 3500 })));
    const key = await crypto.subtle.importKey("pkcs8", decode2(sa.private_key.replace(/-----(BEGIN|END) PRIVATE KEY-----|\s/g, "")), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
    const assertion = h + "." + p + "." + encode(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, bytes(h + "." + p))));
    const r = await limitedFetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }), redirect: "error", signal: AbortSignal.timeout(15e3) });
    if (!r.ok) throw Error("publisher_auth_failed");
    const data = await boundedJson(r);
    if (typeof data.access_token !== "string") throw Error("publisher_auth_failed");
    access = { token: data.access_token, exp: now() + Math.min(3500, Number(data.expires_in) || 3500) * 1e3 };
    return access.token;
  }
  __name(accessToken, "accessToken");
  async function pub(path, method = "GET", body) {
    let r;
    try {
      r = await limitedFetch("https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + APK2 + "/" + path, { method, headers: { Authorization: "Bearer " + await accessToken(), ...body ? { "Content-Type": "application/json" } : {} }, ...body ? { body } : {}, redirect: "error", signal: AbortSignal.timeout(15e3) });
    } catch {
      throw Error("publisher_unavailable");
    }
    if (!r.ok) throw Object.assign(Error("publisher_rejected"), { status: r.status });
    return method === "GET" ? boundedJson(r) : true;
  }
  __name(pub, "pub");
  const verifyBinding = /* @__PURE__ */ __name((b) => obj3(b) && validUid3(b.uid) && productOk(b.productId) && ["inapp", "subs"].includes(b.kind) && (b.orderId === null || b.kind === "inapp" && orderOk2(b.orderId)), "verifyBinding");
  async function claimToken(hash, b, token) {
    if (!validHash(hash) || !tokenOk(token) || await digest(token) !== hash || !verifyBinding(b)) throw Error("invalid_live_claim");
    return cas(CLAIMS + "/" + hash, async (prior) => {
      const row = validateRecord(prior);
      if (row.binding) {
        if (!eq(row.binding, b) || row.binding.orderId !== null && b.orderId !== null && row.binding.orderId !== b.orderId) return { next: null, value: false };
        if (await open(hash, row) !== token) throw Error("live_vault_integrity");
        if (row.binding.orderId === null && b.orderId !== null) {
          const binding2 = { ...row.binding, orderId: b.orderId };
          return { next: { ...row, binding: binding2, vault: await seal(hash, binding2, token), updatedAt: now() }, value: true };
        }
        return { next: null, value: true };
      }
      const binding = { uid: b.uid, kind: b.kind, productId: b.productId, orderId: b.orderId };
      return { next: { ...row, binding, vault: await seal(hash, binding, token), updatedAt: now() }, value: true };
    });
  }
  __name(claimToken, "claimToken");
  async function getClaim(hash) {
    if (!validHash(hash)) throw Error("invalid_live_claim");
    return cleanClaim(validateRecord(await get(CLAIMS + "/" + hash)));
  }
  __name(getClaim, "getClaim");
  async function markSettled(hash, settled) {
    if (!validHash(hash)) throw Error("invalid_live_claim");
    return cas(CLAIMS + "/" + hash, (prior) => {
      const r = validateRecord(prior);
      if (!r.binding || r.settled === settled) return { next: null, value: false };
      return { next: { ...r, settled, updatedAt: now() }, value: true };
    });
  }
  __name(markSettled, "markSettled");
  async function recordVoid(v) {
    if (!tokenOk(v?.purchaseToken) || !orderOk2(v.orderId) || !safeInt(Number(v.voidedTimeMillis)) || Number(v.voidedTimeMillis) > now() + 6e4 || v.voidedQuantity !== void 0 && Number(v.voidedQuantity) !== 1) throw Error("invalid_verified_void");
    const hash = await digest(v.purchaseToken), oh = await digest(v.orderId), voided2 = { orderId: v.orderId, voidedTime: Number(v.voidedTimeMillis), quantity: 1 };
    await cas(CLAIMS + "/" + hash, (prior) => {
      const r = validateRecord(prior), old = r.voids[oh];
      if (old) {
        if (old.orderId !== voided2.orderId) throw Error("void_conflict");
        return { next: null, value: true };
      }
      if (Object.keys(r.voids).length >= 256) throw Error("void_limit");
      return { next: { ...r, voids: { ...r.voids, [oh]: voided2 }, updatedAt: now() }, value: true };
    });
    return { hash, orderId: v.orderId };
  }
  __name(recordVoid, "recordVoid");
  return {
    mode: "live",
    rtdnEnabled: false,
    claimToken,
    getClaim,
    markSettled,
    async markCanceled(hash) {
      if (!validHash(hash)) throw Error("invalid_live_claim");
      return cas(CLAIMS + "/" + hash, (prior) => {
        const r = validateRecord(prior);
        if (r.binding?.kind !== "inapp") throw Error("invalid_cancel_claim");
        if (r.canceled === true) return { next: null, value: cleanClaim(r) };
        const next = { ...r, canceled: true, settled: true, updatedAt: now() };
        return { next, value: cleanClaim(next) };
      });
    },
    async billingHealth() {
      try {
        const s = await get(RECON), t = now(), fresh = obj3(s) && s.v === 3 && safeInt(s.lastSuccessfulAt) && s.lastSuccessfulAt <= t && t - s.lastSuccessfulAt <= 36e5 && safeInt(s.lastComplete) && t - s.lastComplete <= 36e5 && s.lastComplete <= t;
        return { publisherReady: !!fresh, dbReady: true, reconciliationFresh: !!fresh && s.windowStart == null && s.pageToken == null && s.claimFailures === 0 && safeInt(s.lastClaimSweepAt) && s.lastClaimSweepAt <= t && t - s.lastClaimSweepAt <= 36e5 };
      } catch {
        return { publisherReady: false, dbReady: false, reconciliationFresh: false };
      }
    },
    async walletCAS(uid, hash, update) {
      if (!validUid3(uid) || hash !== "" && !validHash(hash)) throw Error("invalid_live_wallet");
      return cas(WALLETS + "/" + encodeURIComponent(uid), update);
    },
    async getPlayPurchase(product2, token) {
      if (!productOk(product2) || !tokenOk(token)) throw Error("invalid_purchase");
      return pub("purchases/products/" + encodeURIComponent(product2) + "/tokens/" + encodeURIComponent(token));
    },
    async consumePlayPurchase(product2, token) {
      if (!productOk(product2) || !tokenOk(token)) throw Error("invalid_purchase");
      return pub("purchases/products/" + encodeURIComponent(product2) + "/tokens/" + encodeURIComponent(token) + ":consume", "POST");
    },
    async getPlaySubscription(token) {
      if (!tokenOk(token)) throw Error("invalid_subscription");
      return pub("purchases/subscriptionsv2/tokens/" + encodeURIComponent(token));
    },
    async acknowledgePlaySubscription(product2, token) {
      if (!productOk(product2) || !tokenOk(token)) throw Error("invalid_subscription");
      return pub("purchases/subscriptions/" + encodeURIComponent(product2) + "/tokens/" + encodeURIComponent(token) + ":acknowledge", "POST", "{}");
    },
    async verifiedVoidedPurchase(token, orderId) {
      if (!tokenOk(token) || !orderOk2(orderId)) return null;
      const r = validateRecord(await get(CLAIMS + "/" + await digest(token))), v = r.voids[await digest(orderId)];
      return v?.orderId === orderId ? { purchaseToken: token, orderId, voidedQuantity: v.quantity } : null;
    },
    async listVerifiedVoids({ start, end, pageToken, maxResults = 20 }) {
      if (!safeInt(start) || !safeInt(end) || start > end || end > now() || start < now() - 30 * DAY || !Number.isInteger(maxResults) || maxResults < 1 || maxResults > 50 || pageToken !== null && pageToken !== void 0 && (typeof pageToken !== "string" || !pageToken || pageToken.length > 2048)) throw Error("invalid_void_window");
      const q = new URLSearchParams({ startTime: String(start), endTime: String(end), type: "1", includeQuantityBasedPartialRefund: "true", maxResults: String(maxResults) });
      if (pageToken) q.set("token", pageToken);
      const r = await pub("purchases/voidedpurchases?" + q);
      if (!obj3(r) || r.voidedPurchases !== void 0 && !Array.isArray(r.voidedPurchases) || r.voidedPurchases?.length > maxResults) throw Error("invalid_void_page");
      const rows = [];
      for (const v of r.voidedPurchases ?? []) rows.push(await recordVoid(v));
      const next = r.tokenPagination?.nextPageToken ?? null;
      if (next !== null && (typeof next !== "string" || !next || next.length > 2048 || next === pageToken)) throw Error("invalid_void_cursor");
      return { rows, next };
    },
    async claimTokenForRequery(hash) {
      if (!validHash(hash)) throw Error("invalid_live_claim");
      const row = validateRecord(await get(CLAIMS + "/" + hash));
      if (!row.binding) return null;
      return { claim: cleanClaim(row), token: await open(hash, row) };
    },
    async claimPage(cursor, limit = 8) {
      if (cursor !== null && cursor !== void 0 && !validHash(cursor) || !Number.isInteger(limit) || limit < 1 || limit > 20) throw Error("invalid_claim_cursor");
      const q = new URLSearchParams({ orderBy: JSON.stringify("$key"), limitToFirst: String(limit + 1) });
      if (cursor) q.set("startAt", JSON.stringify(cursor));
      const rows = await get(CLAIMS, q);
      if (rows !== null && !obj3(rows)) throw Error("invalid_claim_page");
      const keys = Object.keys(rows ?? {}).sort().filter((x) => x !== cursor);
      if (keys.some((x) => !validHash(x)) || keys.length > limit + 1) throw Error("invalid_claim_page");
      const page = keys.slice(0, limit);
      return { hashes: page, next: page.length === limit ? page.at(-1) : null };
    },
    async beginReconciliation() {
      const id = encode(crypto.getRandomValues(new Uint8Array(24)));
      return cas(RECON, (prior) => {
        const s = prior === null ? { v: 3, lastComplete: Math.max(0, now() - 29 * DAY), windowStart: null, windowEnd: null, pageToken: null, claimCursor: null } : prior;
        if (!obj3(s) || s.v !== 3 || !safeInt(s.lastComplete)) throw Error("invalid_reconcile_state");
        if (s.lease?.until > now()) return { next: null, value: null };
        if (s.lastComplete < now() - 30 * DAY) throw Error("void_history_gap_requires_review");
        const next = { ...s, lease: { id, until: now() + 10 * 60 * 1e3 } };
        return { next, value: next };
      });
    },
    async checkpointReconciliation(id, patch) {
      return cas(RECON, (prior) => {
        if (!obj3(prior) || prior.lease?.id !== id || prior.lease.until <= now()) throw Error("reconcile_lease_lost");
        const next = { ...prior, ...patch, lease: { id, until: now() + 10 * 60 * 1e3 } };
        return { next, value: next };
      });
    },
    async releaseReconciliation(id) {
      return cas(RECON, (prior) => prior?.lease?.id === id ? { next: { ...prior, lease: null }, value: true } : { next: null, value: false });
    }
  };
}
__name(createLiveBillingAdapter, "createLiveBillingAdapter");

// arena-billing-live-routes.mjs
var R = "/billing/live/v1";
var result4 = /* @__PURE__ */ __name((status3, result5) => ({ status: status3, result: result5 }), "result");
var own2 = /* @__PURE__ */ __name((o, k) => typeof k === "string" && Object.hasOwn(o, k), "own");
var productAllowed = /* @__PURE__ */ __name((id) => id === PREMIUM.id || own2(CATALOG, id), "productAllowed");
var validReceipt = /* @__PURE__ */ __name((t) => typeof t === "string" && t.length >= 12 && t.length <= 4096 && !/[\s\x00-\x1f]/.test(t), "validReceipt");
function isLiveBillingPath(path) {
  return path === R || path.startsWith(R + "/");
}
__name(isLiveBillingPath, "isLiveBillingPath");
function liveBillingEnabled(env) {
  return env?.ARENA_MARKET_V3_LIVE_FULFILLMENT === "true";
}
__name(liveBillingEnabled, "liveBillingEnabled");
function liveProductIds(env) {
  return [...new Set((env?.ARENA_PLAY_BILLING_LIVE_PRODUCTS || "").split(",").map((x) => x.trim()).filter(productAllowed))];
}
__name(liveProductIds, "liveProductIds");
function liveCheckoutRequested(env) {
  let sa;
  try {
    sa = JSON.parse(env?.ARENA_PLAY_BILLING_SERVICE_ACCOUNT || "");
  } catch {
    return false;
  }
  return liveProductIds(env).length > 0 && typeof sa?.client_email === "string" && !!sa.client_email && typeof sa.private_key === "string" && !!sa.private_key && env.ARENA_PLAY_BILLING_LIVE_RECONCILIATION_ENABLED === "true" && liveBillingEnabled(env) && env.ARENA_PLAY_BILLING_LIVE_CHECKOUT_ARMED === "true" && env.ARENA_PLAY_BILLING_LIVE_LICENSE_VERIFIED === "true" && env.ARENA_PLAY_BILLING_LIVE_RECONCILIATION_VERIFIED === "true" && env.ARENA_PLAY_BILLING_LIVE_SOLO_DELIVERY_VERIFIED === "true";
}
__name(liveCheckoutRequested, "liveCheckoutRequested");
var fulfilProducts = /* @__PURE__ */ new Set([...Object.keys(CATALOG), PREMIUM.id]);
async function authorizedProducts(env, d, now = Date.now()) {
  if (!liveCheckoutRequested(env) || !d || d.mode !== "live" || typeof d.billingHealth !== "function") return [];
  try {
    const h = await d.billingHealth(now);
    if (h?.publisherReady !== true || h?.dbReady !== true || h?.reconciliationFresh !== true) return [];
    return liveProductIds(env).filter((id) => id !== PREMIUM.id || env.ARENA_PLAY_BILLING_LIVE_PREMIUM_DELIVERY_VERIFIED === "true");
  } catch {
    return [];
  }
}
__name(authorizedProducts, "authorizedProducts");
async function jsonBody(request, max) {
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > max)) return { status: 413 };
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "")) return { status: 415 };
  const r = request.body?.getReader();
  if (!r) return { status: 400 };
  let count = 0, parts = [];
  try {
    for (; ; ) {
      const { done, value } = await r.read();
      if (done) break;
      count += value.byteLength;
      if (count > max) return { status: 413 };
      parts.push(value);
    }
    const bytes2 = new Uint8Array(count);
    let offset = 0;
    for (const p of parts) {
      bytes2.set(p, offset);
      offset += p.byteLength;
    }
    const b = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes2));
    if (!b || typeof b !== "object" || Array.isArray(b)) return { status: 400 };
    return { body: b };
  } catch {
    return { status: 400 };
  } finally {
    try {
      await r.cancel();
    } catch {
    }
  }
}
__name(jsonBody, "jsonBody");
function exactKeys(body, keys) {
  return Object.keys(body).length === keys.length && keys.every((k) => own2(body, k));
}
__name(exactKeys, "exactKeys");
async function serveLiveBilling(request, env, { uid, dbAccessToken, databaseUrl, adapter, now = Date.now() } = {}) {
  if (!liveBillingEnabled(env)) return result4(503, { error: "live_billing_disabled" });
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{6,128}$/.test(uid)) return result4(401, { error: "billing_login_required" });
  const path = new URL(request.url).pathname;
  if (path === R + "/rtdn") return result4(404, { error: "not_found" });
  const get = request.method === "GET", post = request.method === "POST", solo = path.startsWith(R + "/solo/");
  if (!solo && !(get && ["/config", "/balance"].some((x) => path === R + x)) && !(post && ["/preflight", "/verify", "/subscription"].some((x) => path === R + x))) return result4(404, { error: "not_found" });
  let d;
  try {
    d = adapter ?? createLiveBillingAdapter({ env, dbAccessToken, databaseUrl });
    if (d?.mode !== "live") throw Error();
  } catch {
    return result4(503, { error: "live_billing_unavailable" });
  }
  if (solo) {
    const sub = path.slice((R + "/solo").length);
    const parsed2 = post ? await jsonBody(request, 1024) : { body: null };
    if (post && !parsed2.body) return result4(parsed2.status, { error: "invalid_request" });
    return routeSolo({ uid, mode: "live", method: request.method, path: sub, body: parsed2.body }, d, now);
  }
  if (get && path === R + "/config") {
    const allowedProducts = await authorizedProducts(env, d, now);
    return result4(200, { testOnly: false, checkoutEnabled: allowedProducts.length > 0, allowedProducts, accountId: await liveAccountId(uid), catalog: CATALOG, premium: PREMIUM, ultra: { ...ULTRA, voiceVerified: false }, soloEnabled: true, continues: soloItems() });
  }
  if (get) try {
    return result4(200, { testOnly: false, ...await liveMarketBalance(uid, d, now) });
  } catch {
    return result4(503, { error: "wallet_unavailable" });
  }
  const preflight = path === R + "/preflight", parsed = await jsonBody(request, preflight ? 512 : 7e3);
  if (!parsed.body) return result4(parsed.status, { error: "invalid_request" });
  const b = parsed.body;
  if (preflight) {
    if (!exactKeys(b, ["productId"]) || !productAllowed(b.productId)) return result4(403, { error: "checkout_product_not_allowed" });
    const allowedProducts = await authorizedProducts(env, d, now);
    if (!allowedProducts.includes(b.productId)) return result4(403, { error: "checkout_not_armed_or_delivery_unavailable" });
    return result4(200, { testOnly: false, checkoutEnabled: true, accountId: await liveAccountId(uid), productId: b.productId });
  }
  if (!exactKeys(b, ["productId", "purchaseToken"]) || !productAllowed(b.productId) || !validReceipt(b.purchaseToken)) return result4(400, { error: "invalid_receipt" });
  if (!fulfilProducts.has(b.productId)) return result4(503, { error: "delivery_unavailable" });
  if (path === R + "/subscription" && b.productId === PREMIUM.id) return verifyLivePremium({ uid, productId: b.productId, token: b.purchaseToken, enabled: true }, d, now);
  if (path === R + "/verify" && own2(CATALOG, b.productId)) return verifyLiveMarketPurchase({ uid, productId: b.productId, token: b.purchaseToken, enabled: true }, d, now);
  return result4(400, { error: "receipt_product_mismatch" });
}
__name(serveLiveBilling, "serveLiveBilling");
async function runLiveBillingReconciliation(env, { dbAccessToken, databaseUrl, adapter, now = Date.now() } = {}) {
  if (!liveBillingEnabled(env) || env.ARENA_PLAY_BILLING_LIVE_RECONCILIATION_ENABLED !== "true") return { ok: false, disabled: true };
  try {
    const d = adapter ?? createLiveBillingAdapter({ env, dbAccessToken, databaseUrl });
    if (d.mode !== "live") throw Error();
    const r = await reconcileLiveBilling(d, { enabled: true, now, maxPages: 1, maxClaims: 2, maxVoidsPerPage: 2 });
    return { ok: r.status === 200 && r.result?.ok === true, status: r.status };
  } catch {
    return { ok: false, error: "reconciliation_unavailable" };
  }
}
__name(runLiveBillingReconciliation, "runLiveBillingReconciliation");

// worker.js
var PROJECT_ID = "arena-mobile-1453";
var DATABASE_URL = "https://arena-mobile-1453-default-rtdb.europe-west1.firebasedatabase.app";
var APP_NODE = "arena";
var ALLOWED_ORIGINS = /* @__PURE__ */ new Set([
  "https://fatihkoc81.github.io",
  "https://arenagame.com.tr",
  "https://www.arenagame.com.tr",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost"
]);
var cachedAccessToken = null;
var cachedAccessTokenExpiry = 0;
var MESSAGES = {
  invite: ["\u2694\uFE0F ARENA d\xFCello daveti", "Bir oyuncu seni d\xFCelloya \xE7a\u011F\u0131r\u0131yor."],
  invite_accepted: ["\u2705 D\xFCello davetin kabul edildi", "Rakibin d\xFCelloyu kabul etti. ARENA'ya kat\u0131l!"],
  request: ["\u{1F4E8} ARENA oyun iste\u011Fi", "Bir oyuncu seni 48 saat ge\xE7erli oyun iste\u011Fine \xE7a\u011F\u0131r\u0131yor."],
  request_accepted: ["\u2705 Oyun iste\u011Fin kabul edildi", "Oyuncu iste\u011Fini kabul etti."],
  request_start: ["\u25B6\uFE0F ARENA oyunu ba\u015Fl\u0131yor", "Rakibin oyunu ba\u015Flatt\u0131. Kat\u0131l!"],
  match: ["\u2694\uFE0F Meydan Oku e\u015Fle\u015Fmesi", "Bir rakiple e\u015Fle\u015Ftirildin. Oyuna kat\u0131l!"],
  tournament_join: ["\u{1F3C6} Turnuvana oyuncu kat\u0131ld\u0131", "Turnuvana yeni bir oyuncu kat\u0131ld\u0131."],
  tournament_start: ["\u{1F3C6} Turnuva ba\u015Flad\u0131", "Turnuvan\u0131n ilk ma\xE7lar\u0131 haz\u0131r. ARENA'ya gir!"],
  tournament_match: ["\u{1F3C6} Turnuva ma\xE7\u0131n haz\u0131r", "Rakibinle ma\xE7\u0131n haz\u0131r. ARENA'ya kat\u0131l!"],
  tournament_champion: ["\u{1F3C6} Turnuva tamamland\u0131", "Turnuvan\u0131n \u015Fampiyonu belli oldu."],
  duel_result: ["\u{1F3C1} D\xFCello tamamland\u0131", "D\xFCello sonucu belli oldu. Sonucunu g\xF6rmek i\xE7in ARENA'y\u0131 a\xE7."]
};
function corsHeaders(origin) {
  const allowed = !origin || ALLOWED_ORIGINS.has(origin) ? origin || "*" : "https://arenagame.com.tr";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
__name(corsHeaders, "corsHeaders");
function reply(data, status3, origin) {
  return new Response(JSON.stringify(data), {
    status: status3 || 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(origin)
    }
  });
}
__name(reply, "reply");
function b64url(input) {
  const bytes2 = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  for (let i = 0; i < bytes2.length; i++) {
    binary += String.fromCharCode(bytes2[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
__name(b64url, "b64url");
function pemBytes(pem) {
  const clean = String(pem).replace(/\\n/g, "\n").replace(/-----(BEGIN|END) [A-Z ]*PRIVATE KEY-----/g, "").replace(/[^A-Za-z0-9+/=]/g, "").replace(/=+(?=[A-Za-z0-9+/])/g, "");
  const binary = atob(clean);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  if (out[0] === 48 && out[1] & 128) {
    const n = out[1] & 127;
    let len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + out[2 + i];
    const total = 2 + n + len;
    if (total < out.length) return out.slice(0, total).buffer;
  }
  return out.buffer;
}
__name(pemBytes, "pemBytes");
async function serviceAccessToken(env) {
  const now = Math.floor(Date.now() / 1e3);
  if (cachedAccessToken && cachedAccessTokenExpiry > now + 60) {
    return cachedAccessToken;
  }
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const header = b64url(JSON.stringify({
    alg: "RS256",
    typ: "JWT"
  }));
  const payload = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/firebase.messaging",
    aud: sa.token_uri || "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3500
  }));
  const unsigned = header + "." + payload;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemBytes(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned)
  );
  const assertion = unsigned + "." + b64url(signature);
  const tokenResponse = await fetch(
    sa.token_uri || "https://oauth2.googleapis.com/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion
      })
    }
  );
  const tokenData = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error("Google servis yetkilendirmesi ba\u015Far\u0131s\u0131z");
  }
  cachedAccessToken = tokenData.access_token;
  cachedAccessTokenExpiry = now + (tokenData.expires_in || 3500);
  return cachedAccessToken;
}
__name(serviceAccessToken, "serviceAccessToken");
var WEB_API_KEY = "AIzaSyDMpwjW6V9RscX91l0lQHZPgwrgZQnPor4";
var JWK_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
var cachedJwks = null;
var cachedJwksExpiry = 0;
function b64urlBytes(s) {
  s = String(s).replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
__name(b64urlBytes, "b64urlBytes");
async function googleJwks() {
  const now = Date.now();
  if (cachedJwks && now < cachedJwksExpiry) return cachedJwks;
  const r = await fetch(JWK_URL);
  if (!r.ok) throw new Error("JWK al\u0131namad\u0131");
  const d = await r.json();
  if (!d || !Array.isArray(d.keys)) throw new Error("JWK ge\xE7ersiz");
  const m = /max-age=(\d+)/.exec(r.headers.get("Cache-Control") || "");
  cachedJwks = d.keys;
  cachedJwksExpiry = now + Math.min(Number(m ? m[1] : 3600), 21600) * 1e3;
  return cachedJwks;
}
__name(googleJwks, "googleJwks");
async function verifyIdTokenJwt(idToken) {
  const parts = String(idToken).split(".");
  if (parts.length !== 3) return void 0;
  let header, payload;
  try {
    header = JSON.parse(new TextDecoder().decode(b64urlBytes(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(b64urlBytes(parts[1])));
  } catch (e) {
    return void 0;
  }
  if (!header || header.alg !== "RS256" || !header.kid) return void 0;
  let keys;
  try {
    keys = await googleJwks();
  } catch (e) {
    return void 0;
  }
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) return void 0;
  const key = await crypto.subtle.importKey(
    "jwk",
    { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    b64urlBytes(parts[2]),
    new TextEncoder().encode(parts[0] + "." + parts[1])
  );
  if (!ok) return null;
  const now = Math.floor(Date.now() / 1e3);
  if (payload.aud !== PROJECT_ID || payload.iss !== "https://securetoken.google.com/" + PROJECT_ID) return null;
  if (!(payload.exp > now - 300) || !(payload.iat < now + 300)) return null;
  if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 128) return null;
  return payload.sub;
}
__name(verifyIdTokenJwt, "verifyIdTokenJwt");
async function lookupUid(idToken, key) {
  if (!key) return null;
  const r = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(key),
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Referer: "https://arenagame.com.tr/" },
      body: JSON.stringify({ idToken })
    }
  );
  const d = await r.json().catch(() => ({}));
  return r.ok && d.users && d.users[0] && d.users[0].localId ? d.users[0].localId : null;
}
__name(lookupUid, "lookupUid");
async function verifyFirebaseUser(idToken, env) {
  const jwt = await verifyIdTokenJwt(idToken).catch(() => void 0);
  if (typeof jwt === "string") return jwt;
  if (jwt === void 0) {
    const uid = await lookupUid(idToken, env.FIREBASE_API_KEY).catch(() => null) || (env.FIREBASE_API_KEY !== WEB_API_KEY ? await lookupUid(idToken, WEB_API_KEY).catch(() => null) : null);
    if (uid) return uid;
  }
  throw new Error("Firebase oturumu do\u011Frulanamad\u0131");
}
__name(verifyFirebaseUser, "verifyFirebaseUser");
async function dbGet(path, accessToken) {
  const url = DATABASE_URL + "/" + path.split("/").map(encodeURIComponent).join("/") + ".json";
  const r = await fetch(url, {
    headers: {
      Authorization: "Bearer " + accessToken
    }
  });
  if (!r.ok) {
    const detail = await r.text().catch(() => "");
    throw new Error(
      "Firebase verisi okunamad\u0131 (HTTP " + r.status + "): " + detail.slice(0, 500)
    );
  }
  return r.json();
}
__name(dbGet, "dbGet");
async function allowedEvent(type, eventId, matchKey, fromUid, toUid, accessToken) {
  const root = "apps/" + APP_NODE + "/";
  if (type === "invite") {
    const v = await dbGet(
      root + "invites/" + toUid + "/" + eventId,
      accessToken
    );
    return !!v && v.from === fromUid && v.durum === "bekliyor";
  }
  if (type === "invite_accepted") {
    const v = await dbGet(
      root + "invites/" + fromUid + "/" + eventId,
      accessToken
    );
    return !!v && v.from === toUid && v.durum === "kabul";
  }
  if (type === "request" || type === "request_accepted" || type === "request_start") {
    const v = await dbGet(root + "istekler/" + eventId, accessToken);
    if (!v) return false;
    if (type === "request") {
      return v.from === fromUid && v.to === toUid && v.durum === "bekliyor";
    }
    if (type === "request_accepted") {
      return v.from === toUid && v.to === fromUid && v.durum === "kabul";
    }
    return v.from === fromUid && v.to === toUid && v.durum === "basla" && !!(v.duel || v.oda);
  }
  if (type === "match" || type === "duel_result") {
    const d = await dbGet(root + "duels/" + eventId, accessToken);
    if (!d || !(d.a === fromUid && d.b === toUid || d.b === fromUid && d.a === toUid)) {
      return false;
    }
    if (type === "match") return true;
    return !!d.kazanan && d.kazanan.uid === fromUid;
  }
  if (type === "tournament_join" || type === "tournament_start") {
    const t = await dbGet(root + "turnuva/" + eventId, accessToken);
    if (!t || !t.oyuncular || !t.oyuncular[fromUid] || !t.oyuncular[toUid]) {
      return false;
    }
    if (type === "tournament_join") {
      return t.durum === "bekliyor" && t.olusturan === toUid;
    }
    return t.durum === "basladi";
  }
  if (type === "tournament_match") {
    if (!matchKey || !/^(y1|y2|f)$/.test(matchKey)) return false;
    const t = await dbGet(root + "turnuva/" + eventId, accessToken);
    const m = t && t.maclar && t.maclar[matchKey];
    return !!m && m.duel && (m.a === fromUid && m.b === toUid || m.b === fromUid && m.a === toUid);
  }
  if (type === "tournament_champion") {
    const t = await dbGet(root + "turnuva/" + eventId, accessToken);
    return !!t && t.durum === "bitti" && t.sampiyon === fromUid && !!t.oyuncular && !!t.oyuncular[toUid];
  }
  return false;
}
__name(allowedEvent, "allowedEvent");
var ROOM_GAMES = {
  tavla: "Tavla",
  okey: "Okey",
  yuzbir: "101",
  batak: "Batak",
  poker: "Poker",
  milyoner: "Trilyoner",
  diniMilyoner: "Dini \u0130mtihan",
  hizliKarar: "H\u0131zl\u0131 Karar",
  genelKultur: "Genel K\xFClt\xFCr",
  passaparola: "LexiLoop",
  kelime: "Harf Alay\u0131m",
  wordle: "Kelime Dedektifi",
  rotasyon: "Harf Rotas\u0131",
  wordScramble: "Harf Karma\u015Fas\u0131",
  miniSudoku: "Sudoku",
  nonogram: "Piksel Bulmaca",
  game2048: "Say\u0131 Birle\u015Ftir",
  minesweeper: "May\u0131n Avc\u0131s\u0131",
  memory: "E\u015Fle\u015Ftirme Ustas\u0131",
  islem: "\u0130\u015Flem Oyunu",
  mathSprint: "Zihin Sprinti",
  checkers: "Dama",
  connectFour: "D\xF6rtl\xFC",
  ticTacToe: "SOS",
  snake: "Neon Y\u0131lan",
  reflexTap: "Refleks Arenas\u0131",
  carJam: "Car Jam",
  colorSort: "Renk T\xFCpleri",
  liquidSort: "Renk Ak\u0131\u015F\u0131",
  ballSort: "Renk K\xFCreleri",
  matchTriple: "Match Triple",
  colorHunt: "Ton Av\u0131",
  colorMemory: "Renk Haf\u0131zas\u0131"
};
var ROOM_INVITE_GAP_MS = 60 * 1e3;
var ROOM_INVITE_MAX_TOKENS = 500;
function plainName(v) {
  return String(v || "Bir oyuncu").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 24) || "Bir oyuncu";
}
__name(plainName, "plainName");
async function dbWrite(method, path, value, accessToken) {
  const url = DATABASE_URL + "/" + path.split("/").map(encodeURIComponent).join("/") + ".json";
  const r = await fetch(url, {
    method,
    headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
    body: method === "DELETE" ? void 0 : JSON.stringify(value)
  });
  if (!r.ok) throw new Error("Firebase yaz\u0131lamad\u0131 (HTTP " + r.status + ")");
}
__name(dbWrite, "dbWrite");
async function sendRoomInvite(token, room, code, senderName, accessToken) {
  const game = ROOM_GAMES[room.oyun] || "ARENA";
  const r = await fetch(
    "https://fcm.googleapis.com/v1/projects/" + PROJECT_ID + "/messages:send",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          token,
          notification: {
            title: "\u{1F3AE} Oda daveti: " + game,
            body: senderName + " seni " + game + " odas\u0131na \xE7a\u011F\u0131r\u0131yor. Oda kodu: " + code + " \xB7 Dokun, kat\u0131l."
          },
          data: { eventType: "room_invite", kod: code, oyun: String(room.oyun || ""), ad: senderName },
          android: {
            priority: "HIGH",
            ttl: "900s",
            collapse_key: "oda-" + code,
            notification: {
              channel_id: "arena_davet",
              sound: "default",
              default_sound: true,
              default_vibrate_timings: true,
              notification_priority: "PRIORITY_MAX",
              visibility: "PUBLIC",
              tag: "oda-" + code
            }
          },
          webpush: {
            fcmOptions: { link: "https://arenagame.com.tr/#oda=" + code },
            notification: { icon: "https://arenagame.com.tr/icon-192.png", badge: "https://arenagame.com.tr/icon-192.png", requireInteraction: true }
          }
        }
      })
    }
  );
  let data = {};
  try {
    data = await r.json();
  } catch (_) {
  }
  return { ok: r.ok, status: r.status, data };
}
__name(sendRoomInvite, "sendRoomInvite");
async function handleRoomInvite(input, senderUid, env, origin) {
  const code = String(input.eventId || "").toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(code)) return reply({ error: "Ge\xE7ersiz oda kodu" }, 400, origin);
  const accessToken = await serviceAccessToken(env);
  const roomPath = "apps/" + APP_NODE + "/salon/oda/" + code;
  const room = await dbGet(roomPath, accessToken);
  if (!room || !room.uye || !room.uye[senderUid]) {
    return reply({ error: "Bu odan\u0131n \xFCyesi de\u011Filsin" }, 403, origin);
  }
  if (room.durum === "bitti" && room.tip !== "yaris") {
    return reply({ error: "Oda kapal\u0131" }, 403, origin);
  }
  const now = Date.now();
  if (room.davetT && now - Number(room.davetT) < ROOM_INVITE_GAP_MS) {
    return reply({ error: "Davet az \xF6nce g\xF6nderildi" }, 429, origin);
  }
  await dbWrite("PUT", roomPath + "/davetT", now, accessToken);
  const members = new Set(Object.keys(room.uye));
  const all = await dbGet("apps/" + APP_NODE + "/fcm", accessToken);
  const targets = [];
  const seen = /* @__PURE__ */ new Set();
  if (all && typeof all === "object") {
    for (const [uid, saved] of Object.entries(all)) {
      if (members.has(uid)) continue;
      const list = typeof saved === "string" ? [["", saved]] : saved && typeof saved === "object" ? Object.entries(saved) : [];
      for (const [dev, tok] of list) {
        if (typeof tok !== "string" || tok.length <= 20 || seen.has(tok)) continue;
        seen.add(tok);
        targets.push({ uid, dev, tok });
      }
    }
  }
  targets.reverse();
  const chosen = targets.slice(0, ROOM_INVITE_MAX_TOKENS);
  const senderName = plainName(room.uye[senderUid].ad);
  let sent = 0, failed = 0;
  const stale = [];
  for (let i = 0; i < chosen.length; i += 50) {
    const batch = chosen.slice(i, i + 50);
    const res = await Promise.all(batch.map((t) => sendRoomInvite(t.tok, room, code, senderName, accessToken).catch(() => ({ ok: false, status: 0 }))));
    res.forEach((x, j) => {
      if (x.ok) {
        sent++;
        return;
      }
      failed++;
      const st = x.data && x.data.error && x.data.error.status;
      if (x.status === 404 || st === "NOT_FOUND" || st === "UNREGISTERED") stale.push(batch[j]);
    });
  }
  await Promise.all(stale.slice(0, 100).map(
    (t) => dbWrite("DELETE", "apps/" + APP_NODE + "/fcm/" + t.uid + (t.dev ? "/" + t.dev : ""), null, accessToken).catch(() => {
    })
  ));
  return reply({ ok: true, sent, failed, cleaned: stale.length }, 200, origin);
}
__name(handleRoomInvite, "handleRoomInvite");
var FRIEND_EVENTS = /* @__PURE__ */ new Set(["friend_list", "friend_room", "friend_add", "friend_remove", "friend_request", "friend_accept", "friend_reject"]);
var FRIEND_MAX = 100;
var FRIEND_INVITE_GAP_MS = 20 * 1e3;
var UID_RE = /^[A-Za-z0-9_-]{6,128}$/;
function plainPhoto(v) {
  const u = String(v || "");
  return /^https:\/\/[^\s"'<>]{1,500}$/.test(u) ? u : "";
}
__name(plainPhoto, "plainPhoto");
function friendEntry(name, photo, now) {
  const e = { ad: plainName(name), t: now };
  const f = plainPhoto(photo);
  if (f) e.foto = f;
  return e;
}
__name(friendEntry, "friendEntry");
async function handleFriends(type, input, me, env, origin) {
  const accessToken = await serviceAccessToken(env);
  const root = "apps/" + APP_NODE + "/";
  const now = Date.now();
  if (type === "friend_list") {
    const list = await dbGet(root + "arkadas/" + me, accessToken);
    const ent = Object.entries(list && typeof list === "object" ? list : {}).filter(([uid, v]) => UID_RE.test(uid) && v && typeof v === "object").sort((a, b) => (Number(b[1].t) || 0) - (Number(a[1].t) || 0)).slice(0, FRIEND_MAX);
    const onl = await Promise.all(ent.map(([uid]) => fetch(
      DATABASE_URL + "/" + (root + "online/" + uid).split("/").map(encodeURIComponent).join("/") + ".json?shallow=true",
      { headers: { Authorization: "Bearer " + accessToken } }
    ).then((r) => r.ok ? r.json() : null).catch(() => null)));
    const on = {};
    ent.forEach(([uid], i) => {
      if (onl[i] != null) on[uid] = true;
    });
    const friends = ent.map(([uid, v]) => ({ uid, ad: plainName(v.ad), foto: plainPhoto(v.foto), t: Number(v.t) || 0, online: !!on[uid] })).sort((a, b) => b.online - a.online || b.t - a.t).slice(0, FRIEND_MAX);
    const req = await dbGet(root + "arkadasIstek/" + me, accessToken).catch(() => null);
    const requests = Object.entries(req && typeof req === "object" ? req : {}).filter(([uid, v]) => UID_RE.test(uid) && v && typeof v === "object").map(([uid, v]) => ({ uid, ad: plainName(v.ad), t: Number(v.t) || 0 })).sort((a, b) => b.t - a.t).slice(0, 50);
    return reply({ ok: true, friends, requests }, 200, origin);
  }
  if (type === "friend_add") {
    const name = String(input.eventId || "").trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z][a-z0-9_]{2,17}$/.test(name)) return reply({ error: "Kullan\u0131c\u0131 ad\u0131 ge\xE7ersiz" }, 400, origin);
    const target = await dbGet("adlar/" + name, accessToken);
    if (typeof target !== "string" || !UID_RE.test(target)) return reply({ error: "Bu kullan\u0131c\u0131 ad\u0131yla biri yok" }, 404, origin);
    if (target === me) return reply({ error: "Kendini ekleyemezsin" }, 400, origin);
    type = "friend_request";
    input = { to: target, ad: name };
  }
  if (type === "friend_request" || type === "friend_accept" || type === "friend_reject") {
    const to2 = String(input.to || "");
    if (!UID_RE.test(to2) || to2 === me) return reply({ error: "Ge\xE7ersiz oyuncu" }, 400, origin);
    if (type === "friend_reject") {
      await dbWrite("DELETE", root + "arkadasIstek/" + me + "/" + to2, null, accessToken);
      return reply({ ok: true }, 200, origin);
    }
    const [already, incoming, tName, myName] = await Promise.all([
      dbGet(root + "arkadas/" + me + "/" + to2, accessToken).catch(() => null),
      dbGet(root + "arkadasIstek/" + me + "/" + to2, accessToken).catch(() => null),
      dbGet(root + "users/" + to2 + "/ad", accessToken).catch(() => null),
      dbGet(root + "users/" + me + "/ad", accessToken).catch(() => null)
    ]);
    if (already) return reply({ ok: true, friend: true }, 200, origin);
    if (type === "friend_accept" && !incoming) return reply({ error: "\u0130stek bulunamad\u0131" }, 404, origin);
    if (incoming) {
      const patch2 = {};
      patch2["arkadas/" + me + "/" + to2] = friendEntry(tName || incoming.ad || "Oyuncu", "", now);
      patch2["arkadas/" + to2 + "/" + me] = friendEntry(myName || "Oyuncu", "", now);
      patch2["arkadasIstek/" + me + "/" + to2] = null;
      patch2["arkadasIstek/" + to2 + "/" + me] = null;
      await dbWrite("PATCH", root.replace(/\/$/, ""), patch2, accessToken);
      const ad = plainName(myName || "Bir oyuncu");
      await pushToUser(
        to2,
        "\u2705 " + ad + " arkada\u015Fl\u0131k iste\u011Fini kabul etti",
        "Dokun, arkada\u015Flar\u0131n\u0131 g\xF6r ve davet et.",
        "friend_accepted",
        accessToken,
        { data: { eventId: me, kimden: me, ad } }
      ).catch(() => null);
      return reply({ ok: true, friend: true, accepted: true }, 200, origin);
    }
    let hedefAd = tName;
    if (hedefAd == null) {
      const fcmVar = await dbGet(root + "fcm/" + to2, accessToken).catch(() => null);
      const verilen = typeof input.ad === "string" ? plainName(input.ad) : "";
      if (!fcmVar && !verilen) return reply({ error: "Oyuncu bulunamad\u0131" }, 404, origin);
      hedefAd = verilen || "Oyuncu";
    }
    const prev = await dbGet(root + "arkadasIstek/" + to2 + "/" + me, accessToken).catch(() => null);
    if (prev && now - (Number(prev.t) || 0) < FRIEND_INVITE_GAP_MS) return reply({ ok: true, sent: 0, pending: true }, 200, origin);
    await dbWrite("PUT", root + "arkadasIstek/" + to2 + "/" + me, { ad: plainName(myName || "Oyuncu"), t: now }, accessToken);
    const myAd = plainName(myName || "Bir oyuncu");
    const res = await pushToUser(
      to2,
      "\u{1F465} Arkada\u015Fl\u0131k iste\u011Fi",
      myAd + " seni arkada\u015F olarak eklemek istiyor. Dokun, kabul et ya da reddet.",
      "friend_request",
      accessToken,
      { data: { eventId: me, kimden: me, ad: myAd } }
    ).catch(() => ({ sent: 0 }));
    return reply({ ok: true, sent: res.sent, pending: true }, 200, origin);
  }
  if (type === "friend_room") return reply({ ok: true, added: 0 }, 200, origin);
  const to = String(input.to || "");
  if (!UID_RE.test(to)) return reply({ error: "Ge\xE7ersiz oyuncu" }, 400, origin);
  const patch = {};
  patch[me + "/" + to] = null;
  patch[to + "/" + me] = null;
  await dbWrite("PATCH", root + "arkadas", patch, accessToken);
  return reply({ ok: true }, 200, origin);
}
__name(handleFriends, "handleFriends");
async function handleFriendInvite(input, sender, env, origin) {
  const code = String(input.eventId || "").toUpperCase();
  const to = String(input.to || "");
  if (!/^[A-Z0-9]{5}$/.test(code)) return reply({ error: "Ge\xE7ersiz oda kodu" }, 400, origin);
  if (!UID_RE.test(to) || to === sender) return reply({ error: "Ge\xE7ersiz al\u0131c\u0131" }, 400, origin);
  const accessToken = await serviceAccessToken(env);
  const root = "apps/" + APP_NODE + "/";
  const roomPath = root + "salon/oda/" + code;
  const [room, friend] = await Promise.all([
    dbGet(roomPath, accessToken),
    dbGet(root + "arkadas/" + sender + "/" + to, accessToken)
  ]);
  if (!room || !room.uye || !room.uye[sender]) return reply({ error: "Bu odan\u0131n \xFCyesi de\u011Filsin" }, 403, origin);
  if (room.durum === "bitti" && room.tip !== "yaris") return reply({ error: "Oda kapal\u0131" }, 403, origin);
  if (!friend) return reply({ error: "Bu oyuncu arkada\u015F listende de\u011Fil" }, 403, origin);
  if (room.uye[to]) return reply({ ok: true, sent: 0, already: true }, 200, origin);
  const now = Date.now();
  const last = room.davetKime && Number(room.davetKime[to]);
  if (last && now - last < FRIEND_INVITE_GAP_MS) return reply({ error: "Davet az \xF6nce g\xF6nderildi" }, 429, origin);
  await dbWrite("PUT", roomPath + "/davetKime/" + to, now, accessToken);
  const saved = await dbGet(root + "fcm/" + to, accessToken);
  const list = typeof saved === "string" ? [["", saved]] : saved && typeof saved === "object" ? Object.entries(saved) : [];
  const seen = /* @__PURE__ */ new Set();
  const targets = [];
  for (const [dev, tok] of list) {
    if (typeof tok !== "string" || tok.length <= 20 || seen.has(tok)) continue;
    seen.add(tok);
    targets.push({ dev, tok });
  }
  const chosen = targets.slice(-10);
  const senderName = plainName(room.uye[sender].ad);
  const res = await Promise.all(chosen.map((t) => sendRoomInvite(t.tok, room, code, senderName, accessToken).catch(() => ({ ok: false, status: 0 }))));
  let sent = 0;
  const stale = [];
  res.forEach((x, j) => {
    if (x.ok) {
      sent++;
      return;
    }
    const st = x.data && x.data.error && x.data.error.status;
    if (x.status === 404 || st === "NOT_FOUND" || st === "UNREGISTERED") stale.push(chosen[j]);
  });
  await Promise.all(stale.map(
    (t) => dbWrite("DELETE", root + "fcm/" + to + (t.dev ? "/" + t.dev : ""), null, accessToken).catch(() => {
    })
  ));
  return reply({ ok: true, sent, failed: chosen.length - sent, devices: chosen.length }, 200, origin);
}
__name(handleFriendInvite, "handleFriendInvite");
var SORU_NEDEN = /* @__PURE__ */ new Set(["cevap_yanlis", "birden_cok", "yazim", "eski", "diger"]);
var SORU_BILDIR_GUN = 30;
var GUN_RE = /^\d{4}-\d{2}-\d{2}$/;
var SET_RE = /^[a-z0-9]{4,16}$/;
var GUNLUK_SORU = 10;
var GUNLUK_MAX_PUAN = GUNLUK_SORU * 200;
function istanbulGun(ms) {
  return new Date(ms + 3 * 3600 * 1e3).toISOString().slice(0, 10);
}
__name(istanbulGun, "istanbulGun");
function kisaMetin(v, n) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
}
__name(kisaMetin, "kisaMetin");
function metinOzeti(t) {
  let h = 5381;
  for (const ch of String(t)) h = (h * 33 ^ ch.codePointAt(0)) >>> 0;
  return h.toString(36);
}
__name(metinOzeti, "metinOzeti");
async function handleSoruBildir(input, me, env, origin) {
  const neden = String(input.neden || "");
  if (!SORU_NEDEN.has(neden)) return reply({ error: "Ge\xE7ersiz neden" }, 400, origin);
  const metin = kisaMetin(input.metin, 300);
  if (!metin) return reply({ error: "Soru metni yok" }, 400, origin);
  const siklar = Array.isArray(input.siklar) ? input.siklar.slice(0, 4).map((x) => kisaMetin(x, 120)) : [];
  const dogru = Number.isInteger(input.dogru) && input.dogru >= 0 && input.dogru < 4 ? input.dogru : -1;
  const no = Number.isInteger(input.no) && input.no >= 0 && input.no < 1e6 ? input.no : -1;
  const oyun = /^[A-Za-z0-9_-]{1,32}$/.test(String(input.oyun || "")) ? String(input.oyun) : "milyoner";
  const accessToken = await serviceAccessToken(env);
  const root = "apps/" + APP_NODE + "/";
  const now = Date.now(), gun = istanbulGun(now);
  const say = await dbGet(root + "soruBildirimSay/" + me, accessToken).catch(() => null);
  const n = say && say.gun === gun ? Number(say.n) || 0 : 0;
  if (n >= SORU_BILDIR_GUN) return reply({ error: "Bug\xFCnl\xFCk bildirim s\u0131n\u0131r\u0131 doldu" }, 429, origin);
  const anahtar = "m" + metinOzeti(metin);
  await dbWrite("PUT", root + "soruBildirim/" + anahtar + "/" + me, { neden, metin, siklar, dogru, no, oyun, t: now }, accessToken);
  await dbWrite("PUT", root + "soruBildirimSay/" + me, { gun, n: n + 1 }, accessToken);
  return reply({ ok: true }, 200, origin);
}
__name(handleSoruBildir, "handleSoruBildir");
function gunGecerli(gun, now) {
  return gun === istanbulGun(now) || gun === istanbulGun(now - 2 * 3600 * 1e3);
}
__name(gunGecerli, "gunGecerli");
async function handleGunlukSkor(input, me, env, origin) {
  const gun = String(input.gun || ""), set = String(input.set || "");
  const now = Date.now();
  if (!GUN_RE.test(gun) || !gunGecerli(gun, now) || !SET_RE.test(set)) return reply({ error: "Ge\xE7ersiz g\xFCn" }, 400, origin);
  const dogruSay = Number(input.dogru), puan = Number(input.puan), sure = Number(input.sure);
  if (!Number.isInteger(dogruSay) || dogruSay < 0 || dogruSay > GUNLUK_SORU || !Number.isInteger(puan) || puan < 0 || puan > GUNLUK_MAX_PUAN || puan > dogruSay * 200 || !Number.isInteger(sure) || sure < 0 || sure > 3600) return reply({ error: "Ge\xE7ersiz skor" }, 400, origin);
  const accessToken = await serviceAccessToken(env);
  const yol = "apps/" + APP_NODE + "/gunluk/" + gun + "/" + set + "/" + me;
  const var0 = await dbGet(yol, accessToken).catch(() => null);
  if (var0) return reply({ ok: true, zaten: true }, 200, origin);
  await dbWrite("PUT", yol, { ad: plainName(input.ad), puan, dogru: dogruSay, sure, t: now }, accessToken);
  return reply({ ok: true }, 200, origin);
}
__name(handleGunlukSkor, "handleGunlukSkor");
async function handleGunlukListe(input, me, env, origin) {
  const gun = String(input.gun || ""), set = String(input.set || "");
  if (!GUN_RE.test(gun) || !SET_RE.test(set)) return reply({ error: "Ge\xE7ersiz g\xFCn" }, 400, origin);
  const accessToken = await serviceAccessToken(env);
  const hepsi = await dbGet("apps/" + APP_NODE + "/gunluk/" + gun + "/" + set, accessToken).catch(() => null);
  const liste = Object.entries(hepsi && typeof hepsi === "object" ? hepsi : {}).filter(([uid, v]) => UID_RE.test(uid) && v && typeof v === "object").map(([uid, v]) => ({ uid, ad: plainName(v.ad), puan: Number(v.puan) || 0, sure: Number(v.sure) || 0 })).sort((a, b) => b.puan - a.puan || a.sure - b.sure);
  const sira = liste.findIndex((x) => x.uid === me);
  return reply({
    ok: true,
    toplam: liste.length,
    sira: sira >= 0 ? sira + 1 : 0,
    ilk: liste.slice(0, 10).map((x) => ({ ad: x.ad, puan: x.puan, sure: x.sure, ben: x.uid === me }))
  }, 200, origin);
}
__name(handleGunlukListe, "handleGunlukListe");
var OZEL_OLAYLAR = /* @__PURE__ */ new Map([["soru_bildir", handleSoruBildir], ["gunluk_skor", handleGunlukSkor], ["gunluk_liste", handleGunlukListe]]);
var GAME_EVENTS = /* @__PURE__ */ new Set(["invite", "invite_accepted", "request", "request_accepted", "request_start", "match"]);
async function gameMessage(type, eventId, fromUid, toUid, accessToken) {
  const root = "apps/" + APP_NODE + "/";
  let v = null;
  if (type === "invite") v = await dbGet(root + "invites/" + toUid + "/" + eventId, accessToken).catch(() => null);
  else if (type === "invite_accepted") v = await dbGet(root + "invites/" + fromUid + "/" + eventId, accessToken).catch(() => null);
  else if (type.startsWith("request")) v = await dbGet(root + "istekler/" + eventId, accessToken).catch(() => null);
  else v = await dbGet(root + "duels/" + eventId, accessToken).catch(() => null);
  v = v && typeof v === "object" ? v : {};
  const fromName = plainName(
    type === "request_accepted" ? v.toAd : type === "invite_accepted" ? await dbGet(root + "users/" + fromUid + "/ad", accessToken).catch(() => "") : type === "match" ? v.ad && v.ad[fromUid] : v.fromAd
  ) || "Bir oyuncu";
  const game = v.oyunAd ? plainName(v.oyunAd) : "";
  const g = game ? game + " " : "";
  const t = {
    // Başlık kısa (Samsung'un tek satırlık açılır bildiriminde kesilmesin), ayrıntı gövdede
    invite: ["\u2694\uFE0F D\xFCello daveti" + (game ? ": " + game : ""), fromName + " seni " + g + "d\xFCellosuna \xE7a\u011F\u0131r\u0131yor. Dokun, kabul et."],
    invite_accepted: ["\u2705 Davet kabul edildi", fromName + " " + g + "davetini kabul etti. Dokun, oyuna gir."],
    request: ["\u{1F3AE} Oyun iste\u011Fi" + (game ? ": " + game : ""), fromName + " seni " + (game ? game + " oynamaya" : "oyuna") + " \xE7a\u011F\u0131r\u0131yor. Dokun, kabul et."],
    request_accepted: ["\u2705 \u0130stek kabul edildi", fromName + " " + (game ? game + " " : "") + "iste\u011Fini kabul etti. Dokun, oyunu ba\u015Flat."],
    request_start: ["\u25B6\uFE0F Oyun ba\u015Flad\u0131" + (game ? ": " + game : ""), fromName + " oyunu ba\u015Flatt\u0131. Dokun, kat\u0131l."],
    match: ["\u2694\uFE0F Meydan Oku", fromName + " ile e\u015Fle\u015Ftin. Dokun, oyuna gir."]
  }[type];
  return { title: t[0], body: t[1], data: { eventType: type, eventId: String(eventId), kimden: String(fromUid), oyun: String(v.oyun || ""), ad: fromName } };
}
__name(gameMessage, "gameMessage");
var PUSH_MAX_DEVICES = 50;
async function pushToUser(uid, title, body, eventType, accessToken, extra) {
  const path = "apps/" + APP_NODE + "/fcm/" + uid;
  const saved = await dbGet(path, accessToken).catch(() => null);
  const list = typeof saved === "string" ? [["", saved]] : saved && typeof saved === "object" ? Object.entries(saved) : [];
  const seen = /* @__PURE__ */ new Set(), targets = [];
  for (const [dev, tok] of list) {
    if (typeof tok !== "string" || tok.length <= 20 || seen.has(tok)) continue;
    seen.add(tok);
    targets.push({ dev, tok });
  }
  const chosen = targets.slice(-PUSH_MAX_DEVICES);
  const res = await Promise.all(chosen.map((t) => sendToToken(t.tok, title, body, eventType, accessToken, extra).catch(() => ({ ok: false, status: 0 }))));
  let sent = 0;
  const stale = [];
  res.forEach((x, j) => {
    if (x && x.ok) {
      sent++;
      return;
    }
    const err = x && x.data && x.data.error;
    const st = err && err.status;
    const kod = JSON.stringify(err && err.details || "");
    if (x && (x.status === 404 || st === "NOT_FOUND" || st === "UNREGISTERED" || /UNREGISTERED/.test(kod))) stale.push(chosen[j]);
  });
  await Promise.all(stale.map((t) => dbWrite("DELETE", path + (t.dev ? "/" + t.dev : ""), null, accessToken).catch(() => {
  })));
  return { devices: chosen.length, sent, removed: stale.length };
}
__name(pushToUser, "pushToUser");
async function sendToToken(token, title, body, eventType, accessToken, extra) {
  const r = await fetch(
    "https://fcm.googleapis.com/v1/projects/" + PROJECT_ID + "/messages:send",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: {
          token,
          notification: { title, body },
          data: Object.assign({
            eventType: String(eventType),
            url: "https://arenagame.com.tr/"
          }, extra && extra.data ? extra.data : {}),
          webpush: {
            fcmOptions: {
              link: "https://arenagame.com.tr/#b=" + encodeURIComponent(String(eventType) + "|" + String(extra && extra.data && extra.data.eventId || "") + "|" + String(extra && extra.data && extra.data.kimden || ""))
            },
            notification: {
              icon: "https://arenagame.com.tr/icon-192.png",
              badge: "https://arenagame.com.tr/icon-192.png"
            }
          },
          android: {
            priority: "HIGH",
            ttl: "900s",
            // Her bildirim sesli ve titreşimli (arena_davet kanalı), sahip kararı 2026-12-02
            notification: {
              channel_id: "arena_davet",
              sound: "default",
              default_sound: true,
              default_vibrate_timings: true,
              notification_priority: "PRIORITY_MAX",
              visibility: "PUBLIC",
              tag: String(eventType) + "-" + String(extra && extra.data && extra.data.eventId || "")
            }
          }
        }
      })
    }
  );
  const raw = await r.text();
  let data;
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch (_) {
    data = { raw: raw.slice(0, 500) };
  }
  return {
    ok: r.ok,
    status: r.status,
    data
  };
}
__name(sendToToken, "sendToToken");
var STT_MODEL = "@cf/openai/whisper-large-v3-turbo";
var PICK_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";
var STT_MAX_B64 = 14e5;
var STT_HAYAL = /altyaz[ıi]|abone ol|izledi[gğ]iniz i[cç]in|te[sş]ekk[uü]rler\.?$|m\.?\s?k\.?$|amara\.org|subtitle/i;
function sttTemizle(text) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (!t || STT_HAYAL.test(t)) return "";
  if (/bilgi yar[ıi][sş]mas[ıi]/i.test(t) || (t.match(/ş[ıi]kk[ıi]/gi) || []).length >= 3) return "";
  return t.slice(0, 300);
}
__name(sttTemizle, "sttTemizle");
function secenekListesi(x) {
  return (Array.isArray(x) ? x : []).slice(0, 4).map((s) => String(s == null ? "" : s).replace(/\s+/g, " ").slice(0, 120));
}
__name(secenekListesi, "secenekListesi");
async function handleStt(request, env, origin) {
  if (!env.AI) return reply({ error: "stt_unavailable" }, 503, origin);
  const input = await request.json();
  const audio = typeof input.audio === "string" ? input.audio : "";
  if (!audio || audio.length > STT_MAX_B64 || !/^[A-Za-z0-9+/=]+$/.test(audio.slice(0, 200))) {
    return reply({ error: "bad_audio" }, 400, origin);
  }
  const secenek = secenekListesi(input.secenekler);
  const harf = ["A", "B", "C", "D"];
  const prompt = "Bilgi yar\u0131\u015Fmas\u0131 cevab\u0131. A \u015F\u0131kk\u0131, B \u015F\u0131kk\u0131, C \u015F\u0131kk\u0131, D \u015F\u0131kk\u0131. " + secenek.map((s, i) => s ? harf[i] + ") " + s + "." : "").join(" ");
  const t0 = Date.now();
  const r = await env.AI.run(STT_MODEL, {
    audio,
    language: "tr",
    task: "transcribe",
    initial_prompt: prompt.slice(0, 600),
    vad_filter: true
  });
  return reply({ text: sttTemizle(r && r.text), ms: Date.now() - t0 }, 200, origin);
}
__name(handleStt, "handleStt");
async function handlePick(request, env, origin) {
  if (!env.AI) return reply({ error: "stt_unavailable" }, 503, origin);
  const input = await request.json();
  const text = String(input.text || "").replace(/\s+/g, " ").trim().slice(0, 200);
  const secenek = secenekListesi(input.secenekler);
  if (!text || secenek.length < 2) return reply({ index: -1 }, 200, origin);
  const harf = ["A", "B", "C", "D"];
  const r = await env.AI.run(PICK_MODEL, {
    messages: [
      { role: "system", content: "Bir T\xFCrk\xE7e bilgi yar\u0131\u015Fmas\u0131nda oyuncunun sesli cevab\u0131 yaz\u0131ya d\xF6k\xFCld\xFC; yaz\u0131 hatal\u0131, eksik ya da yuvarlanm\u0131\u015F olabilir. Oyuncunun hangi \u015F\u0131kk\u0131 se\xE7ti\u011Fini bul. Yaln\u0131zca tek harf yaz: A, B, C ya da D. Oyuncu bir \u015F\u0131k se\xE7miyorsa (soru soruyor, d\xFC\u015F\xFCn\xFCyor, alakas\u0131z konu\u015Fuyor) yaln\u0131zca YOK yaz." },
      { role: "user", content: secenek.map((s, i) => harf[i] + ") " + s).join("\n") + '\n\nOyuncunun s\xF6z\xFC: "' + text + '"' }
    ],
    max_tokens: 4,
    temperature: 0
  });
  const cevap = String(r && r.response || "").trim().toUpperCase();
  const m = cevap.match(/^[^A-ZÇĞİÖŞÜ]*([ABCD])\b/);
  const index = m && !/^YOK/.test(cevap) ? harf.indexOf(m[1]) : -1;
  return reply({ index: index < secenek.length ? index : -1 }, 200, origin);
}
__name(handlePick, "handlePick");
var TESTCI_YOL = "apps/" + APP_NODE + "/testciler";
var ONLINE_TAZE_MS = 3 * 60 * 1e3;
var ONLINE_SIL_MS = 30 * 60 * 1e3;
var TESTCI_TAMAMLA = 30;
async function anahtarSayisi(yol, accessToken) {
  const r = await fetch(DATABASE_URL + "/" + yol + ".json?shallow=true", { headers: { Authorization: "Bearer " + accessToken } });
  if (!r.ok) throw new Error("Say\u0131 okunamad\u0131 (HTTP " + r.status + ")");
  const v = await r.json();
  return v && typeof v === "object" ? Object.keys(v).length : 0;
}
__name(anahtarSayisi, "anahtarSayisi");
var nesne = /* @__PURE__ */ __name((v) => v && typeof v === "object" ? v : {}, "nesne");
async function testciSayisi(at) {
  const liste = nesne(await dbGet(TESTCI_YOL, at));
  const eksik = Object.keys(liste).filter((uid) => UID_RE.test(uid) && typeof nesne(liste[uid]).g !== "boolean").slice(0, TESTCI_TAMAMLA);
  if (eksik.length) {
    const g = await Promise.all(eksik.map((uid) => dbGet("apps/" + APP_NODE + "/users/" + uid + "/g", at).catch(() => void 0)));
    const yama = {};
    eksik.forEach((uid, i) => {
      if (g[i] !== void 0) {
        const h = g[i] === true;
        liste[uid] = Object.assign({}, nesne(liste[uid]), { g: h });
        yama[uid + "/g"] = h;
      }
    });
    if (Object.keys(yama).length) await dbWrite("PATCH", TESTCI_YOL, yama, at).catch(() => {
    });
  }
  return Object.values(liste).filter((v) => nesne(v).g === true).length;
}
__name(testciSayisi, "testciSayisi");
async function onlineSayisi(at) {
  const yol = "apps/" + APP_NODE + "/online";
  const liste = nesne(await dbGet(yol, at)), simdi = Date.now(), sil = {};
  let n = 0;
  for (const [uid, v] of Object.entries(liste)) {
    const t = Number(v);
    if (typeof v === "number" && t > simdi - ONLINE_TAZE_MS) n++;
    else if (typeof v !== "number" || t < simdi - ONLINE_SIL_MS) sil[uid] = null;
  }
  if (Object.keys(sil).length) await dbWrite("PATCH", yol, sil, at).catch(() => {
  });
  return n;
}
__name(onlineSayisi, "onlineSayisi");
async function sayilar(at) {
  const kok = "apps/" + APP_NODE + "/";
  const [sayi, online, toplam] = await Promise.all([testciSayisi(at), onlineSayisi(at), anahtarSayisi(kok + "users", at)]);
  return { sayi, online, toplam };
}
__name(sayilar, "sayilar");
function jetonSaglayici(idToken) {
  try {
    const p = JSON.parse(new TextDecoder().decode(b64urlBytes(String(idToken).split(".")[1])));
    const s = p && p.firebase && p.firebase.sign_in_provider;
    return typeof s === "string" ? s : null;
  } catch (e) {
    return null;
  }
}
__name(jetonSaglayici, "jetonSaglayici");
async function handleTestci(request, env, origin) {
  if (!env.FIREBASE_SERVICE_ACCOUNT) return reply({ error: "Worker secrets missing" }, 500, origin);
  if (request.method === "GET") {
    const at2 = await serviceAccessToken(env);
    return reply(await sayilar(at2), 200, origin);
  }
  const auth = request.headers.get("Authorization") || "";
  const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!idToken) return reply({ error: "Missing Firebase token" }, 401, origin);
  let uid;
  try {
    uid = await verifyFirebaseUser(idToken, env);
  } catch (e) {
    return reply({ error: "Unauthorized" }, 401, origin);
  }
  if (!UID_RE.test(String(uid || ""))) return reply({ error: "Bad uid" }, 400, origin);
  const at = await serviceAccessToken(env);
  const saglayici = jetonSaglayici(idToken);
  const hesapli = saglayici ? saglayici !== "anonymous" : await dbGet("apps/" + APP_NODE + "/users/" + uid + "/g", at).catch(() => null) === true;
  let yeni = false;
  if (hesapli) {
    const eski = await dbGet(TESTCI_YOL + "/" + uid, at);
    if (!eski) {
      await dbWrite("PUT", TESTCI_YOL + "/" + uid, { t: Date.now(), g: true }, at);
      yeni = true;
    } else if (nesne(eski).g !== true) await dbWrite("PATCH", TESTCI_YOL + "/" + uid, { g: true }, at);
  }
  return reply({ sayi: await testciSayisi(at), yeni, sayildi: hesapli }, 200, origin);
}
__name(handleTestci, "handleTestci");
async function handleTurn(request, env, origin) {
  const auth = request.headers.get("Authorization") || "";
  const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!idToken) return reply({ error: "Missing Firebase token" }, 401, origin);
  try {
    await verifyFirebaseUser(idToken, env);
  } catch (e) {
    return reply({ error: "Unauthorized" }, 401, origin);
  }
  if (env.TURN_KEY_ID && env.TURN_KEY_API_TOKEN) {
    try {
      const r = await fetch("https://rtc.live.cloudflare.com/v1/turn/keys/" + encodeURIComponent(env.TURN_KEY_ID) + "/credentials/generate-ice-servers", {
        method: "POST",
        headers: { Authorization: "Bearer " + env.TURN_KEY_API_TOKEN, "Content-Type": "application/json" },
        body: JSON.stringify({ ttl: 10800 })
      });
      const d = await r.json().catch(() => ({}));
      const list = Array.isArray(d.iceServers) ? d.iceServers : d.iceServers ? [d.iceServers] : [];
      if (r.ok && list.length) return reply({ iceServers: list, configured: true, provider: "cloudflare" }, 200, origin);
    } catch (e) {
    }
  }
  if (env.TURN_URLS && env.TURN_USERNAME && env.TURN_CREDENTIAL) {
    const urls = String(env.TURN_URLS).split(",").map((x) => x.trim()).filter(Boolean);
    return reply({ iceServers: [{ urls, username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL }], configured: true, provider: "static" }, 200, origin);
  }
  return reply({ iceServers: [], configured: false }, 200, origin);
}
__name(handleTurn, "handleTurn");
function billingReply(data, status3, origin) {
  return new Response(JSON.stringify(data), { status: status3, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Pragma": "no-cache", ...corsHeaders(origin) } });
}
__name(billingReply, "billingReply");
async function verifiedBillingAccount(request, env) {
  const token = bearerBillingToken(request);
  if (!token) return null;
  return billingIdentity(token, { verifySignedToken: verifyIdTokenJwt, apiKey: WEB_API_KEY, fallbackApiKey: env.FIREBASE_API_KEY, projectId: PROJECT_ID });
}
__name(verifiedBillingAccount, "verifiedBillingAccount");
var worker_default = {
  async scheduled(event, env, ctx) {
    if (scheduledProbeConfig(event, env)) {
      ctx.waitUntil(runScheduledPublisherProbe(event, env, { getDbToken: serviceAccessToken, getPublisherToken: playToken }));
      return;
    }
    if (!liveBillingEnabled(env) || env.ARENA_PLAY_BILLING_LIVE_RECONCILIATION_ENABLED !== "true") return;
    ctx.waitUntil((async () => {
      try {
        const r = await runLiveBillingReconciliation(env, { dbAccessToken: await serviceAccessToken(env), databaseUrl: DATABASE_URL });
        if (!r?.ok) console.warn("arena_live_reconciliation_unavailable");
      } catch {
        console.warn("arena_live_reconciliation_unavailable");
      }
    })());
  },
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(origin)
      });
    }
    const url = new URL(request.url);
    if (url.pathname === OWNER_HEALTH_PATH) {
      const r = await serveOwnerPublisherHealth(request, env, { verifyAccount: verifiedBillingAccount, getPublisherToken: playToken });
      return billingReply(r.result, r.status, origin);
    }
    if (isLiveBillingPath(url.pathname)) {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return billingReply({ error: "origin_not_allowed" }, 403, origin);
      if (url.pathname === "/billing/live/v1/rtdn") return billingReply({ error: "not_found" }, 404, origin);
      if (!liveBillingEnabled(env)) return billingReply({ error: "live_billing_disabled" }, 503, origin);
      const account = await verifiedBillingAccount(request, env);
      if (!account) return billingReply({ error: "billing_login_required" }, 401, origin);
      try {
        const r = await serveLiveBilling(request, env, { uid: account.uid, dbAccessToken: await serviceAccessToken(env), databaseUrl: DATABASE_URL });
        return billingReply(r.result, r.status, origin);
      } catch {
        return billingReply({ error: "live_billing_unavailable" }, 503, origin);
      }
    }
    if (url.pathname === "/billing/config" || url.pathname === "/billing/verify" || url.pathname === "/billing/balance" || url.pathname === "/billing/spend" || ["/billing/v2/config", "/billing/v2/balance", "/billing/v2/verify", "/billing/v2/spend", "/billing/v2/subscription", "/billing/v2/preflight"].includes(url.pathname) || url.pathname.startsWith("/billing/v2/solo/")) {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return billingReply({ error: "Origin not allowed" }, 403, origin);
      if (env.ARENA_PLAY_BILLING_LICENSE_TEST !== "true") return billingReply({ error: "billing_not_enabled" }, 503, origin);
      const account = await verifiedBillingAccount(request, env);
      if (!account) return billingReply({ error: "billing_login_required" }, 401, origin);
      try {
        const uid = account.uid;
        if (!(env.ARENA_PLAY_BILLING_LICENSE_UIDS || "").split(",").map((x) => x.trim()).includes(uid))
          return billingReply({ error: "license_tester_required" }, 403, origin);
        const r = await serveBilling(request, env, { uid, dbAccessToken: await serviceAccessToken(env), databaseUrl: DATABASE_URL });
        return billingReply(r.result, r.status, origin);
      } catch {
        return billingReply({ error: "billing_unavailable" }, 502, origin);
      }
    }
    if (request.method === "GET" && url.pathname === "/durum") {
      const d = { secrets: !!(env.FIREBASE_SERVICE_ACCOUNT && env.FIREBASE_API_KEY), service: false, db: false, fcm: false };
      try {
        const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || "{}");
        d.saProject = String(sa.project_id || "");
        d.projectMatch = sa.project_id === PROJECT_ID;
        d.saEmailDomain = String(sa.client_email || "").split("@")[1] || "";
      } catch (e) {
        d.saParse = false;
      }
      try {
        const at = await serviceAccessToken(env);
        d.service = true;
        const r = await fetch(DATABASE_URL + "/apps/" + APP_NODE + "/fcm.json?shallow=true", { headers: { Authorization: "Bearer " + at } });
        d.db = r.ok;
        d.dbStatus = r.status;
        if (!r.ok) d.dbBody = (await r.text().catch(() => "")).slice(0, 160);
        const f = await fetch("https://fcm.googleapis.com/v1/projects/" + PROJECT_ID + "/messages:send", {
          method: "POST",
          headers: { Authorization: "Bearer " + at, "Content-Type": "application/json" },
          body: JSON.stringify({ validate_only: true, message: { token: "durum-test", notification: { title: "t" } } })
        });
        d.fcmStatus = f.status;
        d.fcm = f.status === 400 || f.ok;
      } catch (e) {
        d.error = String(e && e.message || e).slice(0, 120);
      }
      return reply(d, 200, origin);
    }
    if (request.method === "GET" && url.pathname === "/") {
      return reply({ ok: true, service: "ARENA push gateway" }, 200, origin);
    }
    if (request.method === "POST" && (url.pathname === "/stt" || url.pathname === "/sec")) {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "Origin not allowed" }, 403, origin);
      try {
        return url.pathname === "/stt" ? await handleStt(request, env, origin) : await handlePick(request, env, origin);
      } catch (e) {
        return reply({ error: "stt_failed" }, 502, origin);
      }
    }
    if ((request.method === "GET" || request.method === "POST") && url.pathname === "/testci") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "Origin not allowed" }, 403, origin);
      try {
        return await handleTestci(request, env, origin);
      } catch (e) {
        return reply({ error: "testci_failed" }, 502, origin);
      }
    }
    if (request.method === "POST" && url.pathname === "/turn") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "Origin not allowed" }, 403, origin);
      return await handleTurn(request, env, origin);
    }
    if (request.method !== "POST" || url.pathname !== "/send") {
      return reply({ error: "Not found" }, 404, origin);
    }
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return reply({ error: "Origin not allowed" }, 403, origin);
    }
    try {
      const auth = request.headers.get("Authorization") || "";
      const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (!idToken) {
        return reply({ error: "Missing Firebase token" }, 401, origin);
      }
      const input = await request.json();
      if (String(input.eventType || "") === "room_invite") {
        if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) {
          return reply({ error: "Worker secrets missing" }, 500, origin);
        }
        const inviter = await verifyFirebaseUser(idToken, env);
        if (input.to && input.to !== "*") return await handleFriendInvite(input, inviter, env, origin);
        return await handleRoomInvite(input, inviter, env, origin);
      }
      if (String(input.eventType || "") === "push_test") {
        if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) return reply({ error: "Worker secrets missing" }, 500, origin);
        const me = await verifyFirebaseUser(idToken, env);
        const at = await serviceAccessToken(env);
        const r2 = await pushToUser(
          me,
          "\u{1F514} ARENA bildirim testi",
          "Bu bildirimi g\xF6r\xFCyorsan ve ses geldiyse bildirimler \xE7al\u0131\u015F\u0131yor.",
          "push_test",
          at,
          { data: { eventId: "test" } }
        );
        return reply({ ok: true, devices: r2.devices, sent: r2.sent, removed: r2.removed }, 200, origin);
      }
      const ozel = OZEL_OLAYLAR.get(String(input.eventType || ""));
      if (ozel) {
        if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) return reply({ error: "Worker secrets missing" }, 500, origin);
        const me = await verifyFirebaseUser(idToken, env);
        return await ozel(input, me, env, origin);
      }
      if (FRIEND_EVENTS.has(String(input.eventType || ""))) {
        if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) {
          return reply({ error: "Worker secrets missing" }, 500, origin);
        }
        const me = await verifyFirebaseUser(idToken, env);
        return await handleFriends(String(input.eventType), input, me, env, origin);
      }
      const to = String(input.to || "");
      const eventId = String(input.eventId || "");
      const eventType = String(input.eventType || "");
      const matchKey = String(input.matchKey || "");
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(to) || !/^[A-Za-z0-9_-]{1,128}$/.test(eventId)) {
        return reply({ error: "Invalid recipient or event" }, 400, origin);
      }
      if (!MESSAGES[eventType]) {
        return reply({ error: "Unknown event type" }, 400, origin);
      }
      if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) {
        return reply({ error: "Worker secrets missing" }, 500, origin);
      }
      const senderUid = await verifyFirebaseUser(idToken, env);
      if (senderUid === to) {
        return reply({ error: "Self notification is not allowed" }, 400, origin);
      }
      const accessToken = await serviceAccessToken(env);
      if (!await allowedEvent(
        eventType,
        eventId,
        matchKey,
        senderUid,
        to,
        accessToken
      )) {
        return reply({ error: "Event not authorized" }, 403, origin);
      }
      const gm = GAME_EVENTS.has(eventType) ? await gameMessage(eventType, eventId, senderUid, to, accessToken) : null;
      const r = await pushToUser(
        to,
        gm ? gm.title : MESSAGES[eventType][0],
        gm ? gm.body : MESSAGES[eventType][1],
        eventType,
        accessToken,
        gm ? { data: gm.data } : { data: { eventId, kimden: senderUid } }
      );
      return reply({
        ok: r.sent > 0,
        sent: r.sent,
        failed: r.devices - r.sent,
        devices: r.devices,
        removed: r.removed,
        message: r.devices ? void 0 : "Al\u0131c\u0131n\u0131n kay\u0131tl\u0131 bildirim cihaz\u0131 yok"
      }, 200, origin);
    } catch (e) {
      return reply({
        error: e && e.message ? e.message : "Push failed"
      }, 500, origin);
    }
  }
};
export {
  worker_default as default
};
