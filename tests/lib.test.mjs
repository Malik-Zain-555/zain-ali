import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import "../js/lib.js";
import "../js/sahi-daam.js";
import "../js/projects.js";

const { age, priceCheck, money, search } = globalThis.Zain;
const BIRTH = [2005, 12, 8];

test("age goes up on the birthday, not before", () => {
  assert.equal(age(BIRTH, new Date(2026, 11, 7, 23, 59)), 20);
  assert.equal(age(BIRTH, new Date(2026, 11, 8, 0, 0)), 21);
  assert.equal(age(BIRTH, new Date(2027, 0, 1)), 21);
  assert.equal(age(BIRTH, new Date(2027, 11, 8)), 22);
});

test("price check uses the same 15% limit as the Streamlit app", () => {
  assert.deepEqual(priceCheck(115, 100, 15), { diff: 15, verdict: "fair" });
  assert.equal(priceCheck(116, 100, 15).verdict, "over");
  assert.equal(priceCheck(85, 100, 15).verdict, "fair");
  assert.equal(priceCheck(84, 100, 15).verdict, "under");
});

test("money reads in lakh and crore", () => {
  assert.equal(money(75), "75 lakh");
  assert.equal(money(475), "4.75 crore");
  assert.equal(money(1000), "10 crore");
});

test("the price table is complete", () => {
  const { prices, areas, beds } = globalThis.SAHI_DAAM;
  for (const table of Object.values(prices)) {
    assert.equal(table.length, areas.length);
    for (const row of table) {
      assert.equal(row.length, beds.length);
      assert.ok(row.every((p) => p > 0));
    }
  }
});

test("search: names first, all words needed, nothing for an empty box", () => {
  const list = [
    { name: "Sahi Daam", words: "house prices python machine learning" },
    { name: "Python Projects", words: "small scripts" },
    { name: "Kinoro", words: "video player rust" },
  ];
  const names = (q) => search(list, q).map((i) => i.name);
  assert.deepEqual(names("python"), ["Python Projects", "Sahi Daam"]);
  assert.deepEqual(names(" RUST player "), ["Kinoro"]);
  assert.deepEqual(names("rust house"), []);
  assert.deepEqual(names("ust"), []);
  assert.deepEqual(names("  "), []);
  assert.deepEqual(names("(*["), []);
});

test("no private project is in the list", () => {
  const names = globalThis.PROJECTS.map((p) => p.name.toLowerCase());
  for (const n of ["peregrine", "blipwire", "kinoro-code", "comphawk"]) assert.ok(!names.includes(n));
  assert.ok(names.length > 60);
});

test("the page: every picture and in-page link exists, and only one photo of Zain", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const main = readFileSync(new URL("../js/main.js", import.meta.url), "utf8");
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of (html.replace(/<meta[^>]*>| data-color="[^"]*"/g, "") + main).matchAll(/"#([a-z][\w-]*)"/g)) assert.ok(ids.has(id), `#${id} is missing`);
  const files = [...html.matchAll(/(?:src|href)="((?:assets|css|js)\/[^"]+)"/g)].map((m) => m[1]);
  for (const f of files) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), `${f} is missing`);
  assert.equal(files.filter((f) => f === "assets/zain.webp").length, 1);
  assert.ok(!html.includes("assets/photos"));
});
