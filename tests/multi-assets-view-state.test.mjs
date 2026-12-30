import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

import baseUtils from "../multi-asset-base-utils.js";
import echarts from "../vendor/echarts.min.js";

// Run the dashboard's actual renderer with a small DOM and ECharts stub, without network startup.
const source = readFileSync(new URL("../multi-assets.js", import.meta.url), "utf8")
  .replace(/\ninit\(\);\s*$/, "");

function mount(chart = { on() {}, getWidth: () => 900, setOption() {}, dispatchAction() {} }) {
  const element = () => ({
    classList: { toggle() {}, add() {}, remove() {} },
    style: {},
    value: "",
    textContent: "",
    addEventListener(name, fn) { this[name] = fn; },
    setAttribute(name, value) { this[name] = value; },
    closest() { return null; },
    appendChild() {},
    getContext() { return null; },
  });
  const byId = {};
  const ctx = vm.createContext({
    document: { createElement: element, getElementById: (id) => byId[id] ??= element() },
    window: {
      addEventListener() {},
      matchMedia: () => ({ matches: false }),
      echarts: { init: () => chart },
      MultiAssetBaseUtils: baseUtils,
    },
    HTMLInputElement: class { closest() { return null; } },
  });
  vm.runInContext(readFileSync(new URL("../chart-summary-export.js", import.meta.url), "utf8"), ctx);
  vm.runInContext(source, ctx);
  return { ctx, byId, run: (script) => vm.runInContext(script, ctx) };
}

test("hidden equities stop stretching the visible housing axis and missing prices stay blank", () => {
  const { ctx, run } = mount();
  const data = [
    { name: "北京", id: "bj", normalized: [null, 100, 104] },
    { name: "英伟达", id: "nvidia", seriesType: "candlestick",
      normalizedOhlc: [[90, 100, 90, 105], [100, 1600, 95, 2000]] },
  ];
  const option = () => ctx.makeOption(data, ["2024-01", "2024-02", "2024-03"]);
  assert.ok(option().yAxis.max >= 2000);
  run('uiState.hiddenAssetNames.add("nvidia")');
  const filtered = option();
  assert.equal(filtered.yAxis.max, 110);
  assert.equal(filtered.series[0].animation, false);
  assert.equal(filtered.xAxis.axisLabel.alignMaxLabel, "right");
  assert.equal(filtered.series[0].endLabel.backgroundColor, undefined);
  assert.equal(filtered.series[0].endLabel.rich.main.textBorderColor, filtered.backgroundColor);
  const tooltip = filtered.tooltip.formatter([{ axisValue: "2024-01", seriesName: "bj", value: null }]);
  assert.match(tooltip, /-$/);
  data[0].normalized = [null, 100, null];
  assert.equal(option().series[0].showSymbol, true);
});

test("a short viewport keeps calendar changes relative to the last reported month", () => {
  const { run, byId } = mount();
  byId.assetList.querySelectorAll = () => [{ value: "bj" }];
  byId.startMonth.value = "2024-10";
  byId.endMonth.value = "2025-02";
  const row = run(`
    assetById.set("bj", { id: "bj", name: "北京", categoryKey: "cn_housing" });
    raw = {
      dates: enumerateMonths("2024-01", "2025-02"),
      values: { bj: [...Array(11).fill(80), 100, 120, null] },
    };
    uiState.zoomStartMonth = "2025-01";
    render();
    latestRenderContext.visibleSummaryRows[0];
  `);
  assert.equal(row.latestDate, "2025-01");
  assert.equal(byId.chartTableBtn["aria-pressed"], "true");
  assert.equal(row.cumulativePct, 0);
  assert.equal(Math.round(row.momPct), 20);
  assert.equal(Math.round(row.yoyPct), 50);
  assert.equal(run("raw.values.bj[11] = null; render(); latestRenderContext.visibleSummaryRows[0].momPct"), null);
});

test("bulk selection after a search keeps other checked assets and the seven-asset cap", () => {
  const { ctx, byId } = mount();
  const inputs = Array.from({ length: 12 }, (_, i) => Object.assign(new ctx.HTMLInputElement(), {
    checked: i < 4, value: String(i),
  }));
  byId.assetList.querySelectorAll = (selector) => {
    if (selector.includes(":not")) return inputs.slice(4);
    if (selector.includes(":checked")) return inputs.filter((i) => i.checked);
    return inputs;
  };
  ctx.bindEvents();
  byId.selectAllBtn.click();
  assert.equal(inputs.filter((i) => i.checked).length, 7);
  assert.ok(inputs.slice(0, 7).every((i) => i.checked));
  byId.selectAllBtn.click();
  assert.equal(inputs.filter((i) => i.checked).length, 7);
});

test("fallback export preserves visible table text and scales SVG or PNG exactly once", async (t) => {
  const chart = echarts.init(null, null, { renderer: "svg", ssr: true, width: 900, height: 420 });
  t.after(() => chart.dispose());
  const { ctx, run, byId } = mount(chart);
  chart.setOption({
    textStyle: { fontFamily: run("CHART_FONT_FAMILY") },
    xAxis: { data: ["2024-01", "2024-02"] },
    yAxis: {},
    series: [{ type: "line", data: [100, 104] }],
  });
  run('latestRenderContext = { startMonth: "2024-01", endMonth: "2024-02", visibleSummaryRows: [{}] }');
  ctx.ensureHtml2CanvasLoaded = async () => false;
  ctx.downloadByDataURL = () => {};
  const bounds = { width: 200, height: 20, bottom: 40, top: 20, left: 10 };
  const box = { getBoundingClientRect: () => bounds };
  let show = true;
  byId.chart.getBoundingClientRect = () => ({ left: 0, top: 0 });
  Object.assign(byId.chartStatsOverlay, box, {
    offsetWidth: 400,
    classList: { contains: (key) => show && key === "show" },
    querySelector: () => ({ ...box, tHead: box }),
  });
  ctx.NodeFilter = { SHOW_TEXT: 4 };
  ctx.document.createTreeWalker = () => {
    const cells = [{ data: "北京", parentElement: {} }, { data: "+12.1%", parentElement: {} }];
    return { nextNode: () => cells.shift() };
  };
  ctx.document.createRange = () => ({ selectNodeContents() {}, getClientRects: () => [bounds] });
  ctx.getComputedStyle = () => ({ fontSize: "12px", visibility: "visible", color: "#123456" });
  const text = [];
  let drawnSize, scale;
  const canvas = {
    getContext: () => ({
      fillRect() {}, save() {}, restore() {},
      scale(x, y) { scale = [x, y]; },
      fillText(value) { text.push(value); },
      drawImage(image, x, y, w, h) { drawnSize = [w, h]; },
    }),
    toDataURL: () => "data:image/png;base64,",
  };
  ctx.document.createElement = () => canvas;
  ctx.loadImageByURL = async (url) => {
    const svg = decodeURIComponent(url);
    assert.doesNotMatch(svg, /font-family:"/);
    const [, width, height] = svg.match(/<svg width="(\d+)" height="(\d+)"/);
    return { width: Number(width), height: Number(height) };
  };
  for (const ratio of [2, 4]) {
    text.length = 0;
    await ctx.exportCurrentChartImage(ratio);
    assert.deepEqual([canvas.width, canvas.height], [900 * ratio, 420 * ratio]);
    assert.deepEqual(drawnSize, [canvas.width, canvas.height]);
    assert.deepEqual(scale, [ratio, ratio]);
    assert.deepEqual(text, ["北京", "+12.1%"]);
  }
  show = false;
  text.length = 0;
  chart.getDataURL = () => "data:image/png;base64,";
  ctx.loadImageByURL = async () => ({ width: 3600, height: 1680 });
  await ctx.exportCurrentChartImage(4);
  assert.deepEqual(text, []);
  assert.deepEqual(drawnSize, [3600, 1680]);
});
