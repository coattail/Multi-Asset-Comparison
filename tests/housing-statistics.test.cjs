const test = require("node:test");
const assert = require("node:assert/strict");
const { summarize } = require("../housing-analysis.js");
const data = require("../house-price-data.json");
const beijing = data.cities.find(city => city.name === "北京").id;
const history = data.values[beijing];

function close(actual, expected) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < 1e-9, actual + " ≠ " + expected);
}

function analyze(values, dates = values.map((_, i) => "2025-" + String(i + 1).padStart(2, "0"))) {
  return summarize({ dates, values: { city: values } }, "city", dates, values, 0, dates.length - 1);
}

test("Beijing's historical match is independent of the date selector, zoom and rebasing", () => {
  // A fixed observation keeps the regression reproducible after monthly dataset updates.
  const end = data.dates.indexOf("2026-11");
  const from = data.dates.indexOf("2021-01");
  for (const [offset, start] of [[0, 0], [0, from], [from, 0]]) {
    const dates = data.dates.slice(offset, end + 1);
    const base = history[offset + start];
    const values = history.slice(offset, end + 1).map(value => value / base * 100);
    const stats = summarize(data, beijing, dates, values, start, dates.length - 1);
    assert.equal(stats.peakDate, "2023-05");
    assert.equal(stats.recoverMonth, "2016-03");
    assert.equal(stats.drawdown.recoverIndex, Math.max(start, dates.indexOf("2016-03")));
    assert.equal(dates[stats.drawdown.peakIndex], stats.peakDate);
    close(stats.drawdownFromPeakPct, (history[end] / history[data.dates.indexOf(stats.peakDate)] - 1) * 100);
  }
});

test("a single visible Beijing observation still has calendar changes from the full source", () => {
  const i = history.findLastIndex(Number.isFinite);
  const stats = summarize(data, beijing, [data.dates[i]], [100], 0, 0);
  close(stats.momPct, (history[i] / history[i - 1] - 1) * 100);
  close(stats.yoyPct, (history[i] / history[i - 12] - 1) * 100);
  assert.equal(stats.drawdown, null);
  assert.equal(stats.peakDate, data.dates[i]);
});

test("the 10% threshold includes floating-point roundoff but rejects smaller declines", () => {
  const stats = analyze([100, 90]);
  close(stats.drawdown.drawdownPct, -10);
  assert.equal(analyze([100, 90.0001]).drawdown, null);
});

test("missing values and missing months cannot create a crossing or a monthly comparison", () => {
  for (const stats of [
    analyze([80, null, 120, null, 90, null]),
    analyze([80, 120, 90], ["2025-01", "2025-03", "2025-05"]),
  ]) {
    assert.equal(stats.latestDate, "2025-05");
    assert.equal(stats.peakDate, "2025-03");
    assert.equal(stats.momPct, null);
    assert.equal(stats.yoyPct, null);
    assert.equal(stats.recoverMonth, null);
    assert.equal(stats.drawdown.recoverIndex, null);
  }
  const empty = analyze([null, null]);
  assert.equal(empty.drawdown, null);
  assert.equal(empty.latestDate, undefined);
});

test("a level only seen after the peak must not be reported as a historical recovery", () => {
  for (const values of [[100, 120, 90], [100, 120, 90, 85, 90]]) {
    const stats = analyze(values);
    assert.equal(stats.recoverMonth, null);
    assert.equal(stats.drawdown.recoverIndex, null);
  }
});

test("choose the nearer month at the earliest rising crossing, even across New Year", () => {
  const stats = analyze([80, 93, 88, 90, 125, 90], [
    "2024-12", "2025-01", "2025-02", "2025-03", "2025-04", "2025-05",
  ]);
  assert.equal(stats.recoverMonth, "2025-01");
  assert.equal(stats.drawdown.recoverIndex, 1);
});
