import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

test("CCL uses the last valid week and leaves a missing month blank through rebasing", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ccl-gap-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (name, ...args) => execFileSync(process.execPath, [
    fileURLToPath(new URL(`../scripts/${name}.mjs`, import.meta.url)), ...args,
  ], { cwd: dir, env: { ...process.env, SKIP_FONT_SUBSET: "1" }, stdio: "pipe" });

  const chartData = { date: ["2008-01-18", "2008-01-25", "2008-02-01"], index: [80, null, null] };
  const nuxt = { state: { CCL: { ccl: { chartData } } } };
  const html = join(dir, "weekly.html");
  writeFileSync(html, `<script>window.__NUXT__=${JSON.stringify(nuxt)};</script>`);
  run("fetch-hk-centaline-monthly", pathToFileURL(html).href, "hk.json", "2008-01", "2008-02");
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "hk.json"))).monthlySeries.values, [80, null]);

  mkdirSync(join(dir, "xl", "worksheets"), { recursive: true });
  writeFileSync(join(dir, "xl", "workbook.xml"), '<sheet name="fixture"/>');
  writeFileSync(join(dir, "xl", "worksheets", "sheet1.xml"), `
    <row r="33"><c r="B33" t="inlineStr"><is><t>天津:中原领先指数</t></is></c></row>
    <row r="40"><c r="A40"><v>39448</v></c><c r="B40"><v>100</v></c></row>
    <row r="41"><c r="A41"><v>39479</v></c><c r="B41"><v>101</v></c></row>`);
  execFileSync("zip", ["-qr", "input.xlsx", "xl"], { cwd: dir });
  run("extract-house-price-data", "input.xlsx", "output.js", "hk.json");
  const data = JSON.parse(readFileSync(join(dir, "output.json")));
  assert.deepEqual(data.values.city_hk, [100, null]);
  assert.equal(data.cities.find(city => city.id === "city_hk").availableRange, "2008-01:2008-01");
});
