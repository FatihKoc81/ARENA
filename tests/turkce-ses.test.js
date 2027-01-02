const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const source = name => fs.readFileSync(new URL("../" + name, require("node:url").pathToFileURL(__filename)), "utf8");

function browser(voices, { native, platform } = {}) {
  const spoken = [];
  const window = {
    Capacitor: platform ? { getPlatform: () => platform } : undefined,
    ArenaTTS: native,
    speechSynthesis: {
      getVoices: () => voices,
      speak(u) { spoken.push([u.text, u.voice.lang]); u.onend(); },
      cancel() {}
    }
  };
  const document = { addEventListener() {}, getElementById: () => ({}), hidden: false };
  const SpeechSynthesisUtterance = function(text) { this.text = text; };
  vm.runInNewContext(source("sesli-yarisma.js"), { window, document, SpeechSynthesisUtterance, setTimeout() {}, clearTimeout() {} });
  return [window.ArenaSesli, spoken];
}

test("web: English device default does not take over when Turkish voice is present", async () => {
  const [s, spoken] = browser([{lang:"en-US", name:"English", default:true}, {lang:"tr-TR", name:"Türkçe"}]);
  await s.oku("İki kere iki kaçtır?", ["Dört", null, "Beş"]);
  assert.deepEqual(spoken, [["Soru. İki kere iki kaçtır?", "tr-TR"], ["Dört.", "tr-TR"], ["Beş.", "tr-TR"]]);
});

test("web: English-only device stays silent", async () => {
  const [s, spoken] = browser([{lang:"en-US", name:"English", default:true}]);
  await s.oku("Soru?", ["Açık"]);
  assert.deepEqual(spoken, []);
});

test("Android: absent or failing bridge never tries WebView speech", async () => {
  for (const native of [undefined, { speak: async () => false, stop: async () => {} }]) {
    const [s, spoken] = browser([{lang:"tr-TR", name:"Türkçe"}], { native, platform:"android" });
    await s.soyle("Test");
    assert.deepEqual(spoken, []);
  }
});

function bridge(plugin) {
  const window = { Capacitor: { getPlatform: () => "android", Plugins: { ArenaSes: plugin } } };
  vm.runInNewContext(source("tts-bridge-entry.js"), {window, setTimeout() {}, clearTimeout() {}});
  return window.ArenaTTS;
}

test("Android: failing male voice retries another installed Turkish voice only", async () => {
  const cagrilar = [];
  const s = bridge({
    sesler: async () => ({sesler:[{ad:"TR-female", f0:198}, {ad:"TR-male", f0:128}, {ad:"offline missing", f0:145, kurulu:false}]}),
    konus: async ({ses}) => { cagrilar.push(ses); return {tamam:ses === "TR-female"}; }
  });
  assert.equal(await s.speak("Dört", "male"), true);
  assert.deepEqual(cagrilar, ["TR-male", "TR-female"]);
});

test("Android: stop invalidates waiting request before it can speak", async () => {
  let hazir;
  const s = bridge({
    sesler: () => new Promise((r) => { hazir = r; }),
    konus: async () => { assert.fail("Cancelled text must not be spoken"); },
    dur: async () => {}
  });
  const p = s.speak("Dört");
  await s.stop();
  hazir({sesler:[]});
  assert.equal(await p, true);
});
