const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");

const source = readFileSync(resolve(__dirname, "../app.js"), "utf8");
const helpers = [
  "isFiniteNumber", "normalizeMonthToken", "enumerateMonths", "getLatestMonthWithAnyCityValue",
  "isUsableSourceData", "ensureSourceTimelineByDataAvailability",
].map((name) => {
  const start = source.indexOf("function " + name + "(");
  assert.notEqual(start, -1, name);
  return source.slice(start, source.indexOf("\n}", start) + 2);
});
const context = { currentMonthToken: () => "2026-11" };
vm.runInNewContext(helpers.join("\n"), context);

test("sparse dates keep observations in their original months across repeated loads", () => {
  const data = {
    dates: ["2025/1", "2025-03", "2025-04"],
    cities: [{ id: "a" }, { id: "b" }, { id: "c" }],
    values: { a: [100, 108, null], b: [99] },
  };
  for (let i = 0; i < 2; i++) {
    context.ensureSourceTimelineByDataAvailability(data);
    assert.deepEqual([...data.dates], ["2025-01", "2025-02", "2025-03"]);
    assert.deepEqual([...data.values.a], [100, null, 108]);
    assert.deepEqual([...data.values.b], [99, null, null]);
    assert.deepEqual([...data.values.c], [null, null, null]);
  }
});

test("invalid dates do not shift adjacent values and future months stay hidden", () => {
  const data = {
    dates: ["2026-11", "2026-13", "2026-10", "2026-12"],
    cities: [{ id: "a" }],
    values: { a: [102, 999, 100, 103] },
  };
  context.ensureSourceTimelineByDataAvailability(data);
  assert.deepEqual([...data.dates], ["2026-10", "2026-11"]);
  assert.deepEqual([...data.values.a], [100, 102]);
});
