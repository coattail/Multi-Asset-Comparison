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

test("dates bisect visible guides and leave matching gaps on both sides", () => {
  for (const [series, width, height, start] of [
    [rows, 1016, 752, 0], [rows.slice(0, 1), 348, 330, 0], [rows.slice(0, 1), 900, 650, 95],
  ]) {
    const result = layout({ ...defaults, series, width, height, start });
    const labels = checkLabels(result, width, height);
    const { grid, min, max } = defaults;
    const x = i => grid.left + (width - result.margin - grid.left) * (i - start) / (end - start);
    const lines = result.graphics.filter(g => g.type === "polyline" && g.style.lineDash);
    for (const { drawdown: d } of series) {
      const mid = (x(Math.max(start, d.recoverIndex)) + x(d.latestIndex)) / 2;
      const y = grid.top + (height - grid.top - grid.bottom) * (max - d.latestValue) / (max - min);
      const date = labels.find(box => box.text === "跌回 " + d.recoverMonth.replace("-", "."));
      assert.ok(Math.abs((date.left + date.right) / 2 - mid) < 0.01, date.text);
      assert.ok(Math.abs((date.top + date.bottom) / 2 - y) < 0.01, date.text);
      const segments = lines.map(g => g.shape.points).filter(([a, b]) => a[1] === y && b[1] === y);
      assert.ok(segments.every(([a, b]) => b[0] < date.left || a[0] > date.right));
      const before = Math.max(...segments.map(([, b]) => b[0]).filter(v => v < mid));
      const after = Math.min(...segments.map(([a]) => a[0]).filter(v => v > mid));
      assert.ok(Math.abs((mid - before) - (after - mid)) < 0.01);
    }
  }
});

test("use regular weight dates, finer outlines and responsive dashed guides", () => {
  for (const [width, expected] of [[348, 1.15], [680, 1.3], [1016, 1.625]]) {
    const { graphics } = layout({ ...defaults, series: rows.slice(0, 1), width, height: 520 });
    const date = graphics.find(g => g.style.text?.startsWith("跌回")).style;
    const decline = graphics.find(g => g.style.text?.startsWith("累计跌幅")).style;
    assert.match(date.font, /^400 /);
    assert.ok(date.lineWidth > 0 && date.lineWidth < decline.lineWidth);
    const dashed = graphics.filter(g => g.style.lineDash);
    assert.ok(dashed.length > 1);
    assert.ok(dashed.every(g => g.style.lineWidth === expected && g.style.opacity === 0.84));
  }
});

test("close dates move along their shared line without hiding the decline", () => {
  const series = [rows[0], { ...rows[0], name: "对照" }];
  const result = layout({ ...defaults, width: 900, height: 650, series });
  const labels = checkLabels(result, 900, 650);
  const dates = labels.filter(box => box.text.startsWith("跌回"));
  assert.equal(dates.length, 2);
  assert.equal(dates[0].top, dates[1].top);
  assert.ok(dates.every(box => box.right < 900 - result.margin));
  assert.equal(labels.filter(box => box.text.startsWith("↓")).length, 2);
});

test("peak leaders and guides leave the date lettering clear on small plots", () => {
  for (const width of [620, 653, 695, 780]) {
    const result = layout({ ...defaults, series: rows, width, height: 500 });
    const dates = checkLabels(result, width, 500).filter(box => box.text.startsWith("跌回"));
    for (const g of result.graphics) {
      if (g.type !== "polyline" || g.shape.points.length !== 2) continue;
      const [[x, y], [u, v]] = g.shape.points;
      const length = Math.ceil(Math.hypot(u - x, v - y));
      for (let i = 0; i < length; i++) {
        const px = x + (u - x) * i / length, py = y + (v - y) * i / length;
        assert.ok(!dates.some(box => px > box.left && px < box.right && py > box.top && py < box.bottom));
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
