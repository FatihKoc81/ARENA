#!/usr/bin/env node
"use strict";

// Compile every classic inline script in index.html. External scripts are
// checked separately by the JavaScript syntax workflow.
const fs = require("node:fs");
const vm = require("node:vm");
const html = fs.readFileSync("index.html", "utf8");
const scriptTag = /<script\\b(?![^>]*\\bsrc\\s*=)[^>]*>([\\s\\S]*?)<\\/script>/gi;
let match;
let count = 0;
const failures = [];

while ((match = scriptTag.exec(html))) {
  const source = match[1].trim();
  if (!source) continue;
  count += 1;
  try {
    new vm.Script(source, { filename: "index.html:inline-script-" + count });
  } catch (error) {
    failures.push("inline script " + count + ": " + error.message);
  }
}

if (!count) {
  console.error("No inline scripts found in index.html.");
  process.exit(1);
}
if (failures.length) {
  console.error(failures.join("\\n"));
  process.exit(1);
}
console.log("Validated " + count + " inline classic scripts in index.html.");
