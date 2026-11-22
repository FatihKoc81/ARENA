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
const miniIds = ["snake", "backgammon", "nonogram", "checkers", "wordle", "miniSudoku", "memory", "colorSort", "liquidSort", "ballSort", "reflexTap", "wordScramble", "mathSprint", "game2048", "ticTacToe", "connectFour", "minesweeper", "colorMemory", "colorHunt"];
const unregistered = miniIds.filter(id => games.has(id) && !new RegExp("\\b" + id + "\\s*:").test(mini) && !new RegExp("G\\." + id + "\\s*=").test(mini));
if (unregistered.length) {
  console.error("Catalog mini-games missing from mini-oyunlar.js registry: " + unregistered.join(", "));
  process.exit(1);
}
console.log("ARENA catalog OK: " + games.size + " game entries have display metadata; mini-game routes checked.");
