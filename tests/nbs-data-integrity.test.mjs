import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { appendBulletinToExistingDataset as append } from "../scripts/fetch-nbs-70city-secondhand.mjs";

function dataset() {
  return {
    dates: ["2026-12"],
    outputMaxMonth: "2026-12",
    cities: [{ id: "bj", name: "北京" }],
    values: { bj: [100] },
  };
}

function release(month, mom = 99) {
  return { month, momByCity: new Map([["北京", mom]]) };
}

test("NBS releases chain from the previous month across a year boundary", () => {
  const original = dataset();
  const updated = append(original, release("2027-01"));
  assert.deepEqual(updated.dates, ["2026-12", "2027-01"]);
  assert.deepEqual(updated.values.bj, [100, 99]);
  assert.equal(updated.latestMonthFromOfficialRelease, "2027-01");
  assert.deepEqual(original, dataset());
});

test("NBS releases reject gaps, missing observations and mismatched time axes", () => {
  const original = dataset();
  assert.throws(() => append(original, release("2027-02")), /2027-01/);
  for (const mom of [0, -1, null, NaN, Infinity]) {
    assert.throws(() => append(original, release("2027-01", mom)), /北京/);
  }
  const malformed = { ...original, values: { bj: [100, 99] } };
  assert.throws(() => append(malformed, release("2027-01")), /北京/);
  assert.deepEqual(original, dataset());
});

test("NBS snapshots agree with the browser data and contain 70 aligned monthly series", () => {
  const read = (ext) => readFileSync(new URL(`../house-price-data-nbs-70.${ext}`, import.meta.url), "utf8");
  const data = JSON.parse(read("json"));
  const js = read("js").trim().replace(/^window\.HOUSE_PRICE_SOURCE_DATA_NBS_70\s*=\s*/, "").replace(/;$/, "");
  assert.deepEqual(JSON.parse(js), data);
  assert.equal(data.dates.at(-1), data.outputMaxMonth);
  assert.equal(data.cities.length, 70);
  assert.equal(new Set(data.cities.map(city => city.id)).size, 70);
  const start = new Date(data.dates[0] + "-01T00:00:00Z");
  for (const month of data.dates) {
    assert.equal(month, start.toISOString().slice(0, 7));
    start.setUTCMonth(start.getUTCMonth() + 1);
  }
  for (const city of data.cities) {
    const series = data.values[city.id];
    assert.equal(series.length, data.dates.length, city.name);
    assert.ok(series.every(v => v === null || (Number.isFinite(v) && v > 0)), city.name);
  }
});
