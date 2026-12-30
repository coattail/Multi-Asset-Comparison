import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { syncNbsSnapshot } from "../scripts/build-multi-asset-data.mjs";

test("monthly NBS sync only refreshes the 70 housing series and is byte-stable on retry", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "sync-nbs-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const json = join(dir, "multi-asset-data.json");
  const js = join(dir, "multi-asset-data.js");
  const source = join(dir, "house-price-data-nbs-70.json");
  copyFileSync(new URL("../house-price-data-nbs-70.json", import.meta.url), source);
  const nbs = JSON.parse(readFileSync(source));
  const cached = JSON.parse(readFileSync(new URL("../multi-asset-data.json", import.meta.url)));
  const index = cached.dates.indexOf(nbs.dates.at(-1));
  assert.ok(index >= 0);
  for (const city of nbs.cities) cached.values[`cn_nbs70_${city.id}`][index] = null;
  writeFileSync(json, JSON.stringify(cached));
  assert.equal(syncNbsSnapshot(dir), true);
  const text = readFileSync(json, "utf8");
  const script = readFileSync(js, "utf8");
  const next = JSON.parse(text);
  assert.equal(script, `window.MULTI_ASSET_SOURCE_DATA = ${text.trim()};\n`);
  for (const city of nbs.cities) {
    const id = `cn_nbs70_${city.id}`;
    assert.equal(next.values[id][index], nbs.values[city.id].at(-1));
    assert.ok(next.assets.find(asset => asset.id === id).availableRange.endsWith(nbs.dates.at(-1)));
    delete next.values[id];
    delete cached.values[id];
  }
  assert.deepEqual(next.values, cached.values);
  assert.deepEqual(next.ohlcValues, cached.ohlcValues);
  assert.deepEqual(next.dates, cached.dates);
  assert.equal(syncNbsSnapshot(dir), false);
  nbs.cities.pop();
  writeFileSync(source, JSON.stringify(nbs));
  assert.throws(() => syncNbsSnapshot(dir), /70 NBS/);
  assert.equal(readFileSync(json, "utf8"), text);
  assert.equal(readFileSync(js, "utf8"), script);
});
