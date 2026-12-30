// Calendar comparisons use each source's uncut history. Peaks belong to the visible range.
const HousingAnalysis = (() => {
  function previousMonth(month, distance) {
    const [year, m] = month.split("-").map(Number);
    const index = year * 12 + m - 1 - distance;
    return Math.floor(index / 12) + "-" + String(index % 12 + 1).padStart(2, "0");
  }

  function historicalMatch(values, dates, latest, peakMonth) {
    // Earliest crossing on the way up. Do not invent an intersection across a data gap.
    const tolerance = Math.max(0.01, Math.abs(latest) * 0.00025);
    for (let i = 0; i < dates.length && dates[i] <= peakMonth; i++) {
      const value = values[i];
      if (!Number.isFinite(value)) continue;
      if (Math.abs(value - latest) <= tolerance) return dates[i];
      const prior = values[i - 1];
      if (Number.isFinite(prior) && prior < latest && value >= latest &&
          dates[i - 1] === previousMonth(dates[i], 1)) {
        return latest - prior <= value - latest ? dates[i - 1] : dates[i];
      }
    }
    return null;
  }

  function summarize(dataset, cityId, months, values, start, end) {
    const dates = dataset.dates;
    const history = dataset.values[cityId];
    let peak = -1;
    let latest = -1;
    for (let i = start; i <= end; i++) {
      if (!Number.isFinite(values[i])) continue;
      latest = i;
      if (peak < 0 || values[i] > values[peak]) peak = i;
    }
    if (latest < 0) return { drawdown: null };
    const latestDate = months[latest];
    const latestValue = values[latest];
    const peakDate = months[peak];
    const peakValue = values[peak];
    const current = history[dates.indexOf(latestDate)];
    const change = (distance) => {
      const base = history[dates.indexOf(previousMonth(latestDate, distance))];
      return Number.isFinite(current) && Number.isFinite(base) && base > 0
        ? (current / base - 1) * 100 : null;
    };
    const drawdownFromPeakPct = (latestValue / peakValue - 1) * 100;
    const eligible = drawdownFromPeakPct <= -10 + 1e-9;
    const recoverMonth = eligible && Number.isFinite(current)
      ? historicalMatch(history, dates, current, peakDate) : null;
    return {
      latestDate, latestValue, peakDate, peakValue, drawdownFromPeakPct, recoverMonth,
      momPct: change(1), yoyPct: change(12),
      drawdown: eligible ? {
        peakIndex: peak, peakMonth: peakDate, peakValue, latestIndex: latest, latestValue,
        drawdownPct: drawdownFromPeakPct, recoverMonth,
        recoverIndex: recoverMonth ? Math.max(start, months.indexOf(recoverMonth)) : null,
      } : null,
    };
  }

  // Pack labels in endpoint order. Ordered runs keep leaders from crossing, even on ties.
  function stack(targets, min, max, gap) {
    // Merge colliding runs around their mean so leaders spread in both directions.
    const runs = [];
    targets.forEach((y, i) => {
      const run = { start: i, count: 1, sum: y - gap * i };
      while (runs.length && runs.at(-1).mean > run.sum / run.count) {
        const previous = runs.pop();
        run.start = previous.start;
        run.sum += previous.sum;
        run.count += previous.count;
      }
      run.mean = run.sum / run.count;
      runs.push(run);
    });
    const cap = max - (targets.length - 1) * gap;
    return runs.flatMap(run => Array.from({ length: run.count }, (_, i) =>
      Math.max(min, Math.min(cap, run.mean)) + (run.start + i) * gap));
  }

  function intersects(a, b, gap = 4) {
    return a.left < b.right + gap && a.right > b.left - gap &&
      a.top < b.bottom + gap && a.bottom > b.top - gap;
  }

  function layout({ series, start, end, min, max, width, height, grid, table, font, background, ink, measure }) {
    const active = series.filter(item => item.drawdown);
    const compact = width < 620;
    const grouped = active.length > 0 && series.length > 1;
    const side = grouped && !compact;
    const bottom = grouped && compact;
    const longestName = Math.max(0, ...series.map(item => item.endLabelSub ? 3 : item.name.length));
    const margin = side ? (width < 800 ? 136 : 154)
      : Math.max(grid.right, longestName * (width <= 520 ? 11 : width <= 760 ? 14 : 18) + 10);
    const left = grid.left;
    const right = width - margin;
    const top = grid.top;
    const baseline = height - grid.bottom;
    const x = index => left + (right - left) * (index - start) / Math.max(1, end - start);
    const y = value => top + (baseline - top) * (max - value) / (max - min);
    const paths = [];
    const endpoints = [];
    for (const item of series) {
      let last = null;
      for (let i = start; i <= end; i++) {
        const value = item.normalized[i];
        if (!Number.isFinite(value)) continue;
        const point = { x: x(i), y: y(value) };
        if (last && last.index === i - 1) {
          paths.push({ left: last.x, right: point.x,
            top: Math.min(last.y, point.y), bottom: Math.max(last.y, point.y) });
        }
        last = { ...point, index: i };
      }
      if (last) endpoints.push({ ...last, item });
    }
    const blocked = rect => rect.right >= right - 8 ||
      paths.some(path => intersects(rect, path, 7));
    let shift = 0;
    if (table && !compact && blocked(table)) {
      shift = Math.min(0, left + 12 - table.left);
      table = { ...table, left: table.left + shift, right: table.right + shift };
    }
    const dockTable = !!table && (compact || blocked(table));
    const graphics = [];
    const occupied = table && !dockTable ? [table] : [];
    const textBoxes = [];
    const result = { graphics, margin, side, dockTable, shift };
    if (!active.length) return result;

    function line(points, color, dashed = true) {
      graphics.push({ type: "polyline", silent: true, z: dashed ? 1 : 4, shape: { points },
        style: { stroke: color, fill: null, lineWidth: dashed ? 1.25 : 1,
          lineDash: dashed ? [5, 4] : null, opacity: dashed ? 0.68 : 0.85 } });
    }
    function dot(cx, cy, fill, r) {
      graphics.push({ type: "circle", silent: true, z: 5, shape: { cx, cy, r },
        style: { fill, stroke: background, lineWidth: 1.5 } });
    }
    function label(text, cx, cy, fill, size, align = "center", weight = 700) {
      graphics.push({ type: "text", silent: true, z: 8, style: {
        text, x: cx, y: cy, align, verticalAlign: "middle", fill, font: weight + " " + size + "px " + font,
        stroke: background, lineWidth: compact ? 2.5 : 3.5, lineJoin: "round", strokeFirst: true,
      } });
    }

    // Reject collisions, then favor positions near the anchor and clear of the curves.
    function place(text, size, color, anchors, curveCost = 72) {
      const half = measure(text, size) / 2 + 3;
      const h = size * 0.65 + 1;
      let best;
      for (const [cx, cy, penalty] of anchors) {
        const px = Math.max(left + half + 3, Math.min(right - half - 3, cx));
        const py = Math.max(7 + h, Math.min(baseline - h - 3, cy));
        const box = { left: px - half, right: px + half, top: py - h, bottom: py + h };
        if (box.right > right || occupied.some(other => intersects(box, other))) continue;
        if (box.top < 35 && box.right > width - 73) continue;
        const score = penalty + Math.abs(px - cx) + Math.abs(py - cy) +
          (paths.some(path => intersects(box, path, 2)) ? curveCost : 0);
        if (!best || score < best.score) best = { px, py, box, score };
      }
      if (!best) return null;
      occupied.push(best.box);
      textBoxes.push(best.box);
      label(text, best.px, best.py, color, size);
      return best;
    }

    const size = compact ? 12 : width < 800 ? 13 : 15;
    const dateText = month => month ? month.replace("-", ".") : "—";
    for (const item of active) {
      const d = item.drawdown;
      const px = x(d.peakIndex), py = y(d.peakValue), endY = y(d.latestValue);
      dot(px, py, item.color, compact ? 3 : 4);
      dot(x(d.latestIndex), endY, item.color, compact ? 3 : 4);
      occupied.push({ left: px - 3, right: px + 3, top: py - 3, bottom: py + 3 });
      if (bottom) continue;
      if (endY > py + 14) {
        occupied.push({ left: px - 4, right: px + 4, top: endY - 8, bottom: endY });
        line([[px, py + 5], [px, endY - 3]], item.color);
        line([[px - 4, endY - 8], [px, endY - 2], [px + 4, endY - 8]], item.color, false);
      }
      if (d.recoverIndex !== null) {
        const rx = x(d.recoverIndex);
        occupied.push({ left: rx, right: rx + 7, top: endY - 4, bottom: endY + 4 });
        line([[rx, endY], [x(d.latestIndex), endY]], item.color);
        line([[rx + 6, endY - 4], [rx + 1, endY], [rx + 6, endY + 4]], item.color, false);
      }
    }
    if (bottom) return result;
    for (const item of active) {
      const d = item.drawdown;
      const px = x(d.peakIndex), py = y(d.peakValue), endY = y(d.latestValue);
      const candidates = [];
      for (const dy of [-19, -39, 20, 41, -62, 63, -84, 85]) {
        for (const dx of [0, -46, 46, -92, 92]) {
          candidates.push([px + dx, py + dy, Math.abs(dy) + Math.abs(dx) / 2 + (dy > 0 ? 17 : 0)]);
        }
      }
      const peak = place("最高点 " + dateText(d.peakMonth), size - 1, item.ink, candidates);
      if (peak && Math.hypot(peak.px - px, peak.py - py) > 28) {
        line([[px, py], [peak.px, peak.py + Math.sign(py - peak.py) * 9]], item.color, false);
      }
      if (side) continue;

      const fall = [], recovery = [];
      const rx = x(d.recoverIndex ?? start);
      for (const shift of [0, -1, 1, -2, 2, -3, 3, -4, 4]) {
        const step = (size + 9) * shift;
        for (const offset of [0, -32, 32, -62, 62, -94, 94]) {
          fall.push([px + offset, (py + endY) / 2 + step, Math.abs(step) * 1.5 + Math.abs(offset) / 2]);
          recovery.push([(rx + x(d.latestIndex)) / 2 + offset, endY + step,
            Math.abs(offset) / 3 + Math.abs(step) * 2]);
        }
      }
      const decline = place("累计跌幅 " + Math.abs(d.drawdownPct).toFixed(1) + "%",
        size, item.ink, fall, 26);
      if (decline && (decline.box.left > px || decline.box.right < px)) {
        const target = decline.px > px ? decline.box.left : decline.box.right;
        line([[px, (py + endY) / 2], [target, decline.py]], item.color, false);
      }
      place(d.recoverMonth ? "跌回 " + dateText(d.recoverMonth) : "跌回 —", size, item.ink, recovery, 22);
    }
    // Cut the guides at the measured text edges, leaving the chart background transparent.
    for (const guide of graphics.filter(g => g.type === "polyline" && g.style.lineDash)) {
      const [a, b] = guide.shape.points;
      const axis = a[0] === b[0] ? 1 : 0;
      const pos = a[1 - axis];
      const intervals = textBoxes.filter(box => axis
        ? pos >= box.left && pos <= box.right : pos >= box.top && pos <= box.bottom)
        .map(box => axis ? [box.top, box.bottom] : [box.left, box.right])
        .sort((u, v) => u[0] - v[0]);
      for (const [lo, hi] of intervals) {
        if (hi <= a[axis] || lo >= b[axis]) continue;
        if (lo > a[axis]) {
          const endPoint = [...a];
          endPoint[axis] = lo;
          line([[...a], endPoint], guide.style.stroke);
        }
        a[axis] = Math.min(hi, b[axis]);
      }
    }

    if (side) {
      endpoints.sort((a, b) => a.y - b.y);
      const gap = size * 2 + 15;
      const rows = stack(endpoints.map(p => p.y), top + 19, baseline - 18, gap);
      const textX = right + 30;
      endpoints.forEach(({ item, x: cx, y: cy }, index) => {
        const row = rows[index];
        const d = item.drawdown;
        const name = item.endLabelSub ? item.endLabelSub.replace(/[（）]/g, "") : item.name;
        line([[cx, cy], [right + 5, cy], [textX - 8, row], [textX - 4, row]], item.color, false);
        const nameSize = Math.min(size, Math.floor((margin - 42 - measure("↓99.9%", size)) / name.length));
        label(name, textX, d ? row - 9 : row, item.ink, nameSize, "left");
        if (!d) return;
        label("↓" + Math.abs(d.drawdownPct).toFixed(1) + "%", width - 8, row - 9, item.ink, size, "right");
        label("跌回 " + dateText(d.recoverMonth), textX, row + 10, ink, size - 1, "left", 500);
      });
    }
    return result;
  }

  return { summarize, layout, stack };
})();

if (typeof module !== "undefined") module.exports = HousingAnalysis;
