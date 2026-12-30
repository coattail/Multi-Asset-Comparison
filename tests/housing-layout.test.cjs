const test = require("node:test");
const assert = require("node:assert/strict");
const { layout, stack, summarize } = require("../housing-analysis.js");
const data = require("../house-price-data.json");

const measure = (text, size) => [...text].reduce((w, c) => w + (/^[0-9.% ]$/.test(c) ? size * 0.6 : size), 0);
const end = data.dates.indexOf("2026-11");
const rows = data.cities.map(city => {
  const normalized = data.values[city.id];
  const stats = summarize(data, city.id, data.dates, normalized, 0, end);
  return { name: city.name, normalized, drawdown: stats.drawdown, color: "#00f", ink: "#036" };
});
const defaults = {
  grid: { left: 52, top: 36, right: 34, bottom: 92 }, font: "serif",
  start: 0, end, min: 60, max: 600, background: "#09131b", ink: "#fff", measure,
};
function checkLabels(result, width, height) {
  const boxes = [];
  for (const graphic of result.graphics) {
    if (graphic.type !== "text") continue;
    const { x, y, text, font, align, stroke, backgroundColor } = graphic.style;
    assert.equal(backgroundColor, undefined);
    assert.equal(stroke, defaults.background);
    const size = Number(font.match(/(\d+)px/)[1]);
    const w = measure(text, size);
    const left = x - (align === "left" ? 0 : align === "right" ? w : w / 2);
    const box = { left, right: left + w, top: y - size / 2, bottom: y + size / 2, text };
    assert.ok(left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height, text);
    for (const other of boxes) {
      assert.ok(box.left >= other.right + 1 || box.right + 1 <= other.left ||
        box.bottom + 1 <= other.top || box.top >= other.bottom + 1, text + " / " + other.text);
    }
    boxes.push(box);
  }
  return boxes;
}

test("measured labels have clear text outlines, no backplates and no collisions", () => {
  for (const width of [270, 348, 520, 619, 620, 700, 800, 1016, 1234]) {
    const height = Math.max(330, width * 0.74);
    for (let n = 1; n <= rows.length; n++) {
      const series = rows.slice(0, n);
      const result = layout({ ...defaults, series, width, height });
      const labels = checkLabels(result, width, height);
      if (n === 1) {
        for (const prefix of ["最高点", "累计跌幅", "跌回"]) {
          assert.ok(labels.some(box => box.text.startsWith(prefix)), prefix);
        }
      } else if (width < 620) {
        assert.equal(labels.length, 0, "narrow plots show a separate summary");
      } else {
        assert.equal(labels.filter(box => box.text.startsWith("跌回")).length,
          series.filter(item => item.drawdown).length);
      }
    }
  }
});

test("tied endpoints remain in order and in bounds", () => {
  for (const target of [5, 190, 470]) {
    const packed = stack(Array(6).fill(target), 60, 400, 45);
    assert.ok(packed[0] >= 60 && packed.at(-1) <= 400);
    packed.slice(1).forEach((y, i) => assert.ok(y - packed[i] >= 45));
  }
});

test("geometry uses the zoom window, not the unfiltered date axis", () => {
  const series = [rows[0]];
  const start = series[0].drawdown.peakIndex;
  const result = layout({ ...defaults, width: 900, height: 650, series, start });
  const peak = result.graphics.find(item => item.type === "circle");
  assert.equal(peak.shape.cx, defaults.grid.left);
});

test("move a summary covering price lines below the plot and exclude hidden items", () => {
  const table = { left: 64, top: 20, right: 660, bottom: 560 };
  const opts = { ...defaults, series: rows.slice(0, 2), width: 960, height: 650, table };
  const result = layout(opts);
  assert.equal(result.dockTable, true);
  assert.equal(result.graphics.filter(g => g.type === "text" && g.style.text.startsWith("↓")).length, 2);
  assert.equal(layout({ ...opts, series: [] }).graphics.length, 0);
});

test("coincident peaks and long city names keep every drawdown and date readable", () => {
  const series = ["石家庄", "秦皇岛", "呼和浩特", "哈尔滨", "牡丹江", "乌鲁木齐"]
    .map(name => ({ ...rows[0], name }));
  for (const width of [620, 800, 1100]) {
    const result = layout({ ...defaults, series, width, height: 500 });
    const labels = checkLabels(result, width, 500);
    assert.equal(labels.filter(box => box.text.startsWith("跌回")).length, 6);
    assert.equal(labels.filter(box => box.text.startsWith("↓")).length, 6);
  }
});
