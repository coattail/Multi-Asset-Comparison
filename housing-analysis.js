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

    const guideWidth = width <= 520 ? 1.15 : width <= 760 ? 1.3 : 1.625;
    const dateStyle = { weight: 400, outline: compact ? 1.25 : 1.6, opacity: 0.92 };
    const crossingDate = { ...dateStyle, outline: compact ? 1.75 : 2.2, opacity: 1 };
    const emphasis = { weight: 700, outline: compact ? 2.5 : 3.5 };

    function line(points, color, dashed = true) {
      graphics.push({ type: "polyline", silent: true, z: dashed ? 1 : 4, shape: { points },
        style: { stroke: color, fill: null, lineWidth: dashed ? guideWidth : 1,
          lineDash: dashed ? [5, 4] : null, opacity: dashed ? 0.84 : 0.85 } });
    }
    function dot(cx, cy, fill, r) {
      graphics.push({ type: "circle", silent: true, z: 5, shape: { cx, cy, r },
        style: { fill, stroke: background, lineWidth: 1.5 } });
    }
    function label(text, cx, cy, fill, size, align = "center", style = emphasis) {
      graphics.push({ type: "text", silent: true, z: 8, style: {
        text, x: cx, y: cy, align, verticalAlign: "middle", fill, font: style.weight + " " + size + "px " + font,
        opacity: style.opacity ?? 1, stroke: background, lineWidth: style.outline, lineJoin: "round", strokeFirst: true,
      } });
    }

    // Reject collisions, then favor positions near the anchor and clear of the curves.
    function place(text, size, color, anchors, curveCost = 72, style = emphasis) {
      const half = measure(text, size, style.weight) / 2 + 3;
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
      label(text, best.px, best.py, color, size, "center", style);
      return best;
    }

    const size = compact ? 12 : width < 800 ? 13 : 15;
    const dateText = month => month ? month.replace("-", ".") : "—";
    const guides = [];
    for (const item of active) {
      const d = item.drawdown;
      const px = x(d.peakIndex), py = y(d.peakValue), endY = y(d.latestValue);
      dot(px, py, item.color, compact ? 3 : 4);
      dot(x(d.latestIndex), endY, item.color, compact ? 3 : 4);
      occupied.push({ left: px - 3, right: px + 3, top: py - 3, bottom: py + 3 });
      if (bottom) continue;
      if (d.recoverIndex !== null) {
        const rx = x(Math.max(start, d.recoverIndex)), ex = x(d.latestIndex);
        guides.push({ item, rx, ex, endY });
        occupied.push({ left: rx, right: rx + 7, top: endY - 4, bottom: endY + 4 });
        occupied.push({ left: ex - 4, right: ex + 4, top: endY - 4, bottom: endY + 4 });
        line([[rx, endY], [ex, endY]], item.color);
        line([[rx + 6, endY - 4], [rx + 1, endY], [rx + 6, endY + 4]], item.color, false);
      }
    }
    if (bottom) return result;

    // Reserve the midpoint before placing vertical arrows or peak labels. Short
    // guides have fewer options when two dates share the same level.
    const inline = new Set();
    guides.sort((a, b) => (a.ex - a.rx) - (b.ex - b.rx));
    for (const { item, rx, ex, endY } of guides) {
      const text = "跌回 " + dateText(item.drawdown.recoverMonth);
      const fontSize = side ? size - 1 : size;
      const half = measure(text, fontSize, dateStyle.weight) / 2 + 5;
      const h = fontSize / 2 + 2;
      const mid = (rx + ex) / 2;
      const candidates = [mid];
      for (const box of occupied) {
        if (box.bottom + 2 <= endY - h || box.top - 2 >= endY + h) continue;
        candidates.push(box.left - 4 - half, box.right + 4 + half);
      }
      candidates.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
      for (const cx of candidates) {
        const box = { left: cx - half, right: cx + half, top: endY - h, bottom: endY + h };
        if (box.left < rx + 11 || box.right > ex - 9 || occupied.some(o => intersects(box, o, 2))) continue;
        occupied.push(box);
        textBoxes.push(box);
        // Keep a thin halo where a price curve passes directly through the date.
        const crosses = paths.some(path => intersects(box, path, -2));
        label(text, cx, endY, item.ink, fontSize, "center", crosses ? crossingDate : dateStyle);
        inline.add(item);
        break;
      }
    }
    for (const item of active) {
      const d = item.drawdown;
      const px = x(d.peakIndex), py = y(d.peakValue), endY = y(d.latestValue);
      if (endY <= py + 14) continue;
      // Stop just above the lettering if the arrow would land inside a date.
      let tip = endY - 2;
      for (const box of textBoxes) {
        if (px >= box.left - 4 && px <= box.right + 4 && endY >= box.top && endY <= box.bottom) {
          tip = box.top - 3;
        }
      }
      if (tip <= py + 12) continue;
      line([[px, py + 5], [px, tip - 1]], item.color);
      const arrow = { left: px - 4, right: px + 4, top: tip - 6, bottom: tip };
      if (textBoxes.some(box => intersects(arrow, box, 2))) continue;
      occupied.push(arrow);
      line([[px - 4, tip - 6], [px, tip], [px + 4, tip - 6]], item.color, false);
    }
    for (const item of active) {
      const d = item.drawdown;
      const px = x(d.peakIndex), py = y(d.peakValue), endY = y(d.latestValue);
      const candidates = [];
      for (const dy of [-19, -39, 20, 41, -62, 63, -84, 85]) {
        for (const dx of [0, -46, 46, -92, 92]) {
          const leader = { left: px + Math.min(dx, 0), right: px + Math.max(dx, 0),
            top: py + Math.min(dy, 0), bottom: py + Math.max(dy, 0) };
          const crossesLabel = textBoxes.some(box => intersects(leader, box, 1));
          const cost = Math.abs(dy) + Math.abs(dx) / 2 + (dy > 0 ? 17 : 0);
          candidates.push([px + dx, py + dy, cost + (crossesLabel ? 180 : 0)]);
        }
      }
      const peak = place("最高点 " + dateText(d.peakMonth), size - 1, item.ink, candidates);
      if (peak && Math.hypot(peak.px - px, peak.py - py) > 28) {
        line([[px, py], [peak.px, peak.py + Math.sign(py - peak.py) * 9]], item.color, false);
      }
      if (side) continue;

      const fall = [], recovery = [];
      const rx = x(Math.max(start, d.recoverIndex ?? start));
      for (const shift of [0, -1, 1, -2, 2, -3, 3, -4, 4]) {
        const step = (size + 9) * shift;
        for (const offset of [0, -32, 32, -62, 62, -94, 94]) {
          fall.push([px + offset, (py + endY) / 2 + step, Math.abs(step) * 1.5 + Math.abs(offset) / 2]);
          if (!inline.has(item)) {
            recovery.push([(rx + x(d.latestIndex)) / 2 + offset, endY + step,
              Math.abs(offset) / 3 + Math.abs(step) * 2]);
          }
        }
      }
      const decline = place("累计跌幅 " + Math.abs(d.drawdownPct).toFixed(1) + "%",
        size, item.ink, fall, 26);
      if (decline && (decline.box.left > px || decline.box.right < px)) {
        const target = decline.px > px ? decline.box.left : decline.box.right;
        line([[px, (py + endY) / 2], [target, decline.py]], item.color, false);
      }
      if (recovery.length) place("跌回 " + dateText(d.recoverMonth), size, item.ink, recovery, 22, dateStyle);
    }
    // Clip both dashed guides and diagonal peak leaders at the text edges.
    // Intersect each segment's [0, 1] parameter range with each label box.
    for (const guide of graphics.filter(g => g.type === "polyline" && g.shape.points.length === 2)) {
      const [a, b] = guide.shape.points;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const at = t => [a[0] + dx * t, a[1] + dy * t];
      const intervals = [];
      for (const box of textBoxes) {
        let lo = 0, hi = 1;
        if (!dx && (a[0] < box.left || a[0] > box.right)) continue;
        if (!dy && (a[1] < box.top || a[1] > box.bottom)) continue;
        if (dx) {
          lo = Math.max(lo, ((dx > 0 ? box.left : box.right) - a[0]) / dx);
          hi = Math.min(hi, ((dx > 0 ? box.right : box.left) - a[0]) / dx);
        }
        if (dy) {
          lo = Math.max(lo, ((dy > 0 ? box.top : box.bottom) - a[1]) / dy);
          hi = Math.min(hi, ((dy > 0 ? box.bottom : box.top) - a[1]) / dy);
        }
        if (lo < hi) intervals.push([lo, hi]);
      }
      let startAt = 0;
      for (const [lo, hi] of intervals.sort((u, v) => u[0] - v[0])) {
        if (lo > startAt) line([at(startAt), at(lo)], guide.style.stroke, !!guide.style.lineDash);
        startAt = Math.max(startAt, hi);
      }
      guide.shape.points[0] = startAt === 1 ? b : at(startAt);
    }

    if (side) {
      endpoints.sort((a, b) => a.y - b.y);
      const gap = inline.size === active.length ? size + 9 : size * 2 + 15;
      const rows = stack(endpoints.map(p => p.y), top + 19, baseline - 18, gap);
      const textX = right + 30;
      endpoints.forEach(({ item, x: cx, y: cy }, index) => {
        const row = rows[index];
        const d = item.drawdown;
        const name = item.endLabelSub ? item.endLabelSub.replace(/[（）]/g, "") : item.name;
        line([[cx, cy], [right + 5, cy], [textX - 8, row], [textX - 4, row]], item.color, false);
        const nameSize = Math.min(size, Math.floor((margin - 42 - measure("↓99.9%", size)) / name.length));
        const fallback = d && !inline.has(item);
        const nameY = fallback ? row - 9 : row;
        label(name, textX, nameY, item.ink, nameSize, "left");
        if (!d) return;
        label("↓" + Math.abs(d.drawdownPct).toFixed(1) + "%", width - 8, nameY, item.ink, size, "right");
        if (fallback) label("跌回 " + dateText(d.recoverMonth), textX, row + 10, ink, size - 1, "left", dateStyle);
      });
    }
    return result;
  }

  return { summarize, layout, stack };
})();

if (typeof module !== "undefined") module.exports = HousingAnalysis;
