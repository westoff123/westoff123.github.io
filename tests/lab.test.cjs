// node --test tests/lab.test.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const labHtml = fs.readFileSync(path.join(root, "gladiator/lab.html"), "utf8");
const labJs = fs.readFileSync(path.join(root, "gladiator/lab.js"), "utf8");
const indexHtml = fs.readFileSync(path.join(root, "gladiator/index.html"), "utf8");
const gamesHtml = fs.readFileSync(path.join(root, "games.html"), "utf8");
const siteIndex = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("lab page exists as a standalone sandbox", () => {
  assert.match(labHtml, /Combat Lab/);
  assert.match(labHtml, /lab\.js/);
  assert.doesNotMatch(labHtml, /game\.js/);
  assert.doesNotMatch(labHtml, /career\.js/);
  assert.doesNotMatch(labHtml, /story\.js/);
});

test("lab is linked from the site menu, not from the main game hub", () => {
  assert.doesNotMatch(indexHtml, /lab\.html/);
  assert.doesNotMatch(gamesHtml, /lab\.html/);
  assert.match(siteIndex, /gladiator\/lab\.html/);
  assert.match(siteIndex, /Combat Lab/);
});

test("lab exposes five schemes and never writes career saves", () => {
  assert.deepEqual(Array.from(labHtml.matchAll(/<button [^>]*data-scheme="([A-Z])"/g), m => m[1]),
    ["A", "B", "C", "D", "E"]);
  assert.match(labJs, /Posture/);
  assert.match(labJs, /scheme === "B"/);
  assert.match(labJs, /scheme === "C"/);
  assert.match(labJs, /__COMBAT_LAB__/);
  assert.match(labJs, /never reads\/writes|Never loads career|never touches career/i);
  assert.match(labJs, /gs-run-v2/);
  assert.doesNotMatch(labJs, /GS_CAREER\.save/);
  assert.doesNotMatch(labJs, /localStorage\.setItem\(\s*["']gs-/);
});
