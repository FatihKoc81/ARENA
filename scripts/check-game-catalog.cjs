#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const menu = fs.readFileSync("menu.js", "utf8");
const mini = fs.readFileSync("mini-oyunlar.js", "utf8");
const defsMatch = menu.match(/const defs=\{([\s\S]*?)\n\};/);
if (!defsMatch) throw new Error("menu.js: defs registry not found");
const defs = new Set([...defsMatch[1].matchAll(/^\s*([A-Za-z0-9_]+)\s*:/gm)].map(m => m[1]));
const categories = [...menu.matchAll(/games:\[([^\]]*)\]/g)];
if (!categories.length) throw new Error("menu.js: no game categories found");
const games = new Set(categories.flatMap(m => [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map(x => x[1])));
const missing = [...games].filter(id => !defs.has(id));
if (missing.length) {
  console.error("Catalog entries missing display metadata in menu.js: " + missing.join(", "));
  process.exit(1);
}

const registryMatch = mini.match(/var G=\{([\s\S]*?)\};\s*var root=/);
if (!registryMatch) throw new Error("mini-oyunlar.js: game registry not found");
const registered = new Set([
  ...[...registryMatch[1].matchAll(/(?:^|,)\s*([A-Za-z0-9_]+)\s*:\s*\{\s*title\s*:/g)].map(m => m[1]),
  ...[...mini.matchAll(/G\.([A-Za-z0-9_]+)\s*=/g)].map(m => m[1])
]);
const openStart = mini.indexOf("function open(k)");
const renderStart = mini.indexOf("function render()");
const clickStart = mini.indexOf("function click(e)");
const closeStart = mini.indexOf("function close()");
if ([openStart, renderStart, clickStart, closeStart].some(x => x < 0)) {
  throw new Error("mini-oyunlar.js: lifecycle functions missing");
}
const openCode = mini.slice(openStart, mini.indexOf("window.ArenaMiniOyunlar", openStart));
const renderCode = mini.slice(renderStart, clickStart);
const clickCode = mini.slice(clickStart, closeStart);
const grouped = new Set(["colorSort", "liquidSort", "ballSort"]);
const hasRoute = (source, id, variable) =>
  source.includes(variable + '==="' + id + '"') ||
  source.includes(variable + "==='" + id + "'") ||
  (grouped.has(id) && source.includes(variable + '==="colorSort"') && source.includes('"' + id + '"'));
const lifecycleMissing = [...registered].filter(id =>
  !hasRoute(openCode, id, "k") ||
  !hasRoute(renderCode, id, "id") ||
  !hasRoute(clickCode, id, "id")
);
if (lifecycleMissing.length) {
  console.error("Mini-game registry entries missing init/render/input routes: " + lifecycleMissing.join(", "));
  process.exit(1);
}

const catalogMiniMissing = [...games].filter(id => registered.has(id) && !defs.has(id));
if (catalogMiniMissing.length) {
  console.error("Registered mini-games missing catalog definitions: " + catalogMiniMissing.join(", "));
  process.exit(1);
}
console.log("ARENA catalog OK: " + games.size + " game entries have display metadata; " +
  registered.size + " mini-games have init, render, and input routes.");
