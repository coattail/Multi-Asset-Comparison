// Preserve the live table's CSS scale, wrapping and column widths in a PNG.
// The caller sets the canvas transform to the requested output pixel ratio.
function drawChartSummary(ctx, stage, overlay, lineColor) {
  if (!overlay?.classList.contains("show") || !overlay.offsetWidth) return;
  const scale = overlay.getBoundingClientRect().width / overlay.offsetWidth;
  const docked = overlay.classList.contains("is-docked");
  const walker = document.createTreeWalker(overlay, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.data.trim()) continue;
    range.selectNodeContents(node);
    const rects = range.getClientRects();
    if (!rects.length) continue;
    const element = node.parentElement;
    const style = getComputedStyle(element);
    if (style.visibility !== "visible") continue;
    const city = docked && element.classList.contains("chart-stats-city-main");
    if (city) {
      const dot = getComputedStyle(element, "::before");
      const radius = parseFloat(dot.width) * scale / 2;
      if (radius > 0) {
        ctx.fillStyle = dot.backgroundColor;
        ctx.beginPath();
        ctx.arc(rects[0].left - stage.left - parseFloat(dot.marginRight) * scale - radius,
          rects[0].top - stage.top + rects[0].height / 2, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.font = style.fontWeight + " " + parseFloat(style.fontSize) * scale + "px " + style.fontFamily;
    ctx.fillStyle = (city && style.getPropertyValue("--line-ink")) || style.color;
    const paint = (text, rect) => {
      if (!rect?.width || !rect.height) return;
      const x = rect.left - stage.left + rect.width / 2;
      const y = rect.top - stage.top + rect.height / 2;
      const stroke = parseFloat(style.webkitTextStrokeWidth) * scale;
      if (stroke > 0) {
        ctx.lineWidth = stroke;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.strokeText(text, x, y, rect.width);
      }
      ctx.fillText(text, x, y, rect.width);
    };
    if (rects.length === 1) {
      paint(node.data, rects[0]);
    } else {
      // A wrapped note has soft breaks that are absent from innerText.
      let offset = 0;
      for (const character of node.data) {
        range.setStart(node, offset);
        offset += character.length;
        range.setEnd(node, offset);
        paint(character, range.getBoundingClientRect());
      }
    }
  }
  const table = overlay.querySelector("table");
  const rect = table.getBoundingClientRect();
  ctx.fillStyle = lineColor;
  for (const y of [rect.top, table.tHead.getBoundingClientRect().bottom, rect.bottom]) {
    ctx.fillRect(rect.left - stage.left, y - stage.top, rect.width, 0.8);
  }
  ctx.restore();
}
