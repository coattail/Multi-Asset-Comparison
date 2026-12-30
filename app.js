let raw = null;
let activeSourceMeta = null;

const SOURCE_CONFIGS = [
  {
    key: "centaline6",
    label: "中原领先指数（6城）",
    legendLabel: "中原",
    sourceTitle: "中原领先指数（月度）",
    heroSubtitle: "数据来源：Wind、中原研究中心",
    defaultSelectedNames: null,
    globalKey: "HOUSE_PRICE_SOURCE_DATA",
    scriptUrl: "house-price-data.js?v=20261216-housing-november",
    data: window.HOUSE_PRICE_SOURCE_DATA,
  },
  {
    key: "nbs70",
    label: "国家统计局（二手住宅70城）",
    legendLabel: "统计局",
    sourceTitle: "国家统计局70城二手住宅销售价格指数（上月=100，链式定基）",
    heroSubtitle: "数据来源：国家统计局（70城二手住宅销售价格指数）",
    defaultSelectedNames: ["北京", "上海", "广州", "深圳", "天津", "重庆"],
    globalKey: "HOUSE_PRICE_SOURCE_DATA_NBS_70",
    scriptUrl: "house-price-data-nbs-70.js?v=20261216-housing-november",
    data: window.HOUSE_PRICE_SOURCE_DATA_NBS_70,
  },
];

const cityListEl = document.getElementById("cityList");
const citySearchEl = document.getElementById("citySearch");
const startMonthEl = document.getElementById("startMonth");
const endMonthEl = document.getElementById("endMonth");
const dataSourceEl = document.getElementById("dataSource");
const themeModeEl = document.getElementById("themeMode");
const cityBlockTitleEl = document.getElementById("cityBlockTitle");
const compareSourceEl = document.getElementById("compareSource");
const compareHintEl = document.getElementById("compareHint");
const renderBtn = document.getElementById("renderBtn");
const selectAllBtn = document.getElementById("selectAllBtn");
const clearAllBtn = document.getElementById("clearAllBtn");
const drawdownBtn = document.getElementById("drawdownBtn");
const chartTableBtn = document.getElementById("chartTableBtn");
const statusEl = document.getElementById("statusText");
const summaryBodyEl = document.getElementById("summaryBody");
const chartTitleEl = document.getElementById("chartTitle");
const chartMetaEl = document.getElementById("chartMeta");
const footnoteEl = document.getElementById("footnoteText");
const chartStatsOverlayEl = document.getElementById("chartStatsOverlay");
const chartEl = document.getElementById("chart");
const chartStageEl = chartEl ? chartEl.closest(".chart-stage") : null;
const timeZoomWidgetEl = document.getElementById("timeZoomWidget");
const timeZoomRangeTextEl = document.getElementById("timeZoomRangeText");
const timeZoomFillEl = document.getElementById("timeZoomFill");
const timeZoomStartEl = document.getElementById("timeZoomStart");
const timeZoomEndEl = document.getElementById("timeZoomEnd");
const sourceSubtitleEl = document.getElementById("sourceSubtitleText");
const THEME_MODE_STORAGE_KEY = "house-price-theme-mode";
const THEME_MODE_LIGHT = "light";
const THEME_MODE_DARK = "dark";

const chart =
  typeof window !== "undefined" &&
  window.echarts &&
  typeof window.echarts.init === "function" &&
  chartEl
    ? window.echarts.init(chartEl, null, {
        renderer: "canvas",
      })
    : null;

const LEGACY_CORE_CITY_COLORS = Object.freeze({
  北京: "#5b9bd5",
  上海: "#e2843f",
  深圳: "#5d8f47",
  广州: "#e6b311",
  香港: "#1d1d1d",
  天津: "#7d8b99",
});
const LEGACY_CORE_CITY_COLORS_DARK = Object.freeze({
  北京: "#73c5ff",
  上海: "#f7b34d",
  深圳: "#74d29c",
  广州: "#f2cf6b",
  香港: "#c9d5df",
  天津: "#8db3cc",
});
const OTHER_CITY_DISTINCT_PALETTE = [
  "#1f84cd",
  "#1d9aa0",
  "#3f69d6",
  "#4f94bb",
  "#5f8d45",
  "#be7d2e",
  "#6a78d8",
  "#0f8a80",
  "#8a60b7",
  "#5f7e92",
  "#ba6b65",
  "#2d5fb7",
  "#2d8d9b",
  "#7b7fbf",
];
const OTHER_CITY_DISTINCT_PALETTE_DARK = [
  "#7ec8ff",
  "#f5b56a",
  "#7fded5",
  "#f29b5d",
  "#95b8ff",
  "#e8c96d",
  "#8fd1ff",
  "#d59b63",
  "#7cc2b8",
  "#c1b2ff",
  "#efc07a",
  "#9fd0f0",
  "#f0aa67",
  "#9ed9c3",
  "#c3d3df",
];
const dynamicCityColorMaps = {
  [THEME_MODE_LIGHT]: new Map(),
  [THEME_MODE_DARK]: new Map(),
};
const dynamicColorCursors = {
  [THEME_MODE_LIGHT]: 0,
  [THEME_MODE_DARK]: 0,
};
const OVERLAY_CITY_ORDER = ["北京", "上海", "广州", "深圳", "天津", "香港"];
const OVERLAY_CITY_ORDER_INDEX = new Map(
  OVERLAY_CITY_ORDER.map((name, index) => [name, index]),
);
const chartAxisUtils = window.ChartAxisUtils || {};
const computeVisibleYAxisRange =
  typeof chartAxisUtils.computeVisibleYAxisRange === "function"
    ? chartAxisUtils.computeVisibleYAxisRange
    : () => ({
        min: 80,
        max: 120,
        span: 40,
        labelPrecision: 0,
        source: "default",
      });
const CHART_FONT_FACE = "ProjectChartSTKaiti";
const CHART_FONT_FAMILY =
  '"ProjectChartSTKaiti", "STKaiti", "Kaiti SC", "KaiTi", "BiauKai", serif';
const CHART_FONT_LOAD_TARGETS = Object.freeze([
  `400 16px "${CHART_FONT_FACE}"`,
  `600 16px "${CHART_FONT_FACE}"`,
  `700 16px "${CHART_FONT_FACE}"`,
]);
const CHART_LAYOUT_BASE_WIDTH = 1160;
const CHART_LAYOUT_ASPECT_RATIO = 0.78;
const CHART_LAYOUT_MIN_HEIGHT = 420;
const CHART_LAYOUT_MAX_HEIGHT = 1080;
const OVERLAY_LEFT_RATIO = 0.12;
const OVERLAY_TOP_RATIO = 0.05;
const OVERLAY_SCALE_MIN = 0.72;
const OVERLAY_SCALE_MAX = 1.3;
const CHART_GRID_LAYOUT = Object.freeze({
  left: 70,
  right: 90,
  top: 44,
  bottom: 112,
});
const CHART_THEME_STYLES = Object.freeze({
  [THEME_MODE_LIGHT]: Object.freeze({
    chartBackground: "#fbfeff",
    chartTextColor: "#1d435d",
    legendTextColor: "#000000",
    xAxisLineColor: "#000000",
    xAxisLabelColor: "#000000",
    yAxisLineColor: "#000000",
    yAxisLabelColor: "#000000",
    sliderHandleColor: "rgba(255, 255, 255, 0.82)",
    sliderHandleBorderColor: "rgba(26, 143, 227, 0.84)",
    sliderHandleHoverColor: "rgba(255, 255, 255, 0.95)",
    sliderHandleHoverBorderColor: "rgba(26, 143, 227, 0.95)",
    overlayLineColor: "#607786",
    tooltipBackground: "rgba(248, 253, 255, 0.98)",
    tooltipBorderColor: "rgba(150, 181, 203, 0.96)",
    tooltipTextColor: "#23506c",
    tooltipAxisPointerColor: "rgba(95, 129, 153, 0.9)",
    tooltipExtraCssText:
      "border-radius:8px;box-shadow:0 12px 26px rgba(20,48,74,.22);backdrop-filter:blur(2px);",
  }),
  [THEME_MODE_DARK]: Object.freeze({
    chartBackground: "#09131b",
    chartTextColor: "#dde7ee",
    legendTextColor: "#FFFFFF",
    xAxisLineColor: "#FFFFFF",
    xAxisLabelColor: "#FFFFFF",
    yAxisLineColor: "#FFFFFF",
    yAxisLabelColor: "#FFFFFF",
    sliderHandleColor: "rgba(245, 164, 59, 0.4)",
    sliderHandleBorderColor: "rgba(245, 164, 59, 0.95)",
    sliderHandleHoverColor: "rgba(255, 192, 105, 0.5)",
    sliderHandleHoverBorderColor: "rgba(255, 192, 105, 0.99)",
    overlayLineColor: "#FFFFFF",
    tooltipBackground: "rgba(9, 17, 24, 0.97)",
    tooltipBorderColor: "rgba(245, 164, 59, 0.62)",
    tooltipTextColor: "#dde9f2",
    tooltipAxisPointerColor: "rgba(245, 164, 59, 0.86)",
    tooltipExtraCssText:
      "border-radius:8px;box-shadow:0 18px 36px rgba(0,0,0,.56);backdrop-filter:blur(2px);",
  }),
});
const MAX_SELECTED_CITY_COUNT = 6;
const COMPARE_CITY_WHITELIST = new Set(["北京", "上海", "广州", "深圳", "天津"]);
const OVERLAY_SOURCE_PROFILES = Object.freeze({
  centaline6: {
    tableTitle: "中原领先指数",
    sourceNote: "Wind、中原",
  },
  nbs70: {
    tableTitle: "统计局指数",
    sourceNote: "国家统计局",
  },
});
const PROVINCE_NAME_BY_CODE_PREFIX = Object.freeze({
  "11": "北京",
  "12": "天津",
  "13": "河北",
  "14": "山西",
  "15": "内蒙古",
  "21": "辽宁",
  "22": "吉林",
  "23": "黑龙江",
  "31": "上海",
  "32": "江苏",
  "33": "浙江",
  "34": "安徽",
  "35": "福建",
  "36": "江西",
  "37": "山东",
  "41": "河南",
  "42": "湖北",
  "43": "湖南",
  "44": "广东",
  "45": "广西",
  "46": "海南",
  "50": "重庆",
  "51": "四川",
  "52": "贵州",
  "53": "云南",
  "54": "西藏",
  "61": "陕西",
  "62": "甘肃",
  "63": "青海",
  "64": "宁夏",
  "65": "新疆",
});
const PROVINCE_SEARCH_ALIASES = Object.freeze({
  北京: Object.freeze(["北京", "北京市"]),
  天津: Object.freeze(["天津", "天津市"]),
  河北: Object.freeze(["河北", "河北省"]),
  山西: Object.freeze(["山西", "山西省"]),
  内蒙古: Object.freeze(["内蒙古", "内蒙古自治区"]),
  辽宁: Object.freeze(["辽宁", "辽宁省"]),
  吉林: Object.freeze(["吉林", "吉林省"]),
  黑龙江: Object.freeze(["黑龙江", "黑龙江省"]),
  上海: Object.freeze(["上海", "上海市"]),
  江苏: Object.freeze(["江苏", "江苏省"]),
  浙江: Object.freeze(["浙江", "浙江省"]),
  安徽: Object.freeze(["安徽", "安徽省"]),
  福建: Object.freeze(["福建", "福建省"]),
  江西: Object.freeze(["江西", "江西省"]),
  山东: Object.freeze(["山东", "山东省"]),
  河南: Object.freeze(["河南", "河南省"]),
  湖北: Object.freeze(["湖北", "湖北省"]),
  湖南: Object.freeze(["湖南", "湖南省"]),
  广东: Object.freeze(["广东", "广东省"]),
  广西: Object.freeze(["广西", "广西壮族自治区"]),
  海南: Object.freeze(["海南", "海南省"]),
  重庆: Object.freeze(["重庆", "重庆市"]),
  四川: Object.freeze(["四川", "四川省"]),
  贵州: Object.freeze(["贵州", "贵州省"]),
  云南: Object.freeze(["云南", "云南省"]),
  西藏: Object.freeze(["西藏", "西藏自治区"]),
  陕西: Object.freeze(["陕西", "陕西省"]),
  甘肃: Object.freeze(["甘肃", "甘肃省"]),
  青海: Object.freeze(["青海", "青海省"]),
  宁夏: Object.freeze(["宁夏", "宁夏回族自治区"]),
  新疆: Object.freeze(["新疆", "新疆维吾尔自治区"]),
});
const CITY_LIST_THREE_COLS_CLASS = "city-list--three-cols";
const MIN_DISTINCT_SERIES_COLOR_DISTANCE = 110;
const cityById = new Map();
const cityValidRanges = new Map();
const uiState = {
  showDrawdownAnalysis: false,
  showChartTable: !window.matchMedia("(max-width: 760px), (max-width: 1024px) and (max-height: 600px) and (pointer: coarse)").matches,
  hiddenCityNames: new Set(),
  zoomStartMonth: null,
  zoomEndMonth: null,
  selectedStartMonth: null,
  selectedEndMonth: null,
};
let isApplyingOption = false;
let latestRenderContext = null;
let isSyncingRangeFromSlider = false;
let timeZoomMonths = [];
let timeZoomRenderFrame = null;
let isSyncingTimeZoomInputs = false;
let textMeasureContext = null;
let resizeRenderTimer = null;
let chartFontsReadyPromise = null;
const externalScriptLoadPromises = new Map();
const sourceDataLoadPromises = new Map();
let sourceSwitchNonce = 0;

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function formatNumber(value, digits = 1) {
  if (!isFiniteNumber(value)) return "-";
  return Number(value).toFixed(digits);
}

function formatPercent(value, digits = 1) {
  if (!isFiniteNumber(value)) return "-";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}%`;
}

function formatMonthZh(month) {
  if (!/^\d{4}-\d{2}$/.test(String(month))) return String(month || "-");
  const [year, m] = String(month).split("-");
  return `${year}年${Number(m)}月`;
}

function formatOverlayRangeLabel(startMonth, endMonth) {
  return `${formatMonthZh(startMonth)}－${formatMonthZh(endMonth)}`;
}

function formatOverlayBaseLabel(baseMonth) {
  return `定基${formatMonthZh(baseMonth)}＝100`;
}

function waitForChartFonts(timeoutMs = 1800) {
  if (typeof document === "undefined" || !document.fonts) {
    return Promise.resolve();
  }
  if (typeof document.fonts.load !== "function") {
    return Promise.resolve();
  }
  if (chartFontsReadyPromise) return chartFontsReadyPromise;

  const sampleText = "房价指数";
  const allLoaded =
    typeof document.fonts.check === "function" &&
    CHART_FONT_LOAD_TARGETS.every((descriptor) => document.fonts.check(descriptor, sampleText));
  if (allLoaded) {
    chartFontsReadyPromise = Promise.resolve();
    return chartFontsReadyPromise;
  }

  const loadPromise = Promise.all(
    CHART_FONT_LOAD_TARGETS.map((descriptor) => document.fonts.load(descriptor, sampleText)),
  ).catch(() => undefined);

  const timeoutPromise = new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, timeoutMs));
  });

  chartFontsReadyPromise = Promise.race([loadPromise, timeoutPromise]).then(() => undefined);

  return chartFontsReadyPromise;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    return "&#39;";
  });
}

function getOverlayMonthTextSegments(month) {
  const normalized = normalizeMonthToken(month);
  const matched = normalized.match(/^(\d{4})-(\d{2})$/);
  if (!matched) {
    return [
      {
        text: formatMonthZh(month),
        isDigit: false,
      },
    ];
  }
  const monthNumber = String(Number(matched[2]));
  return [
    { text: matched[1], isDigit: true },
    { text: "年", isDigit: false },
    { text: monthNumber, isDigit: true },
    { text: "月", isDigit: false },
  ];
}

function renderOverlayTextSegmentsHtml(segments) {
  return segments
    .map((segment) => {
      const text = escapeHtml(segment.text);
      if (!segment.isDigit) return text;
      return `<span class="chart-stats-digit">${text}</span>`;
    })
    .join("");
}

function buildOverlayRangeHtml(startMonth, endMonth) {
  const startHtml = renderOverlayTextSegmentsHtml(getOverlayMonthTextSegments(startMonth));
  const endHtml = renderOverlayTextSegmentsHtml(getOverlayMonthTextSegments(endMonth));
  return `${startHtml}<span class="chart-stats-range-sep">－</span>${endHtml}`;
}

function buildOverlayBaseValueHtml(baseMonth) {
  const monthHtml = renderOverlayTextSegmentsHtml(getOverlayMonthTextSegments(baseMonth));
  return `${monthHtml}<span class="chart-stats-base-eq">＝</span><span class="chart-stats-digit">100</span>`;
}

function formatMonthDot(month) {
  const token = normalizeMonthToken(month);
  if (!token) return "";
  const matched = token.match(/^(\d{4})-(\d{2})$/);
  if (!matched) return token;
  return `${matched[1]}.${matched[2]}`;
}

function normalizeMonthToken(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^\d{4}$/.test(text)) {
    return `${text}-01`;
  }
  const matched = text.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (matched) {
    const year = matched[1];
    const month = String(Number(matched[2])).padStart(2, "0");
    return `${year}-${month}`;
  }
  return text;
}

function currentMonthToken() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function enumerateMonths(startMonth, endMonth) {
  const startToken = normalizeMonthToken(startMonth);
  const endToken = normalizeMonthToken(endMonth);
  const startMatched = startToken.match(/^(\d{4})-(\d{2})$/);
  const endMatched = endToken.match(/^(\d{4})-(\d{2})$/);
  if (!startMatched || !endMatched) return [];

  const startYear = Number(startMatched[1]);
  const startMonthNumber = Number(startMatched[2]);
  const endYear = Number(endMatched[1]);
  const endMonthNumber = Number(endMatched[2]);
  if (
    !Number.isFinite(startYear) ||
    !Number.isFinite(startMonthNumber) ||
    !Number.isFinite(endYear) ||
    !Number.isFinite(endMonthNumber)
  ) {
    return [];
  }

  if (startYear > endYear || (startYear === endYear && startMonthNumber > endMonthNumber)) {
    return [];
  }

  const months = [];
  let year = startYear;
  let month = startMonthNumber;
  while (year < endYear || (year === endYear && month <= endMonthNumber)) {
    months.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

function getLatestMonthWithAnyCityValue(dates, valuesById) {
  if (!Array.isArray(dates) || !valuesById || typeof valuesById !== "object") return "";
  const monthTokens = dates.map((item) => normalizeMonthToken(item));
  let latest = "";

  Object.values(valuesById).forEach((series) => {
    if (!Array.isArray(series)) return;
    const limit = Math.min(series.length, monthTokens.length);
    for (let index = 0; index < limit; index += 1) {
      const rawValue = series[index];
      if (rawValue === null || rawValue === undefined || rawValue === "") continue;
      const value = Number(rawValue);
      if (!isFiniteNumber(value)) continue;
      const month = monthTokens[index];
      if (month && (!latest || month > latest)) {
        latest = month;
      }
    }
  });

  return latest;
}

function ensureSourceTimelineByDataAvailability(data) {
  if (!isUsableSourceData(data)) return data;

  // Keep source indices intact when an invalid or missing month creates a gap.
  const monthIndices = new Map();
  const normalizedDates = data.dates.map((item, index) => {
    const token = normalizeMonthToken(item);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(token)) return "";
    monthIndices.set(token, index);
    return token;
  });
  if (monthIndices.size === 0) return data;

  const knownMonths = [...monthIndices.keys()].sort();
  const startMonth = knownMonths[0];
  let endMonth =
    getLatestMonthWithAnyCityValue(normalizedDates, data.values) ||
    knownMonths[knownMonths.length - 1];
  const nowMonth = currentMonthToken();
  if (endMonth > nowMonth) {
    endMonth = nowMonth;
  }
  if (endMonth < startMonth) endMonth = startMonth;

  const timeline = enumerateMonths(startMonth, endMonth);
  if (timeline.length === 0) return data;

  const sourceIndices = timeline.map((month) => monthIndices.get(month));
  const alreadyAligned = sourceIndices.every((index, i) => index === i);
  data.dates = timeline;

  const ids = new Set([...Object.keys(data.values), ...data.cities.map((city) => city?.id).filter(Boolean)]);
  for (const id of ids) {
    const series = Array.isArray(data.values[id]) ? data.values[id] : [];
    if (alreadyAligned && series.length === timeline.length) continue;
    data.values[id] = sourceIndices.map((index) => index === undefined ? null : series[index] ?? null);
  }

  return data;
}

function normalizeThemeMode(value) {
  return value === THEME_MODE_DARK ? THEME_MODE_DARK : THEME_MODE_LIGHT;
}

function readStoredThemeMode() {
  try {
    return normalizeThemeMode(window.localStorage.getItem(THEME_MODE_STORAGE_KEY));
  } catch (error) {
    return THEME_MODE_LIGHT;
  }
}

function getCurrentThemeMode() {
  const mode = document.body?.dataset?.theme;
  return normalizeThemeMode(mode);
}

function getActiveChartThemeStyle() {
  return CHART_THEME_STYLES[getCurrentThemeMode()] || CHART_THEME_STYLES[THEME_MODE_LIGHT];
}

function getThemeCoreCityPalette() {
  return getCurrentThemeMode() === THEME_MODE_DARK
    ? LEGACY_CORE_CITY_COLORS_DARK
    : LEGACY_CORE_CITY_COLORS;
}

function getThemeCityPalette() {
  return getCurrentThemeMode() === THEME_MODE_DARK
    ? OTHER_CITY_DISTINCT_PALETTE_DARK
    : OTHER_CITY_DISTINCT_PALETTE;
}

function applyThemeMode(nextMode, { persist = true, rerender = true } = {}) {
  const mode = normalizeThemeMode(nextMode);
  if (document.body) {
    document.body.dataset.theme = mode;
    document.body.classList.toggle("theme-dark", mode === THEME_MODE_DARK);
  }
  if (themeModeEl && themeModeEl.value !== mode) {
    themeModeEl.value = mode;
  }
  if (persist) {
    try {
      window.localStorage.setItem(THEME_MODE_STORAGE_KEY, mode);
    } catch (error) {
      // ignore storage failure
    }
  }
  if (rerender && raw) {
    render();
  }
}

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
}

function showChartBootstrapError(message) {
  if (chartEl) {
    chartEl.classList.add("chart--error");
    chartEl.textContent = message;
    chartEl.setAttribute("aria-label", message);
  }
  if (footnoteEl) {
    footnoteEl.textContent = "请确认 GitHub Pages 已发布 vendor/echarts.min.js、fonts/STKaiti-subset.woff2 和数据文件。";
  }
  if (renderBtn) {
    renderBtn.disabled = true;
  }
  if (drawdownBtn) {
    drawdownBtn.disabled = true;
  }
  if (chartTableBtn) {
    chartTableBtn.disabled = true;
  }
  setStatus(message, true);
}

function isUsableSourceData(data) {
  return Boolean(
    data &&
      Array.isArray(data.dates) &&
      data.dates.length > 0 &&
      Array.isArray(data.cities) &&
      data.cities.length > 0 &&
      data.values &&
      typeof data.values === "object",
  );
}

function getSourceConfigByKey(sourceKey) {
  return SOURCE_CONFIGS.find((source) => source.key === sourceKey) || null;
}

function loadScriptOnce(url) {
  if (!url) return Promise.reject(new Error("script-url-missing"));
  const existingPromise = externalScriptLoadPromises.get(url);
  if (existingPromise) return existingPromise;

  const loadingPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      externalScriptLoadPromises.delete(url);
      reject(new Error("script-load-failed"));
    };
    document.head.appendChild(script);
  });

  externalScriptLoadPromises.set(url, loadingPromise);
  return loadingPromise;
}

async function ensureSourceDataLoaded(sourceKey, { showStatus = false } = {}) {
  const source = getSourceConfigByKey(sourceKey);
  if (!source) return null;

  source.data = ensureSourceTimelineByDataAvailability(source.data);
  if (isUsableSourceData(source.data)) return source.data;

  const globalData = source.globalKey ? window[source.globalKey] : null;
  const normalizedGlobalData = ensureSourceTimelineByDataAvailability(globalData);
  if (isUsableSourceData(normalizedGlobalData)) {
    source.data = normalizedGlobalData;
    return source.data;
  }

  const pendingPromise = sourceDataLoadPromises.get(source.key);
  if (pendingPromise) return pendingPromise;

  const loadingPromise = (async () => {
    if (showStatus) {
      setStatus(`正在加载${source.label}数据...`, false);
    }
    if (source.scriptUrl) {
      await loadScriptOnce(source.scriptUrl);
    }
    const latestGlobalData = source.globalKey ? window[source.globalKey] : null;
    const normalizedData = ensureSourceTimelineByDataAvailability(latestGlobalData);
    if (!isUsableSourceData(normalizedData)) {
      throw new Error("source-data-invalid");
    }
    source.data = normalizedData;
    return source.data;
  })();

  sourceDataLoadPromises.set(source.key, loadingPromise);
  try {
    return await loadingPromise;
  } finally {
    sourceDataLoadPromises.delete(source.key);
  }
}

function listAvailableSources() {
  return SOURCE_CONFIGS.filter((source) => {
    source.data = ensureSourceTimelineByDataAvailability(source.data);
    return isUsableSourceData(source.data);
  });
}

function findSourceByKey(sourceKey) {
  const available = listAvailableSources();
  const matched = available.find((source) => source.key === sourceKey);
  return matched || available[0] || null;
}

function populateSourceSelector() {
  if (!dataSourceEl) return;
  const availableKeys = new Set(listAvailableSources().map((source) => source.key));
  dataSourceEl.innerHTML = SOURCE_CONFIGS
    .map((source) => {
      const suffix = availableKeys.has(source.key) ? "" : "（首次切换时加载）";
      return `<option value="${source.key}">${source.label}${suffix}</option>`;
    })
    .join("");
  dataSourceEl.disabled = SOURCE_CONFIGS.length <= 1;
}

function scheduleDeferredSourcePrefetch(sourceKey) {
  const source = getSourceConfigByKey(sourceKey);
  if (!source || isUsableSourceData(source.data)) return;

  const startPrefetch = async () => {
    try {
      await ensureSourceDataLoaded(sourceKey);
    } catch (error) {
      return;
    }
    const currentSourceKey = activeSourceMeta?.key || "";
    populateSourceSelector();
    if (dataSourceEl && currentSourceKey) {
      dataSourceEl.value = currentSourceKey;
    }
    refreshCompareSourceControl({ keepSelection: true });
  };

  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => {
      void startPrefetch();
    }, { timeout: 3500 });
    return;
  }

  setTimeout(() => {
    void startPrefetch();
  }, 1200);
}

function buildCityMaps() {
  cityById.clear();
  cityValidRanges.clear();
  raw.cities.forEach((city) => {
    cityById.set(city.id, city);
    cityValidRanges.set(city.id, getSeriesValidRange(city.id, city.availableRange));
  });
}

function applyDataSource(sourceKey) {
  const source = findSourceByKey(sourceKey);
  if (!source) return false;
  const previousSelectedCityNames = raw
    ? readSelectedCityIds()
      .map((cityId) => cityById.get(cityId)?.name)
      .filter(Boolean)
    : null;

  raw = source.data;
  activeSourceMeta = source;
  if (sourceSubtitleEl) {
    sourceSubtitleEl.textContent = source.heroSubtitle;
  }
  if (dataSourceEl && dataSourceEl.value !== source.key) {
    dataSourceEl.value = source.key;
  }
  const isNbsSource = source.key === "nbs70" || /统计局/.test(String(source.label || ""));
  if (cityBlockTitleEl) {
    cityBlockTitleEl.textContent =
      isNbsSource ? "城市（可选多至6个）" : "城市";
  }
  cityListEl.classList.add("city-list");
  cityListEl.classList.toggle(CITY_LIST_THREE_COLS_CLASS, isNbsSource);
  cityListEl.style.display = "grid";
  if (isNbsSource) {
    cityListEl.style.gridTemplateColumns = "repeat(3, minmax(0, 1fr))";
    cityListEl.style.columnGap = "8px";
    cityListEl.style.rowGap = "6px";
  } else {
    cityListEl.style.removeProperty("grid-template-columns");
    cityListEl.style.removeProperty("column-gap");
    cityListEl.style.removeProperty("row-gap");
  }

  uiState.hiddenCityNames.clear();
  uiState.zoomStartMonth = null;
  uiState.zoomEndMonth = null;
  uiState.selectedStartMonth = null;
  uiState.selectedEndMonth = null;
  uiState.showDrawdownAnalysis = false;

  buildCityMaps();
  const currentCityNameSet = new Set(raw.cities.map((city) => city.name));
  const nextSelectedNames = Array.isArray(previousSelectedCityNames)
    ? previousSelectedCityNames.filter((name) => currentCityNameSet.has(name))
    : source.defaultSelectedNames;
  buildCityControls(raw.cities, nextSelectedNames);
  syncCitySearchUi(isNbsSource);
  buildMonthSelects(raw.dates);
  refreshCompareSourceControl({ keepSelection: false });
  return true;
}

function normalizeCitySearchKeyword(keyword) {
  return String(keyword || "").trim().toLowerCase();
}

function getProvinceSearchTokensFromRegCode(regCode) {
  const code = String(regCode || "").trim();
  if (!/^\d{6}$/.test(code)) return [];
  const provinceName = PROVINCE_NAME_BY_CODE_PREFIX[code.slice(0, 2)];
  if (!provinceName) return [];
  return PROVINCE_SEARCH_ALIASES[provinceName] || [provinceName];
}

function buildCitySearchTokens(city) {
  const tokens = new Set();
  const pushToken = (value) => {
    const normalized = normalizeCitySearchKeyword(value);
    if (normalized) tokens.add(normalized);
  };

  pushToken(city?.name);
  return [...tokens];
}

function buildProvinceSearchTokens(city) {
  const tokens = new Set();
  const pushToken = (value) => {
    const normalized = normalizeCitySearchKeyword(value);
    if (normalized) tokens.add(normalized);
  };

  getProvinceSearchTokensFromRegCode(city?.regCode).forEach((token) => {
    pushToken(token);
  });
  return [...tokens];
}

function filterCityListByKeyword(keyword) {
  const normalizedKeyword = normalizeCitySearchKeyword(keyword);
  const cityItems = [...cityListEl.querySelectorAll(".city-item")];

  const readTokenList = (rawValue) =>
    String(rawValue || "")
      .split("|")
      .map((token) => normalizeCitySearchKeyword(token))
      .filter(Boolean);

  cityItems.forEach((label) => {
    const cityTokens = readTokenList(
      label.dataset.citySearchTokens || label.dataset.cityName || label.textContent || "",
    );
    const provinceTokens = readTokenList(label.dataset.provinceSearchTokens);
    const cityMatched = cityTokens.some((token) => token.includes(normalizedKeyword));
    const provinceMatched = provinceTokens.some((token) => token === normalizedKeyword);
    const matched = !normalizedKeyword || cityMatched || provinceMatched;
    label.classList.toggle("city-item-hidden-by-search", !matched);
  });
}

function syncCitySearchUi(isNbsSource) {
  if (!citySearchEl) return;
  citySearchEl.hidden = !isNbsSource;
  citySearchEl.disabled = !isNbsSource;
  if (!isNbsSource) {
    citySearchEl.value = "";
  }
  filterCityListByKeyword(citySearchEl.value);
}

function getAlternateSourcesForCompare() {
  return listAvailableSources().filter((source) => source.key !== activeSourceMeta?.key);
}

function getCompareEligibility(selectedCityIds = readSelectedCityIds()) {
  if (selectedCityIds.length !== 1) {
    return {
      eligible: false,
      cityName: null,
      reason: "仅在单选城市时可开启跨源对比",
    };
  }
  const selectedCity = cityById.get(selectedCityIds[0]);
  if (!selectedCity) {
    return {
      eligible: false,
      cityName: null,
      reason: "当前城市不存在",
    };
  }
  if (!COMPARE_CITY_WHITELIST.has(selectedCity.name)) {
    return {
      eligible: false,
      cityName: selectedCity.name,
      reason: "仅支持北上广深天津单城对比",
    };
  }
  return {
    eligible: true,
    cityName: selectedCity.name,
    reason: "",
  };
}

function refreshCompareSourceControl({ keepSelection = true } = {}) {
  if (!compareSourceEl) return;

  const previousValue = compareSourceEl.value || "none";
  const alternatives = getAlternateSourcesForCompare();
  const eligibility = getCompareEligibility();

  const options = ['<option value="none">不对比</option>']
    .concat(
      alternatives.map(
        (source) => `<option value="${source.key}">${source.label}</option>`,
      ),
    )
    .join("");
  compareSourceEl.innerHTML = options;

  const canEnable = eligibility.eligible && alternatives.length > 0;
  compareSourceEl.disabled = !canEnable;

  let nextValue = "none";
  if (canEnable && keepSelection && alternatives.some((source) => source.key === previousValue)) {
    nextValue = previousValue;
  }
  compareSourceEl.value = nextValue;

  if (compareHintEl) {
    if (!eligibility.eligible) {
      compareHintEl.textContent = eligibility.reason;
    } else if (!canEnable) {
      compareHintEl.textContent = "暂无可用于对比的其他数据源";
    } else if (nextValue === "none") {
      compareHintEl.textContent = `可对 ${eligibility.cityName} 开启跨源对比`;
    } else {
      const matched = alternatives.find((source) => source.key === nextValue);
      compareHintEl.textContent = `已开启 ${eligibility.cityName} 与${matched?.label || "另一数据源"}对比`;
    }
  }
}

function enforceCitySelectionLimit(lastChangedInput = null) {
  const checkedInputs = [...cityListEl.querySelectorAll('input[type="checkbox"]:checked')];
  if (checkedInputs.length <= MAX_SELECTED_CITY_COUNT) {
    syncCitySelectionCapacityUi();
    return true;
  }

  if (lastChangedInput && lastChangedInput.checked) {
    lastChangedInput.checked = false;
  } else {
    checkedInputs.slice(MAX_SELECTED_CITY_COUNT).forEach((input) => {
      input.checked = false;
    });
  }
  syncCitySelectionCapacityUi();
  return false;
}

function syncCitySelectionCapacityUi() {
  const inputList = [...cityListEl.querySelectorAll('input[type="checkbox"]')];
  const checkedCount = inputList.reduce(
    (count, input) => count + ((input instanceof HTMLInputElement && input.checked) ? 1 : 0),
    0,
  );
  const isFull = checkedCount >= MAX_SELECTED_CITY_COUNT;

  inputList.forEach((input) => {
    if (!(input instanceof HTMLInputElement)) return;
    const shouldDisable = isFull && !input.checked;
    input.disabled = shouldDisable;
    const label = input.closest(".city-item");
    if (label) {
      label.classList.toggle("is-selection-limit-disabled", shouldDisable);
    }
  });
}

function clampNumber(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function findMonthIndexByToken(months, monthValue) {
  if (!Array.isArray(months) || months.length === 0) return -1;
  const token = normalizeMonthToken(monthValue);
  if (!token) return -1;
  for (let i = 0; i < months.length; i += 1) {
    if (normalizeMonthToken(months[i]) === token) return i;
  }
  return -1;
}

function applyTimeZoomFill(startIndex, endIndex, maxIndex) {
  if (!timeZoomFillEl) return;
  if (maxIndex <= 0) {
    timeZoomFillEl.style.left = "0%";
    timeZoomFillEl.style.right = "0%";
    return;
  }
  const startPct = clampNumber((startIndex / maxIndex) * 100, 0, 100);
  const endPct = clampNumber((endIndex / maxIndex) * 100, 0, 100);
  timeZoomFillEl.style.left = `${startPct}%`;
  timeZoomFillEl.style.right = `${Math.max(0, 100 - endPct)}%`;
}

function setTimeZoomDisabled(disabled) {
  if (!timeZoomWidgetEl || !timeZoomStartEl || !timeZoomEndEl || !timeZoomRangeTextEl) return;
  timeZoomWidgetEl.classList.toggle("is-disabled", disabled);
  timeZoomStartEl.disabled = disabled;
  timeZoomEndEl.disabled = disabled;
  if (disabled) {
    timeZoomRangeTextEl.textContent = "-";
    applyTimeZoomFill(0, 0, 0);
  }
}

function syncTimeZoomWidget(months, startMonth, endMonth) {
  if (!timeZoomWidgetEl || !timeZoomStartEl || !timeZoomEndEl || !timeZoomRangeTextEl) return;
  timeZoomMonths = Array.isArray(months) ? [...months] : [];
  if (timeZoomMonths.length === 0) {
    setTimeZoomDisabled(true);
    return;
  }

  const maxIndex = Math.max(0, timeZoomMonths.length - 1);
  timeZoomStartEl.min = "0";
  timeZoomStartEl.max = String(maxIndex);
  timeZoomEndEl.min = "0";
  timeZoomEndEl.max = String(maxIndex);
  timeZoomStartEl.step = "1";
  timeZoomEndEl.step = "1";

  let startIndex = findMonthIndexByToken(timeZoomMonths, startMonth);
  let endIndex = findMonthIndexByToken(timeZoomMonths, endMonth);
  if (startIndex < 0) startIndex = 0;
  if (endIndex < 0) endIndex = maxIndex;
  if (startIndex > endIndex) {
    startIndex = 0;
    endIndex = maxIndex;
  }

  isSyncingTimeZoomInputs = true;
  timeZoomStartEl.value = String(startIndex);
  timeZoomEndEl.value = String(endIndex);
  isSyncingTimeZoomInputs = false;

  const displayStart = timeZoomMonths[startIndex] || startMonth || "";
  const displayEnd = timeZoomMonths[endIndex] || endMonth || "";
  timeZoomRangeTextEl.textContent = `${formatMonthZh(displayStart)} - ${formatMonthZh(displayEnd)}`;
  applyTimeZoomFill(startIndex, endIndex, maxIndex);
  setTimeZoomDisabled(timeZoomMonths.length <= 1);
}

function syncTimeZoomWidgetFromMonthSelects() {
  if (!raw || !Array.isArray(raw.dates) || raw.dates.length === 0) return;
  const selectedStart = startMonthEl.value;
  const selectedEnd = endMonthEl.value;
  const startIndex = raw.dates.indexOf(selectedStart);
  const endIndex = raw.dates.indexOf(selectedEnd);
  if (startIndex < 0 || endIndex < 0 || startIndex > endIndex) {
    setTimeZoomDisabled(true);
    return;
  }
  const months = raw.dates.slice(startIndex, endIndex + 1);
  const viewport = window.TimeRangeViewportUtils?.resolveViewport({
    months,
    selectedStartMonth: selectedStart,
    selectedEndMonth: selectedEnd,
    previousSelectedStartMonth: uiState.selectedStartMonth,
    previousSelectedEndMonth: uiState.selectedEndMonth,
    zoomStartMonth: uiState.zoomStartMonth,
    zoomEndMonth: uiState.zoomEndMonth,
  });
  if (!viewport) {
    setTimeZoomDisabled(true);
    return;
  }

  const nextStart = viewport.startMonth;
  const nextEnd = viewport.endMonth;
  uiState.zoomStartMonth = normalizeMonthToken(nextStart) || nextStart;
  uiState.zoomEndMonth = normalizeMonthToken(nextEnd) || nextEnd;
  uiState.selectedStartMonth = selectedStart;
  uiState.selectedEndMonth = selectedEnd;
  syncTimeZoomWidget(months, nextStart, nextEnd);
}

function scheduleRenderFromTimeZoom() {
  if (timeZoomRenderFrame) {
    return;
  }
  timeZoomRenderFrame = requestAnimationFrame(() => {
    timeZoomRenderFrame = null;
    if (isSyncingRangeFromSlider) {
      return;
    }
    isSyncingRangeFromSlider = true;
    try {
      render();
    } finally {
      isSyncingRangeFromSlider = false;
    }
  });
}

function applyTimeZoomFromInputs(activeHandle) {
  if (
    isSyncingTimeZoomInputs ||
    !timeZoomStartEl ||
    !timeZoomEndEl ||
    !Array.isArray(timeZoomMonths) ||
    timeZoomMonths.length === 0
  ) {
    return;
  }

  const maxIndex = Math.max(0, timeZoomMonths.length - 1);
  let startIndex = Math.round(clampNumber(Number(timeZoomStartEl.value), 0, maxIndex));
  let endIndex = Math.round(clampNumber(Number(timeZoomEndEl.value), 0, maxIndex));

  if (startIndex > endIndex) {
    if (activeHandle === "start") {
      endIndex = startIndex;
    } else {
      startIndex = endIndex;
    }
  }

  isSyncingTimeZoomInputs = true;
  timeZoomStartEl.value = String(startIndex);
  timeZoomEndEl.value = String(endIndex);
  isSyncingTimeZoomInputs = false;

  const nextStartMonth = timeZoomMonths[startIndex];
  const nextEndMonth = timeZoomMonths[endIndex];
  if (!nextStartMonth || !nextEndMonth) return;

  timeZoomRangeTextEl.textContent = `${formatMonthZh(nextStartMonth)} - ${formatMonthZh(nextEndMonth)}`;
  applyTimeZoomFill(startIndex, endIndex, maxIndex);

  const normalizedStart = normalizeMonthToken(nextStartMonth) || nextStartMonth;
  const normalizedEnd = normalizeMonthToken(nextEndMonth) || nextEndMonth;
  if (uiState.zoomStartMonth === normalizedStart && uiState.zoomEndMonth === normalizedEnd) {
    return;
  }
  uiState.zoomStartMonth = normalizedStart;
  uiState.zoomEndMonth = normalizedEnd;
  scheduleRenderFromTimeZoom();
}

function isTouchPortraitViewport() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(hover: none) and (pointer: coarse) and (orientation: portrait)").matches;
}

function getResponsiveChartWidth(chartWidth) {
  if (isTouchPortraitViewport()) {
    return Math.min(chartWidth, 760);
  }
  return chartWidth;
}

function resolveChartGridLayout(chartWidth) {
  const responsiveWidth = getResponsiveChartWidth(chartWidth);
  if (responsiveWidth <= 520) {
    return {
      left: 52,
      right: 34,
      top: 36,
      bottom: 92,
    };
  }
  if (responsiveWidth <= 760) {
    return {
      left: 60,
      right: 42,
      top: 40,
      bottom: 100,
    };
  }
  if (responsiveWidth <= 1120) {
    return {
      left: 66,
      right: 62,
      top: 42,
      bottom: 106,
    };
  }
  return CHART_GRID_LAYOUT;
}

function resolveResponsiveChartLayout(chartWidth) {
  const responsiveWidth = getResponsiveChartWidth(chartWidth);
  if (responsiveWidth <= 520) {
    return {
      aspectRatio: 0.88,
      minHeight: 330,
      maxHeight: 560,
      overlayScaleMin: 0.44,
      overlayScaleMax: 0.8,
      overlayLeftRatio: 0.185,
      overlayTopRatio: 0.045,
    };
  }
  if (responsiveWidth <= 760) {
    return {
      aspectRatio: 0.84,
      minHeight: 360,
      maxHeight: 660,
      overlayScaleMin: 0.46,
      overlayScaleMax: 0.9,
      overlayLeftRatio: 0.16,
      overlayTopRatio: 0.046,
    };
  }
  if (responsiveWidth <= 1120) {
    return {
      aspectRatio: 0.74,
      minHeight: 420,
      maxHeight: 920,
      overlayScaleMin: 0.62,
      overlayScaleMax: 1.08,
      overlayLeftRatio: 0.14,
      overlayTopRatio: 0.05,
    };
  }
  return {
    aspectRatio: CHART_LAYOUT_ASPECT_RATIO,
    minHeight: CHART_LAYOUT_MIN_HEIGHT,
    maxHeight: CHART_LAYOUT_MAX_HEIGHT,
    overlayScaleMin: OVERLAY_SCALE_MIN,
    overlayScaleMax: OVERLAY_SCALE_MAX,
    overlayLeftRatio: OVERLAY_LEFT_RATIO,
    overlayTopRatio: OVERLAY_TOP_RATIO,
  };
}

function resolveXAxisLabelLayout(months, chartWidth, visibleStartIndex, visibleEndIndex, gridLayout) {
  const responsiveWidth = getResponsiveChartWidth(chartWidth);
  const safeStart = clampNumber(
    Number.isInteger(visibleStartIndex) ? visibleStartIndex : 0,
    0,
    Math.max(0, months.length - 1),
  );
  const safeEnd = clampNumber(
    Number.isInteger(visibleEndIndex) ? visibleEndIndex : safeStart,
    safeStart,
    Math.max(0, months.length - 1),
  );
  const span = Math.max(0, safeEnd - safeStart);

  let maxLabels = 14;
  let fontSize = 11.8;
  let margin = 14;

  if (responsiveWidth <= 520) {
    maxLabels = 5;
    fontSize = 10.1;
    margin = 12;
  } else if (responsiveWidth <= 760) {
    maxLabels = 7;
    fontSize = 10.8;
    margin = 13;
  } else if (responsiveWidth <= 1120) {
    maxLabels = 10;
  }

  const plotWidth = Math.max(220, chartWidth - gridLayout.left - gridLayout.right);
  const minGapPx =
    responsiveWidth <= 520
      ? 72
      : responsiveWidth <= 760
        ? 86
        : 104;
  const maxByGap = Math.max(2, Math.floor(plotWidth / minGapPx) + 1);
  const targetLabelCount = Math.max(2, Math.min(maxLabels, maxByGap, span + 1));

  const sampledIndexes = new Set();
  if (span === 0) {
    sampledIndexes.add(safeStart);
  } else {
    for (let i = 0; i < targetLabelCount; i += 1) {
      const ratio = targetLabelCount === 1 ? 0 : i / (targetLabelCount - 1);
      const index = Math.round(safeStart + span * ratio);
      sampledIndexes.add(clampNumber(index, safeStart, safeEnd));
    }
    sampledIndexes.add(safeStart);
    sampledIndexes.add(safeEnd);
  }

  let normalizedIndexes = Array.from(sampledIndexes)
    .filter((index) => Number.isInteger(index))
    .sort((a, b) => a - b);

  if (normalizedIndexes.length > 1 && span > 0) {
    const pxPerMonth = plotWidth / span;
    const minGapMonths = Math.max(1, Math.ceil(minGapPx / Math.max(pxPerMonth, 0.0001)));
    const filtered = [];
    for (const index of normalizedIndexes) {
      if (filtered.length === 0) {
        filtered.push(index);
        continue;
      }
      const prev = filtered[filtered.length - 1];
      if (index - prev >= minGapMonths) {
        filtered.push(index);
      }
    }
    if (filtered.length === 1 && safeEnd !== safeStart) {
      filtered.push(safeEnd);
    } else if (filtered.length > 1 && filtered[filtered.length - 1] !== safeEnd) {
      const last = filtered[filtered.length - 1];
      if (safeEnd - last < minGapMonths && filtered.length >= 2) {
        filtered[filtered.length - 1] = safeEnd;
      } else {
        filtered.push(safeEnd);
      }
    }
    normalizedIndexes = Array.from(new Set(filtered)).sort((a, b) => a - b);
  }

  const finalVisibleIndexes = new Set(normalizedIndexes);

  const visibleValues = new Set();
  finalVisibleIndexes.forEach((index) => {
    const value = months[index];
    if (typeof value === "string" && value) {
      visibleValues.add(value);
    }
  });

  return {
    margin,
    rotate: 0,
    fontSize,
    formatLabel(value) {
      const text = normalizeMonthToken(value);
      if (!text) return "";
      return text;
    },
    isLabelVisible(value, index) {
      const normalizedValue = normalizeMonthToken(value);
      if (normalizedValue && visibleValues.has(normalizedValue)) {
        return true;
      }
      if (!normalizedValue && Number.isInteger(index) && finalVisibleIndexes.has(index)) {
        return true;
      }
      return false;
    },
  };
}

function syncChartViewport({ resizeChart = true } = {}) {
  const chartWidth = chartEl.clientWidth;
  if (!chartWidth) return;
  const responsiveWidth = getResponsiveChartWidth(chartWidth);
  const gridLayout = resolveChartGridLayout(chartWidth);
  const layout = resolveResponsiveChartLayout(chartWidth);

  const chartHeight = Math.round(
    clampNumber(
      chartWidth * layout.aspectRatio,
      layout.minHeight,
      layout.maxHeight,
    ),
  );
  chartEl.style.height = `${chartHeight}px`;

  const overlayScale = clampNumber(
    (chartWidth / CHART_LAYOUT_BASE_WIDTH) * (uiState.showDrawdownAnalysis ? 0.89 : 1),
    layout.overlayScaleMin,
    layout.overlayScaleMax,
  );
  const preferredLeft = Math.round(chartWidth * layout.overlayLeftRatio);
  const preferredTop = Math.round(chartHeight * layout.overlayTopRatio);
  chartStatsOverlayEl.style.transform = `scale(${overlayScale})`;

  const rawOverlayWidth = Number(chartStatsOverlayEl.offsetWidth) || 0;
  const rawOverlayHeight = Number(chartStatsOverlayEl.offsetHeight) || 0;
  const scaledOverlayWidth = rawOverlayWidth * overlayScale;
  const scaledOverlayHeight = rawOverlayHeight * overlayScale;

  const maxLeft = Math.max(8, chartWidth - scaledOverlayWidth - 8);
  const overlaySafeGap = responsiveWidth <= 520 ? 36 : responsiveWidth <= 760 ? 30 : 18;
  const requestedMinLeft = gridLayout.left + overlaySafeGap;
  const minLeft = Math.min(requestedMinLeft, maxLeft);
  const finalLeft =
    scaledOverlayWidth > 0
      ? Math.round(clampNumber(preferredLeft, minLeft, maxLeft))
      : preferredLeft;

  const minTop = 8;
  const maxTop = Math.max(minTop, chartHeight - scaledOverlayHeight - 8);
  const finalTop =
    scaledOverlayHeight > 0
      ? Math.round(clampNumber(preferredTop, minTop, maxTop))
      : preferredTop;

  chartStatsOverlayEl.style.left = `${finalLeft}px`;
  chartStatsOverlayEl.style.top = `${finalTop}px`;

  if (resizeChart) {
    chart.resize();
  }
}

function bindChartWheelToPageScroll() {
  chartEl.addEventListener(
    "wheel",
    (event) => {
      const delta = Number(event.deltaY);
      if (!Number.isFinite(delta) || delta === 0) return;
      window.scrollBy({ top: delta, left: 0, behavior: "auto" });
      event.preventDefault();
      event.stopPropagation();
    },
    { passive: false, capture: true },
  );
}

function readSelectedCityIds() {
  return [...cityListEl.querySelectorAll('input[type="checkbox"]:checked')].map((el) => el.value);
}

function parseRangeText(text) {
  const match = String(text || "").match(/(\d{4}-\d{2}).*?(\d{4}-\d{2})/);
  if (!match) return null;
  return { start: match[1], end: match[2] };
}

function getSeriesValidRange(cityId, fallbackText = "") {
  const series = raw.values?.[cityId];
  if (Array.isArray(series) && series.length > 0) {
    let startIndex = -1;
    let endIndex = -1;
    for (let i = 0; i < series.length; i += 1) {
      if (isFiniteNumber(series[i])) {
        startIndex = i;
        break;
      }
    }
    for (let i = series.length - 1; i >= 0; i -= 1) {
      if (isFiniteNumber(series[i])) {
        endIndex = i;
        break;
      }
    }
    if (startIndex >= 0 && endIndex >= 0 && startIndex <= endIndex) {
      return {
        startIndex,
        endIndex,
        startMonth: raw.dates[startIndex],
        endMonth: raw.dates[endIndex],
      };
    }
  }

  const fallback = parseRangeText(fallbackText);
  if (!fallback) return null;
  const startIndex = raw.dates.indexOf(fallback.start);
  const endIndex = raw.dates.indexOf(fallback.end);
  if (startIndex < 0 || endIndex < 0 || startIndex > endIndex) return null;
  return {
    startIndex,
    endIndex,
    startMonth: fallback.start,
    endMonth: fallback.end,
  };
}

function getSelectedEffectiveRange(selectedCityIds) {
  let startIndex = -1;
  let endIndex = Number.POSITIVE_INFINITY;

  for (const cityId of selectedCityIds) {
    const range = cityValidRanges.get(cityId);
    if (!range) continue;
    startIndex = Math.max(startIndex, range.startIndex);
    endIndex = Math.min(endIndex, range.endIndex);
  }

  if (startIndex < 0 || !Number.isFinite(endIndex) || startIndex > endIndex) return null;
  return {
    startIndex,
    endIndex,
    startMonth: raw.dates[startIndex],
    endMonth: raw.dates[endIndex],
  };
}

function buildCityControls(cities, defaultSelectedNames = null) {
  cityListEl.innerHTML = "";
  const preferredNameSet =
    Array.isArray(defaultSelectedNames)
      ? new Set(defaultSelectedNames)
      : null;
  const orderedCities = [...cities].sort((a, b) => {
    const aRank = OVERLAY_CITY_ORDER_INDEX.has(a.name)
      ? OVERLAY_CITY_ORDER_INDEX.get(a.name)
      : Number.MAX_SAFE_INTEGER;
    const bRank = OVERLAY_CITY_ORDER_INDEX.has(b.name)
      ? OVERLAY_CITY_ORDER_INDEX.get(b.name)
      : Number.MAX_SAFE_INTEGER;
    if (aRank !== bRank) return aRank - bRank;
    return a.name.localeCompare(b.name, "zh-CN");
  });

  for (const city of orderedCities) {
    const label = document.createElement("label");
    label.className = "city-item";
    label.dataset.cityName = city.name;
    label.dataset.citySearchTokens = buildCitySearchTokens(city).join("|");
    label.dataset.provinceSearchTokens = buildProvinceSearchTokens(city).join("|");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = city.id;
    input.checked = preferredNameSet ? preferredNameSet.has(city.name) : true;
    const text = document.createElement("span");
    text.textContent = city.name;
    label.append(input, text);
    cityListEl.appendChild(label);
  }
  syncCitySelectionCapacityUi();
}

function buildMonthSelects(dates) {
  const options = dates
    .map((month) => `<option value="${month}">${month}</option>`)
    .join("");

  startMonthEl.innerHTML = options;
  endMonthEl.innerHTML = options;

  const preferredBaseMonth = normalizeMonthToken(raw?.baseMonth) || "2008-01";
  const defaultStart = dates.includes(preferredBaseMonth)
    ? preferredBaseMonth
    : (dates.includes("2008-01") ? "2008-01" : dates[0]);
  const defaultEnd = dates[dates.length - 1];
  startMonthEl.value = defaultStart;
  endMonthEl.value = defaultEnd;
  uiState.selectedStartMonth = null;
  uiState.selectedEndMonth = null;
  syncTimeZoomWidgetFromMonthSelects();
}

function colorFromCityName(cityName = "", index = 0, themeMode = getCurrentThemeMode()) {
  const text = String(cityName);
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 131 + text.charCodeAt(i)) >>> 0;
  }
  const seed = (hash + index * 67) % 360;
  const hue = (seed * 19) % 360;
  if (themeMode === THEME_MODE_DARK) {
    return `hsl(${hue}, 76%, 63%)`;
  }
  return `hsl(${hue}, 72%, 40%)`;
}

function getColor(cityName, index) {
  const themeMode = getCurrentThemeMode();
  const corePalette = getThemeCoreCityPalette();
  if (corePalette[cityName]) return corePalette[cityName];

  const palette = getThemeCityPalette();
  const themeColorMap = dynamicCityColorMaps[themeMode];
  if (themeColorMap.has(cityName)) return themeColorMap.get(cityName);

  let cursor = dynamicColorCursors[themeMode];
  let nextColor = "";
  if (cursor < palette.length) {
    nextColor = palette[cursor];
    cursor += 1;
  } else {
    nextColor = colorFromCityName(cityName, index + cursor, themeMode);
  }
  dynamicColorCursors[themeMode] = cursor;
  themeColorMap.set(cityName, nextColor);
  return nextColor;
}

function hslToRgb(hue, saturationPct, lightnessPct) {
  const h = ((Number(hue) % 360) + 360) % 360;
  const s = Math.max(0, Math.min(100, Number(saturationPct))) / 100;
  const l = Math.max(0, Math.min(100, Number(lightnessPct))) / 100;

  if (s === 0) {
    const gray = Math.round(l * 255);
    return { r: gray, g: gray, b: gray };
  }

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let rPrime = 0;
  let gPrime = 0;
  let bPrime = 0;

  if (h < 60) {
    rPrime = c;
    gPrime = x;
  } else if (h < 120) {
    rPrime = x;
    gPrime = c;
  } else if (h < 180) {
    gPrime = c;
    bPrime = x;
  } else if (h < 240) {
    gPrime = x;
    bPrime = c;
  } else if (h < 300) {
    rPrime = x;
    bPrime = c;
  } else {
    rPrime = c;
    bPrime = x;
  }

  return {
    r: Math.round((rPrime + m) * 255),
    g: Math.round((gPrime + m) * 255),
    b: Math.round((bPrime + m) * 255),
  };
}

function parseChartColorToRgb(color) {
  const text = String(color || "").trim();
  if (!text) return null;

  const hex = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const value = hex[1];
    if (value.length === 3) {
      return {
        r: parseInt(value[0] + value[0], 16),
        g: parseInt(value[1] + value[1], 16),
        b: parseInt(value[2] + value[2], 16),
      };
    }
    return {
      r: parseInt(value.slice(0, 2), 16),
      g: parseInt(value.slice(2, 4), 16),
      b: parseInt(value.slice(4, 6), 16),
    };
  }

  const rgb = text.match(/^rgba?\((.+)\)$/i);
  if (rgb) {
    const parts = rgb[1].split(",").map((item) => Number(item.trim()));
    if (parts.length >= 3 && parts.slice(0, 3).every((item) => Number.isFinite(item))) {
      return {
        r: Math.max(0, Math.min(255, Math.round(parts[0]))),
        g: Math.max(0, Math.min(255, Math.round(parts[1]))),
        b: Math.max(0, Math.min(255, Math.round(parts[2]))),
      };
    }
  }

  const hsl = text.match(/^hsla?\((.+)\)$/i);
  if (hsl) {
    const parts = hsl[1].split(",").map((item) => item.trim());
    if (parts.length >= 3) {
      const hueText = parts[0].replace(/deg$/i, "");
      const saturationText = parts[1].replace("%", "");
      const lightnessText = parts[2].replace("%", "");
      const hue = Number(hueText);
      const saturation = Number(saturationText);
      const lightness = Number(lightnessText);
      if (
        Number.isFinite(hue) &&
        Number.isFinite(saturation) &&
        Number.isFinite(lightness)
      ) {
        return hslToRgb(hue, saturation, lightness);
      }
    }
  }

  return null;
}

function calcColorDistance(colorA, colorB) {
  if (!colorA || !colorB) return 0;
  const rMean = (colorA.r + colorB.r) / 2;
  const r = colorA.r - colorB.r;
  const g = colorA.g - colorB.g;
  const b = colorA.b - colorB.b;
  return Math.sqrt(
    (((512 + rMean) * r * r) / 256) +
      (4 * g * g) +
      (((767 - rMean) * b * b) / 256),
  );
}

function getMinAssignedColorDistance(rgbColor, assignedColors) {
  if (!rgbColor || assignedColors.length === 0) return Number.POSITIVE_INFINITY;
  let minDistance = Number.POSITIVE_INFINITY;
  assignedColors.forEach((assigned) => {
    const distance = calcColorDistance(rgbColor, assigned.rgb);
    if (distance < minDistance) minDistance = distance;
  });
  return minDistance;
}

function buildDistinctCityColorPool(seedColors, themeMode, requiredCount = 0) {
  const candidates = [];
  const unique = new Set();
  const pushUnique = (color) => {
    const text = String(color || "").trim();
    if (!text) return;
    const key = text.toLowerCase();
    if (unique.has(key)) return;
    unique.add(key);
    candidates.push(text);
  };

  seedColors.forEach(pushUnique);
  Object.values(getThemeCoreCityPalette()).forEach(pushUnique);
  getThemeCityPalette().forEach(pushUnique);

  const extraCount = Math.max(48, requiredCount * 10);
  for (let index = 0; index < extraCount; index += 1) {
    const hue = (index * 137.508 + (themeMode === THEME_MODE_DARK ? 17 : 5)) % 360;
    const saturation = themeMode === THEME_MODE_DARK ? 78 : 72;
    const lightness = themeMode === THEME_MODE_DARK ? 63 : 40;
    pushUnique(`hsl(${hue.toFixed(2)}, ${saturation}%, ${lightness}%)`);
  }
  return candidates;
}

function pickDistinctColor(preferredColor, assignedColors, candidatePool, minDistance) {
  const preferredText = String(preferredColor || "").trim();
  const preferredRgb = parseChartColorToRgb(preferredText);

  if (assignedColors.length === 0) {
    return preferredText || candidatePool[0] || "";
  }

  if (
    preferredRgb &&
    getMinAssignedColorDistance(preferredRgb, assignedColors) >= minDistance
  ) {
    return preferredText;
  }

  let bestThresholdCandidate = null;
  let bestFallbackCandidate = null;

  candidatePool.forEach((candidate, index) => {
    const candidateText = String(candidate || "").trim();
    const candidateRgb = parseChartColorToRgb(candidateText);
    if (!candidateRgb) return;

    const nearestDistance = getMinAssignedColorDistance(candidateRgb, assignedColors);
    const shiftDistance = preferredRgb ? calcColorDistance(candidateRgb, preferredRgb) : index;
    const score = { candidateText, nearestDistance, shiftDistance, index };

    if (nearestDistance >= minDistance) {
      if (
        !bestThresholdCandidate ||
        shiftDistance < bestThresholdCandidate.shiftDistance - 0.001 ||
        (
          Math.abs(shiftDistance - bestThresholdCandidate.shiftDistance) <= 0.001 &&
          nearestDistance > bestThresholdCandidate.nearestDistance + 0.001
        )
      ) {
        bestThresholdCandidate = score;
      }
      return;
    }

    if (
      !bestFallbackCandidate ||
      nearestDistance > bestFallbackCandidate.nearestDistance + 0.001 ||
      (
        Math.abs(nearestDistance - bestFallbackCandidate.nearestDistance) <= 0.001 &&
        shiftDistance < bestFallbackCandidate.shiftDistance - 0.001
      )
    ) {
      bestFallbackCandidate = score;
    }
  });

  if (bestThresholdCandidate) return bestThresholdCandidate.candidateText;
  if (bestFallbackCandidate) return bestFallbackCandidate.candidateText;
  return preferredText || candidatePool[0] || "";
}

function ensureDistinctCityLineColors(rendered, minDistance = MIN_DISTINCT_SERIES_COLOR_DISTANCE) {
  if (!Array.isArray(rendered) || rendered.length < 2) return;
  const themeMode = getCurrentThemeMode();
  const corePalette = getThemeCoreCityPalette();
  const isLockedCoreCity = (item) => {
    const cityName = String(item?.cityName || "").trim();
    return cityName && Object.prototype.hasOwnProperty.call(corePalette, cityName);
  };
  const seedColors = rendered.map((item) => item.color).filter(Boolean);
  const candidatePool = buildDistinctCityColorPool(seedColors, themeMode, rendered.length);
  const assignedColors = [];

  rendered.forEach((item) => {
    if (!isLockedCoreCity(item)) return;
    const cityName = String(item.cityName || "").trim();
    item.color = corePalette[cityName];
    const parsedLocked = parseChartColorToRgb(item.color);
    if (parsedLocked) {
      assignedColors.push({ rgb: parsedLocked });
    }
  });

  rendered.forEach((item, index) => {
    if (isLockedCoreCity(item)) return;
    const fallbackColor = candidatePool[index % Math.max(candidatePool.length, 1)] || "";
    const preferredColor = String(item?.color || fallbackColor).trim();
    const nextColor = pickDistinctColor(
      preferredColor,
      assignedColors,
      candidatePool,
      minDistance,
    );
    if (nextColor) {
      item.color = nextColor;
    }
    const parsed = parseChartColorToRgb(item.color);
    if (parsed) {
      assignedColors.push({ rgb: parsed });
    }
  });
}

function alignSeriesByMonths(dataset, series, months) {
  const monthToValue = new Map();
  dataset.dates.forEach((month, index) => {
    monthToValue.set(month, series[index]);
  });
  return months.map((month) => {
    const value = monthToValue.get(month);
    return isFiniteNumber(value) ? value : null;
  });
}

function resolveCompareContext(selectedCityIds) {
  if (!compareSourceEl) return null;

  const compareSourceKey = compareSourceEl.value;
  if (!compareSourceKey || compareSourceKey === "none") return null;

  const eligibility = getCompareEligibility(selectedCityIds);
  if (!eligibility.eligible) return null;

  const compareSource = findSourceByKey(compareSourceKey);
  if (!compareSource || compareSource.key === activeSourceMeta?.key) return null;

  const compareCity = compareSource.data?.cities?.find((city) => city.name === eligibility.cityName);
  if (!compareCity) return null;

  return {
    cityName: eligibility.cityName,
    source: compareSource,
    city: compareCity,
  };
}

function getOverlayColumnRatios(isCrossSource) {
  return isCrossSource
    ? [0.31, 0.175, 0.17, 0.17, 0.175]
    : [0.25, 0.19, 0.19, 0.19, 0.18];
}

function updateDrawdownButton(eligibleCount) {
  const enabled = eligibleCount > 0;

  drawdownBtn.disabled = !enabled;
  drawdownBtn.setAttribute("aria-pressed", String(enabled && uiState.showDrawdownAnalysis));
  drawdownBtn.classList.toggle("enabled", enabled);

  if (!enabled) {
    drawdownBtn.textContent = "累计跌幅（不可用）";
    return;
  }

  drawdownBtn.textContent = uiState.showDrawdownAnalysis
    ? "累计跌幅（开启）"
    : "累计跌幅（关闭）";
}

function updateChartTableButton(eligibleCount) {
  const enabled = eligibleCount > 0;

  chartTableBtn.disabled = !enabled;
  chartTableBtn.setAttribute("aria-pressed", String(enabled && uiState.showChartTable));
  chartTableBtn.classList.toggle("enabled", enabled);

  if (!enabled) {
    chartTableBtn.textContent = "表格汇总（不可用）";
    return;
  }

  chartTableBtn.textContent = uiState.showChartTable
    ? "表格汇总（开启）"
    : "表格汇总（关闭）";
}

function getOverlaySourceProfile(sourceKey) {
  if (typeof sourceKey === "string" && sourceKey.includes("nbs")) {
    return OVERLAY_SOURCE_PROFILES.nbs70;
  }
  return OVERLAY_SOURCE_PROFILES.centaline6;
}

function resolveOverlayPresentation(rows) {
  const sourceKeys = [
    ...new Set((rows || []).map((row) => String(row.sourceKey || "centaline6"))),
  ];
  const isCrossSource = sourceKeys.length > 1;
  const singleSourceKey = sourceKeys[0] || "centaline6";
  const headerLabel = isCrossSource
    ? "房价数据源"
    : singleSourceKey.includes("nbs")
      ? "统计局指数"
      : "中原领先指数";
  const sourceNoteText = isCrossSource
    ? [...new Set(sourceKeys.map((sourceKey) => getOverlaySourceProfile(sourceKey).sourceNote))].join("、")
    : getOverlaySourceProfile(singleSourceKey).sourceNote;
  return {
    isCrossSource,
    headerLabel,
    sourceNoteText,
  };
}

function formatOverlayCityCellHtml(row, isCrossSource) {
  const cityName = escapeHtml(row.cityName || row.name || "-");
  if (!isCrossSource || !row.sourceLabel) {
    return `<span class="chart-stats-city-main">${cityName}</span>`;
  }
  const sourceLabel = escapeHtml(row.sourceLabel);
  return `<span class="chart-stats-city-main">${cityName}<span class="chart-stats-source-tag">（${sourceLabel}）</span></span>`;
}

function renderChartStatsOverlay(rows, startMonth, endMonth) {
  chartStatsOverlayEl.classList.remove("is-docked");
  const narrowAnalysis = chart.getWidth() < 620 && rows.length > 1 &&
    uiState.showDrawdownAnalysis && rows.some(row => row.drawdown);
  if ((!uiState.showChartTable && !narrowAnalysis) || rows.length === 0) {
    chartStatsOverlayEl.classList.remove("show");
    chartStatsOverlayEl.classList.remove("is-cross-source");
    chartStatsOverlayEl.innerHTML = "";
    syncChartViewport({ resizeChart: false });
    return;
  }

  const { isCrossSource, headerLabel, sourceNoteText } = resolveOverlayPresentation(rows);
  const rangeLabel = formatOverlayRangeLabel(startMonth, endMonth);
  const rangeHtml = buildOverlayRangeHtml(startMonth, endMonth);
  const baseLabel = formatOverlayBaseLabel(startMonth);
  const baseValueHtml = buildOverlayBaseValueHtml(startMonth);

  const orderedRows = [...rows].sort((a, b) => {
    const aCityName = String(a.cityName || a.name || "");
    const bCityName = String(b.cityName || b.name || "");
    const aRank = OVERLAY_CITY_ORDER_INDEX.has(aCityName)
      ? OVERLAY_CITY_ORDER_INDEX.get(aCityName)
      : Number.MAX_SAFE_INTEGER;
    const bRank = OVERLAY_CITY_ORDER_INDEX.has(bCityName)
      ? OVERLAY_CITY_ORDER_INDEX.get(bCityName)
      : Number.MAX_SAFE_INTEGER;
    if (aRank !== bRank) return aRank - bRank;
    return aCityName.localeCompare(bCityName, "zh-CN");
  });

  const compact = narrowAnalysis && !uiState.showChartTable;
  const colRatios = compact ? [0.24, 0.26, 0.24, 0.26] : getOverlayColumnRatios(isCrossSource);
  const colGroupHtml = `<colgroup>${colRatios
    .map((ratio) => `<col style="width:${(ratio * 100).toFixed(2)}%">`)
    .join("")}</colgroup>`;

  const bodyRows = orderedRows
    .map((row) => {
      const recoverText = row.recoverMonth ? formatMonthDot(row.recoverMonth) : "—";
      const drawdownText = isFiniteNumber(row.drawdownFromPeakPct)
        ? `${Math.abs(row.drawdownFromPeakPct).toFixed(1)}%` : "—";
      const peakDate = formatMonthDot(row.peakDate);
      const peak = compact ? peakDate : formatNumber(row.peakValue, 1) +
        (narrowAnalysis ? `<br><span class="peak-date">${peakDate}</span>` : "");
      const title = chart.getWidth() < 620 && isCrossSource
        ? `<span class="chart-stats-city-main">${escapeHtml(row.sourceLabel)}</span>`
        : formatOverlayCityCellHtml(row, isCrossSource);
      return `<tr>
        <td>${title}</td>
        <td>${peak}</td>
        ${compact ? "" : `<td>${formatNumber(row.latestValue, 1)}</td>`}
        <td>${drawdownText}</td>
        <td>${recoverText}</td>
      </tr>`;
    })
    .join("");

  chartStatsOverlayEl.innerHTML = `
    <div class="chart-stats-title-main">二手住宅价格指数：热点城市</div>
    <div class="chart-stats-title-sub chart-stats-title-range" aria-label="${rangeLabel}">${rangeHtml}</div>
    <div class="chart-stats-title-sub chart-stats-title-base" aria-label="${baseLabel}">
      <span class="chart-stats-base-prefix">定基</span><span class="chart-stats-base-value">${baseValueHtml}</span>
    </div>
    <table>
    ${colGroupHtml}
    <thead>
      <tr>
        <th><span class="chart-stats-th-text">${chart.getWidth() < 620 ? (isCrossSource ? "数据源" : "城市") : escapeHtml(headerLabel)}</span></th>
        <th><span class="chart-stats-th-text">${compact ? "峰值月份" : "最高位置"}</span></th>
        ${compact ? "" : '<th><span class="chart-stats-th-text">当前位置</span></th>'}
        <th><span class="chart-stats-th-text">累计跌幅</span></th>
        <th><span class="chart-stats-th-text">跌回</span></th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
  </table>
  <div class="chart-stats-note">*数据来源：${sourceNoteText}</div>
  <div class="chart-stats-note">*图表制作：公众号 - 一座独立屋</div>
  `;
  chartStatsOverlayEl.querySelectorAll("tbody tr").forEach((tr, i) => {
    tr.style.setProperty("--line-ink", orderedRows[i].ink);
    tr.style.setProperty("--line-color", orderedRows[i].color);
  });
  if (compact) {
    chartStatsOverlayEl.querySelectorAll(":scope > div").forEach(el => el.remove());
  }
  chartStatsOverlayEl.classList.add("show");
  chartStatsOverlayEl.classList.toggle("is-cross-source", isCrossSource);
  syncChartViewport({ resizeChart: false });
}

function renderSummaryTable(rows) {
  summaryBodyEl.innerHTML = "";
  for (const row of rows) {
    const tr = document.createElement("tr");
    const cells = [
      row.name,
      formatNumber(row.baseValue, 2),
      `${formatNumber(row.peakValue, 1)} (${row.peakDate || "-"})`,
      `${formatNumber(row.latestValue, 1)} (${row.latestDate || "-"})`,
      formatPercent(row.momPct, 1),
      formatPercent(row.yoyPct, 1),
      formatPercent(row.drawdownFromPeakPct, 1),
      row.recoverMonth || "—",
    ];
    tr.innerHTML = cells.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("");
    summaryBodyEl.appendChild(tr);
  }
}

function downloadByDataURL(dataURL, filename) {
  const anchor = document.createElement("a");
  anchor.href = dataURL;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

function loadImageByURL(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image-load-failed"));
    image.src = url;
  });
}

async function exportCurrentChartImage(pixelRatio = 2, label = "标准清晰") {
  if (!latestRenderContext) {
    setStatus("暂无可导出的图表，请先生成。", true);
    return;
  }
  await waitForChartFonts();
  const snapshot = latestRenderContext;
  if (!snapshot) return;
  try {
    const stage = chartStageEl.getBoundingClientRect();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(stage.width * pixelRatio);
    canvas.height = Math.round(stage.height * pixelRatio);
    const ctx = canvas.getContext("2d");
    const backgroundColor = getActiveChartThemeStyle().chartBackground;
    ctx.scale(pixelRatio, pixelRatio);
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, stage.width, stage.height);
    const chartURL = chart.getDataURL({
      type: "png", pixelRatio, backgroundColor, excludeComponents: ["toolbox", "dataZoom"],
    });
    const image = await loadImageByURL(chartURL);
    if (snapshot !== latestRenderContext) {
      setStatus("图表已变化，请按当前区间重新导出。", true);
      return;
    }
    ctx.drawImage(image, 0, 0, chart.getWidth(), chart.getHeight());
    drawChartSummary(ctx, stage, chartStatsOverlayEl, getActiveChartThemeStyle().overlayLineColor);
    const suffix = pixelRatio >= 4 ? "-ultra-hd" : "";
    const filename = `house-price-base100-${snapshot.startMonth}-to-${snapshot.endMonth}${suffix}.png`;
    downloadByDataURL(canvas.toDataURL("image/png"), filename);
    setStatus(`图片已导出（${label}，含当前分析与表格设置）。`, false);
  } catch {
    setStatus("导出失败，请重试或选择标准清晰度。", true);
  }
}

function getOverlayBounds() {
  if (!chartStatsOverlayEl.classList.contains("show")) return null;
  const origin = chartEl.getBoundingClientRect();
  const box = chartStatsOverlayEl.getBoundingClientRect();
  const table = chartStatsOverlayEl.querySelector("table").getBoundingClientRect();
  return {
    left: Math.min(box.left, table.left) - origin.left,
    right: Math.max(box.right, table.right) - origin.left,
    top: box.top - origin.top, bottom: box.bottom - origin.top,
  };
}

function getTextMeasureContext() {
  if (!textMeasureContext) {
    const measureCanvas = document.createElement("canvas");
    textMeasureContext = measureCanvas.getContext("2d");
  }
  return textMeasureContext;
}

function makeOption(
  rendered,
  months,
  hiddenCityNames,
  zoomStartMonth,
  zoomEndMonth,
) {
  const axisMonths = months.map((month) => normalizeMonthToken(month));
  const zoomStartToken = typeof zoomStartMonth === "string" ? normalizeMonthToken(zoomStartMonth) : undefined;
  const zoomEndToken = typeof zoomEndMonth === "string" ? normalizeMonthToken(zoomEndMonth) : undefined;
  let visibleStartIndex = 0;
  let visibleEndIndex = Math.max(0, months.length - 1);
  if (typeof zoomStartToken === "string") {
    const idx = axisMonths.indexOf(zoomStartToken);
    if (idx >= 0) visibleStartIndex = idx;
  }
  if (typeof zoomEndToken === "string") {
    const idx = axisMonths.indexOf(zoomEndToken);
    if (idx >= 0) visibleEndIndex = idx;
  }
  if (visibleStartIndex > visibleEndIndex) {
    const temp = visibleStartIndex;
    visibleStartIndex = visibleEndIndex;
    visibleEndIndex = temp;
  }
  const safeVisibleStartIndex = clampNumber(visibleStartIndex, 0, Math.max(0, months.length - 1));
  const safeVisibleEndIndex = clampNumber(
    visibleEndIndex,
    safeVisibleStartIndex,
    Math.max(0, months.length - 1),
  );
  const visibleStartToken = axisMonths[visibleStartIndex];
  const visibleEndToken = axisMonths[visibleEndIndex];
  const selectedMap = Object.fromEntries(
    rendered.map((item) => [item.name, !hiddenCityNames.has(item.name)]),
  );
  const chartWidth = chart.getWidth();
  const chartHeight = chart.getHeight();
  const responsiveChartWidth = getResponsiveChartWidth(chartWidth);
  const gridLayout = { ...resolveChartGridLayout(chartWidth) };
  const yAxisBounds = computeVisibleYAxisRange({
    rendered,
    hiddenNames: hiddenCityNames,
    visibleStartIndex: safeVisibleStartIndex,
    visibleEndIndex: safeVisibleEndIndex,
  });
  const yAxisMin = yAxisBounds.min;
  const yAxisMax = yAxisBounds.max;
  const yAxisLabelPrecision = yAxisBounds.labelPrecision;
  const chartTheme = getActiveChartThemeStyle();
  const visibleItems = rendered.filter(item => !hiddenCityNames.has(item.name));
  const analysis = HousingAnalysis.layout({
    series: visibleItems, start: visibleStartIndex, end: visibleEndIndex,
    min: yAxisMin, max: yAxisMax, width: chartWidth, height: chartHeight,
    grid: gridLayout, table: getOverlayBounds(), font: CHART_FONT_FAMILY,
    background: chartTheme.chartBackground, ink: chartTheme.chartTextColor,
    measure(text, size, weight = 700) {
      const context = getTextMeasureContext();
      if (!context) return text.length * size;
      context.font = `${weight} ${size}px ${CHART_FONT_FAMILY}`;
      return context.measureText(text).width;
    },
  });
  chartStatsOverlayEl.classList.toggle("is-docked", analysis.dockTable);
  if (analysis.shift && !analysis.dockTable) {
    chartStatsOverlayEl.style.left = (parseFloat(chartStatsOverlayEl.style.left) + analysis.shift) + "px";
  }
  gridLayout.right = analysis.margin;
  const xAxisLabelLayout = resolveXAxisLabelLayout(
    axisMonths,
    chartWidth,
    visibleStartIndex,
    visibleEndIndex,
    gridLayout,
  );
  const compactMobile = responsiveChartWidth <= 520;
  const mediumMobile = responsiveChartWidth > 520 && responsiveChartWidth <= 760;
  const endLabelFontSize = compactMobile ? 11 : mediumMobile ? 14 : 18;
  const legendBaseFontSize = compactMobile ? 10.8 : mediumMobile ? 12.2 : 15;
  const legendFontSize = Number((legendBaseFontSize * 1.05).toFixed(2));
  const END_LABEL_BOLD_FACTOR = 1.07;
  const LEGEND_BOLD_FACTOR = 1.08;
  const endLabelMainWeight = Math.round(700 * END_LABEL_BOLD_FACTOR);
  const endLabelSubWeight = Math.round(600 * END_LABEL_BOLD_FACTOR);
  const legendFontWeight = Math.round(700 * LEGEND_BOLD_FACTOR);
  const endLabelStrokeWidth = compactMobile ? 2.5 : 3.5;
  const legendStrokeWidth = Number(Math.max(0.06, legendFontSize * 0.008).toFixed(2));
  const xAxisLabelScale = compactMobile ? 0.98 : 1.1;
  const xAxisLabelFontSize = Number((xAxisLabelLayout.fontSize * xAxisLabelScale).toFixed(2));
  const yAxisLabelFontSize = compactMobile ? 11 : mediumMobile ? 12 : 14;
  const seriesLineWidth = compactMobile ? 1.7 : mediumMobile ? 2.1 : 3.02;
  const baseTextFontSize = compactMobile ? 12 : mediumMobile ? 13 : 14;
  const legendBottom = Math.max(
    15,
    Math.round(
      gridLayout.bottom - (responsiveChartWidth <= 520 ? 50 : responsiveChartWidth <= 760 ? 58 : 66),
    ),
  );
  return {
    graphic: analysis.graphics,
    animation: !analysis.graphics.length && visibleStartIndex !== visibleEndIndex &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    backgroundColor: chartTheme.chartBackground,
    color: rendered.map((item) => item.color),
    animationDuration: 650,
    animationDurationUpdate: 420,
    animationEasing: "cubicOut",
    animationEasingUpdate: "cubicOut",
    textStyle: {
      fontFamily: CHART_FONT_FAMILY,
      fontSize: baseTextFontSize,
      color: chartTheme.chartTextColor,
    },
    tooltip: {
      confine: true,
      trigger: "axis",
      axisPointer: {
        type: "line",
        snap: true,
        lineStyle: {
          color: chartTheme.tooltipAxisPointerColor,
          width: 1.15,
          type: "dashed",
        },
      },
      backgroundColor: chartTheme.tooltipBackground,
      borderColor: chartTheme.tooltipBorderColor,
      borderWidth: 1,
      padding: [9, 12],
      extraCssText: chartTheme.tooltipExtraCssText,
      textStyle: {
        fontFamily: CHART_FONT_FAMILY,
        color: chartTheme.tooltipTextColor,
      },
      formatter(params) {
        const rows = Array.isArray(params) ? params : [params];
        if (!rows.length) return "";
        const axisRaw = rows[0]?.axisValue ?? rows[0]?.axisValueLabel ?? "";
        const headText = formatMonthDot(axisRaw);
        const detail = rows
          .map((item) => {
            const value = Array.isArray(item?.value)
              ? item.value[item.value.length - 1]
              : item?.value;
            const valueText = isFiniteNumber(value) ? value.toFixed(1) : "-";
            return `${item?.marker || ""} ${item?.seriesName || "-"}&nbsp;&nbsp;${valueText}`;
          })
          .join("<br/>");
        return `${headText}<br/>${detail}`;
      },
      valueFormatter(value) {
        return isFiniteNumber(value) ? value.toFixed(1) : "-";
      },
    },
    legend: {
      type: "plain",
      itemGap: compactMobile ? 6 : 10,
      bottom: compactMobile ? 8 : legendBottom,
      textStyle: {
        color: chartTheme.legendTextColor,
        fontSize: legendFontSize,
        fontWeight: legendFontWeight,
        textBorderColor: chartTheme.legendTextColor,
        textBorderWidth: legendStrokeWidth,
        fontFamily: CHART_FONT_FAMILY,
      },
      itemWidth: compactMobile ? 12 : 20,
      itemHeight: 4,
      selected: selectedMap,
    },
    toolbox: {
      right: 8,
      top: 6,
      feature: {
        myExportImage: {
          show: true,
          title: "导出图片（标准）",
          icon: "path://M128 704h768v64H128zM480 128h64v352h112L512 640 368 480h112z",
          onclick: () => exportCurrentChartImage(2, "标准清晰"),
        },
        myExportImageUltra: {
          show: true,
          title: "导出图片（超清）",
          icon: "path://M128 704h768v64H128zM480 128h64v352h112L512 640 368 480h112z",
          onclick: () => exportCurrentChartImage(4, "超清"),
        },
      },
    },
    grid: {
      left: gridLayout.left,
      right: gridLayout.right,
      top: gridLayout.top,
      bottom: gridLayout.bottom,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: axisMonths,
      min: visibleStartToken || undefined,
      max: visibleEndToken || undefined,
      axisTick: {
        show: responsiveChartWidth > 760,
        alignWithLabel: true,
        interval: (index, value) => xAxisLabelLayout.isLabelVisible(value, index),
        length: responsiveChartWidth <= 520 ? 4 : 5,
        lineStyle: { color: chartTheme.xAxisLineColor },
      },
      axisLine: { lineStyle: { color: chartTheme.xAxisLineColor, width: 1 } },
      axisLabel: {
        color: chartTheme.xAxisLabelColor,
        interval: 0,
        margin: xAxisLabelLayout.margin,
        rotate: xAxisLabelLayout.rotate,
        fontSize: xAxisLabelFontSize,
        fontWeight: 700,
        hideOverlap: true,
        showMinLabel: true,
        showMaxLabel: true,
        fontFamily: CHART_FONT_FAMILY,
        formatter(value, index) {
          const normalizedValue = normalizeMonthToken(value);
          if (!xAxisLabelLayout.isLabelVisible(normalizedValue || value, index)) return "";
          return xAxisLabelLayout.formatLabel(normalizedValue || value);
        },
      },
    },
    yAxis: {
      type: "value",
      min: yAxisMin,
      max: yAxisMax,
      axisLine: { show: true, lineStyle: { color: chartTheme.yAxisLineColor, width: 1 } },
      axisTick: { show: true, inside: true, lineStyle: { color: chartTheme.yAxisLineColor } },
      splitLine: { show: false },
      axisLabel: {
        color: chartTheme.yAxisLabelColor,
        fontSize: yAxisLabelFontSize,
        fontWeight: 600,
        fontFamily: CHART_FONT_FAMILY,
        formatter(value) {
          return Number(value).toFixed(yAxisLabelPrecision);
        },
      },
    },
    series: rendered.map((item) => {
      const endLabelMainText = item.endLabelMain || item.name;
      const endLabelSubText = item.endLabelSub || "";
      const endLabelBoxWidth = endLabelSubText
        ? Math.round(4.1 * endLabelFontSize)
        : null;

      return {
        name: item.name,
        type: "line",
        triggerLineEvent: true,
        data: item.normalized,
        smooth: 0.15,
        showSymbol: visibleStartIndex === visibleEndIndex,
        symbol: "circle",
        symbolSize: 7,
        connectNulls: false,
        lineStyle: {
          width: seriesLineWidth * (item.lineWidthScale || 1),
          color: item.color,
          type: item.lineType || "solid",
          opacity: item.lineOpacity ?? 1,
        },
        itemStyle: {
          color: item.color,
        },
        endLabel: {
          show: !analysis.side && visibleStartIndex !== visibleEndIndex,
          position: "right",
          distance: compactMobile ? 4 : 7,
          offset: endLabelSubText ? (compactMobile ? [-10, 0] : [-12, 0]) : [0, 0],
          formatter() {
            if (endLabelSubText) {
              return `{main|${endLabelMainText}}\n{sub|${endLabelSubText}}`;
            }
            return `{main|${endLabelMainText}}`;
          },
          align: "left",
          color: item.color,
          fontFamily: CHART_FONT_FAMILY,
          fontSize: endLabelFontSize,
          padding: 0,
          rich: {
            main: {
              color: item.ink,
              fontFamily: CHART_FONT_FAMILY,
              fontWeight: endLabelMainWeight,
              textBorderColor: chartTheme.chartBackground,
              textBorderWidth: endLabelStrokeWidth,
              width: endLabelBoxWidth || undefined,
              align: endLabelSubText ? "center" : "left",
              fontSize: Math.max(
                compactMobile ? 8.6 : 10,
                Math.round(endLabelFontSize * (item.endLabelMainScale || 1)),
              ),
              lineHeight: Math.max(
                compactMobile ? 10 : 13,
                Math.round(endLabelFontSize * (item.endLabelMainScale || 1) * 1.08),
              ),
            },
            sub: {
              color: item.ink,
              fontFamily: CHART_FONT_FAMILY,
              fontWeight: endLabelSubWeight,
              textBorderColor: chartTheme.chartBackground,
              textBorderWidth: endLabelStrokeWidth,
              width: endLabelBoxWidth || undefined,
              align: endLabelSubText ? "center" : "left",
              fontSize: Math.max(
                compactMobile ? 6.8 : 8,
                Math.round(endLabelFontSize * (item.endLabelSubScale || 0.82)),
              ),
              lineHeight: Math.max(
                compactMobile ? 8 : 10,
                Math.round(endLabelFontSize * (item.endLabelSubScale || 0.82) * 1.05),
              ),
            },
          },
        },
        labelLayout: {
          moveOverlap: "shiftY",
        },
        emphasis: {
          focus: "none",
        },
      };
    }),
  };
}

function render() {
  syncChartViewport();
  latestRenderContext = null;
  const selectedCityIds = readSelectedCityIds();
  refreshCompareSourceControl({ keepSelection: true });
  const compareContext = resolveCompareContext(selectedCityIds);
  const requestedStartMonth = startMonthEl.value;
  const requestedEndMonth = endMonthEl.value;

  if (selectedCityIds.length === 0) {
    chart.clear();
    summaryBodyEl.innerHTML = "";
    footnoteEl.textContent = "";
    updateDrawdownButton(0);
    updateChartTableButton(0);
    renderChartStatsOverlay([], requestedStartMonth, requestedEndMonth);
    setStatus("请至少选择一个城市。", true);
    return;
  }

  if (selectedCityIds.length > MAX_SELECTED_CITY_COUNT) {
    setStatus(`一次最多选择 ${MAX_SELECTED_CITY_COUNT} 个城市，请减少勾选后再生成。`, true);
    return;
  }

  if (
    !requestedStartMonth ||
    !requestedEndMonth ||
    requestedStartMonth > requestedEndMonth
  ) {
    chart.clear();
    summaryBodyEl.innerHTML = "";
    footnoteEl.textContent = "";
    updateDrawdownButton(0);
    updateChartTableButton(0);
    renderChartStatsOverlay([], requestedStartMonth, requestedEndMonth);
    setStatus("时间区间无效，请确保起点不晚于终点。", true);
    return;
  }

  const requestedStartIndex = raw.dates.indexOf(requestedStartMonth);
  const requestedEndIndex = raw.dates.indexOf(requestedEndMonth);
  if (requestedStartIndex < 0 || requestedEndIndex < 0) {
    setStatus("时间索引错误，请重新选择区间。", true);
    return;
  }

  const effectiveRange = getSelectedEffectiveRange(selectedCityIds);

  if (!effectiveRange) {
    chart.clear();
    summaryBodyEl.innerHTML = "";
    footnoteEl.textContent = "";
    updateDrawdownButton(0);
    updateChartTableButton(0);
    renderChartStatsOverlay([], requestedStartMonth, requestedEndMonth);
    setStatus("所选城市不存在可用的有效数据区间。", true);
    return;
  }

  let startIndex = requestedStartIndex;
  let endIndex = requestedEndIndex;
  let wasAutoAdjusted = false;

  if (startIndex < effectiveRange.startIndex) {
    startIndex = effectiveRange.startIndex;
    wasAutoAdjusted = true;
  }
  if (endIndex > effectiveRange.endIndex) {
    endIndex = effectiveRange.endIndex;
    wasAutoAdjusted = true;
  }
  if (startIndex > endIndex) {
    startIndex = effectiveRange.startIndex;
    endIndex = effectiveRange.endIndex;
    wasAutoAdjusted = true;
  }

  const startMonth = raw.dates[startIndex];
  const endMonth = raw.dates[endIndex];
  if (wasAutoAdjusted) {
    startMonthEl.value = startMonth;
    endMonthEl.value = endMonth;
  }

  const months = raw.dates.slice(startIndex, endIndex + 1);
  const monthTokens = months.map((month) => normalizeMonthToken(month));
  const findMonthIndexByToken = (monthValue) => {
    const normalized = normalizeMonthToken(monthValue);
    if (!normalized) return -1;
    return monthTokens.findIndex((token) => token === normalized);
  };
  let viewportStartOffset = 0;
  let viewportEndOffset = months.length - 1;
  if (typeof uiState.zoomStartMonth === "string") {
    const idx = findMonthIndexByToken(uiState.zoomStartMonth);
    if (idx >= 0) viewportStartOffset = idx;
  }
  if (typeof uiState.zoomEndMonth === "string") {
    const idx = findMonthIndexByToken(uiState.zoomEndMonth);
    if (idx >= 0) viewportEndOffset = idx;
  }
  if (viewportStartOffset > viewportEndOffset) {
    viewportStartOffset = 0;
    viewportEndOffset = months.length - 1;
  }
  const viewportStartMonth = months[viewportStartOffset] || startMonth;
  const viewportEndMonth = months[viewportEndOffset] || endMonth;
  uiState.zoomStartMonth = normalizeMonthToken(viewportStartMonth) || viewportStartMonth;
  uiState.zoomEndMonth = normalizeMonthToken(viewportEndMonth) || viewportEndMonth;
  syncTimeZoomWidget(months, viewportStartMonth, viewportEndMonth);

  const rendered = [];
  const missingBase = [];
  const noDataCities = [];
  const summaryRows = [];
  let drawdownEligibleCount = 0;

  const activeSourceLegend = activeSourceMeta?.legendLabel || activeSourceMeta?.label || "当前源";
  const compareSourceLegend = compareContext?.source?.legendLabel || compareContext?.source?.label || "对比源";
  let compareSeriesRendered = false;
  let compareAlignmentNote = "";

  function appendSeries({
    city,
    seriesRaw,
    dataset = raw,
    sourceKey = activeSourceMeta?.key || "centaline6",
    sourceLabel = activeSourceMeta?.legendLabel || "中原",
    displayName,
    endLabelMain = displayName,
    endLabelSub = "",
    endLabelMainScale = 1,
    endLabelSubScale = 0.82,
    colorIndex,
    lineType = "solid",
    lineWidthScale = 1,
    lineOpacity = 1,
    normalizeBaseOffset = viewportStartOffset,
    normalizeTargetValue = 100,
  }) {
    const safeBaseOffset = Number.isInteger(normalizeBaseOffset)
      ? clampNumber(normalizeBaseOffset, 0, Math.max(0, seriesRaw.length - 1))
      : viewportStartOffset;
    const baseRaw = seriesRaw[safeBaseOffset];
    if (!isFiniteNumber(baseRaw) || baseRaw <= 0) {
      missingBase.push(displayName);
      return false;
    }
    const safeNormalizeTargetValue = isFiniteNumber(normalizeTargetValue)
      ? normalizeTargetValue
      : 100;
    const normalized = seriesRaw.map((value) => {
      if (!isFiniteNumber(value)) return null;
      return (value / baseRaw) * safeNormalizeTargetValue;
    });
    const stats = HousingAnalysis.summarize(
      dataset, city.id, months, normalized, viewportStartOffset, viewportEndOffset,
    );
    if (!stats.latestDate) {
      noDataCities.push(displayName);
      return false;
    }
    const drawdownAnalysis = stats.drawdown;
    if (drawdownAnalysis && !uiState.hiddenCityNames.has(displayName)) {
      drawdownEligibleCount += 1;
    }

    const lineColor = getColor(city.name, colorIndex);
    rendered.push({
      id: city.id,
      cityName: city.name,
      name: displayName,
      endLabelMain,
      endLabelSub,
      endLabelMainScale,
      endLabelSubScale,
      color: lineColor,
      normalized,
      lineType,
      lineWidthScale,
      lineOpacity,
      drawdown: uiState.showDrawdownAnalysis ? drawdownAnalysis : null,
    });

    summaryRows.push({
      name: displayName,
      cityName: city.name,
      sourceKey,
      sourceLabel,
      ...stats,
      baseValue: normalized[viewportStartOffset],
    });
    return true;
  }

  selectedCityIds.forEach((cityId, idx) => {
    const city = cityById.get(cityId);
    const series = raw.values[cityId];
    if (!city || !Array.isArray(series)) return;

    const displayName =
      compareContext && selectedCityIds.length === 1 && city.name === compareContext.cityName
        ? `${city.name}（${activeSourceLegend}）`
        : city.name;

    appendSeries({
      city,
      seriesRaw: series.slice(startIndex, endIndex + 1),
      sourceKey: activeSourceMeta?.key || "centaline6",
      sourceLabel: activeSourceLegend,
      displayName,
      endLabelMain:
        compareContext && selectedCityIds.length === 1 && city.name === compareContext.cityName
          ? city.name
          : displayName,
      endLabelSub:
        compareContext && selectedCityIds.length === 1 && city.name === compareContext.cityName
          ? `（${activeSourceLegend}）`
          : "",
      endLabelMainScale:
        compareContext && selectedCityIds.length === 1 && city.name === compareContext.cityName
          ? 0.92
          : 1,
      endLabelSubScale:
        compareContext && selectedCityIds.length === 1 && city.name === compareContext.cityName
          ? 0.72
          : 0.82,
      colorIndex: idx,
      lineType: "solid",
      lineWidthScale: 1,
      lineOpacity: 1,
    });
  });

  if (compareContext) {
    const compareSeries = compareContext.source?.data?.values?.[compareContext.city.id];
    if (Array.isArray(compareSeries)) {
      const compareSeriesRaw = alignSeriesByMonths(compareContext.source.data, compareSeries, months);
      let compareNormalizeBaseOffset = viewportStartOffset;
      let compareNormalizeTargetValue = 100;

      const isNbsVsCentaline =
        activeSourceMeta?.key === "nbs70" && compareContext.source?.key === "centaline6";
      const compareStartValue = compareSeriesRaw[viewportStartOffset];
      if (
        isNbsVsCentaline &&
        (!isFiniteNumber(compareStartValue) || compareStartValue <= 0)
      ) {
        const alignMonth = "2008-01";
        const alignOffset = findMonthIndexByToken(alignMonth);
        const activeSeriesByCityId = raw.values?.[selectedCityIds[0]];
        const activeSeriesRaw = Array.isArray(activeSeriesByCityId)
          ? activeSeriesByCityId.slice(startIndex, endIndex + 1)
          : null;
        if (alignOffset >= 0 && Array.isArray(activeSeriesRaw)) {
          const compareAnchorRaw = compareSeriesRaw[alignOffset];
          const activeBaseRaw = activeSeriesRaw[viewportStartOffset];
          const activeAnchorRaw = activeSeriesRaw[alignOffset];
          if (
            isFiniteNumber(compareAnchorRaw) &&
            compareAnchorRaw > 0 &&
            isFiniteNumber(activeBaseRaw) &&
            activeBaseRaw > 0 &&
            isFiniteNumber(activeAnchorRaw) &&
            activeAnchorRaw > 0
          ) {
            compareNormalizeBaseOffset = alignOffset;
            compareNormalizeTargetValue = (activeAnchorRaw / activeBaseRaw) * 100;
            compareAlignmentNote =
              `已将${compareSourceLegend}在${alignMonth}对齐到${activeSourceLegend}同月水平后进行对比。`;
          }
        }
      }

      compareSeriesRendered = appendSeries({
        city: compareContext.city,
        dataset: compareContext.source.data,
        seriesRaw: compareSeriesRaw,
        sourceKey: compareContext.source.key,
        sourceLabel: compareSourceLegend,
        displayName: `${compareContext.cityName}（${compareSourceLegend}）`,
        endLabelMain: compareContext.cityName,
        endLabelSub: `（${compareSourceLegend}）`,
        endLabelMainScale: 0.92,
        endLabelSubScale: 0.72,
        colorIndex: selectedCityIds.length + 1,
        lineType: "dashed",
        lineWidthScale: 0.94,
        lineOpacity: 0.96,
        normalizeBaseOffset: compareNormalizeBaseOffset,
        normalizeTargetValue: compareNormalizeTargetValue,
      });
    }
  }

  if (rendered.length === 0) {
    chart.clear();
    summaryBodyEl.innerHTML = "";
    footnoteEl.textContent = "";
    updateDrawdownButton(0);
    updateChartTableButton(0);
    renderChartStatsOverlay([], viewportStartMonth, viewportEndMonth);
    setStatus("所选城市在起点月份没有可用数据，无法按统一起点定基。", true);
    return;
  }

  if (rendered.length >= 2) {
    ensureDistinctCityLineColors(rendered);
  }

  if (compareSeriesRendered && rendered.length === 2) {
    // Keep the primary city color, distinguish the other source in print and on screen.
    const warm = ["上海", "广州"].includes(compareContext.cityName);
    rendered[1].color = getCurrentThemeMode() === THEME_MODE_DARK
      ? (warm ? "#73c5ff" : "#f7b34d") : (warm ? "#337eb7" : "#c16727");
  }
  rendered.forEach((item, index) => {
    const rgb = echarts.color.parse(item.color);
    item.ink = getCurrentThemeMode() === THEME_MODE_DARK || !rgb ? item.color
      : "rgb(" + rgb.slice(0, 3).map(channel => Math.round(channel * 0.65)).join(",") + ")";
    summaryRows[index].color = item.color;
    summaryRows[index].ink = item.ink;
  });
  const renderedNameSet = new Set(rendered.map((item) => item.name));
  uiState.hiddenCityNames = new Set(
    [...uiState.hiddenCityNames].filter((name) => renderedNameSet.has(name)),
  );
  const visibleSummaryRows = summaryRows.filter((row) => !uiState.hiddenCityNames.has(row.name));
  latestRenderContext = {
    startMonth: viewportStartMonth,
    endMonth: viewportEndMonth,
    visibleSummaryRows,
  };

  updateDrawdownButton(drawdownEligibleCount);
  updateChartTableButton(visibleSummaryRows.length);
  renderChartStatsOverlay(visibleSummaryRows, viewportStartMonth, viewportEndMonth);
  chartEl.setAttribute("aria-label", visibleSummaryRows.map(row =>
    row.name + "，最新指数 " + formatNumber(row.latestValue, 1) +
    (row.drawdown && uiState.showDrawdownAnalysis
      ? "，累计跌幅 " + Math.abs(row.drawdownFromPeakPct).toFixed(1) + "%" +
        (row.recoverMonth ? "，跌回 " + row.recoverMonth : "，无可匹配的峰前月份") : "")
  ).join("。") || "房价走势折线图，所有城市已隐藏");

  isApplyingOption = true;
  try {
    const option = makeOption(rendered, months, uiState.hiddenCityNames, viewportStartMonth, viewportEndMonth);
    chart.setOption(option, { notMerge: true, lazyUpdate: false });
  } finally {
    isApplyingOption = false;
  }
  for (let i = 0; i < rendered.length; i += 1) {
    chart.dispatchAction({ type: "downplay", seriesIndex: i });
  }
  chart.dispatchAction({ type: "hideTip" });
  chart.dispatchAction({ type: "updateAxisPointer", currTrigger: "leave" });
  chartTitleEl.textContent = `热点城市二手房价格走势图`;
  const sourceLabelShort = activeSourceMeta?.label || "中原领先指数（6城）";
  const compareMetaText =
    compareContext && compareSeriesRendered
      ? ` | 对比 ${compareContext.cityName}（${activeSourceLegend} vs ${compareSourceLegend}）`
      : "";
  chartMetaEl.textContent = `${formatMonthZh(viewportStartMonth)} - ${formatMonthZh(viewportEndMonth)} | 定基 ${formatMonthZh(viewportStartMonth)} = 100 | ${sourceLabelShort}${compareMetaText}`;

  renderSummaryTable(visibleSummaryRows);

  const missingText = missingBase.length > 0
    ? `以下城市因起点无有效值未纳入绘图：${missingBase.join("、")}。`
    : "";
  const noDataText = noDataCities.length > 0
    ? `以下城市在当前区间暂无有效值：${noDataCities.join("、")}。`
    : "";
  const modeText = `已按滑块起点 ${viewportStartMonth} 统一定基 100。`;
  const analysisText = "跌幅按区间峰值计算。回撤达到 10% 时，从该数据源的完整历史中查找峰前首次升至当前水平时最接近的月份。未达门槛或无匹配时显示“—”。";
  const compareText =
    compareContext && compareSeriesRendered
      ? `已开启 ${compareContext.cityName} 跨源对比（${activeSourceLegend} vs ${compareSourceLegend}）。${compareAlignmentNote}`
      : "";
  const sourceLabel = activeSourceMeta?.sourceTitle || "中原领先指数（月度）";
  footnoteEl.textContent = `数据源：${sourceLabel}。${modeText}${compareText}当前滑块区间：${viewportStartMonth} ~ ${viewportEndMonth}。${analysisText}${missingText}${noDataText}`;

  const compareStatusText =
    compareContext && compareSeriesRendered
      ? `，并已对比 ${compareContext.cityName}（${activeSourceLegend} vs ${compareSourceLegend}）`
      : "";
  const statusMessage = wasAutoAdjusted
    ? `你选择的区间超出有效数据范围，已自动调整为 ${startMonth} ~ ${endMonth}；当前滑块区间 ${viewportStartMonth} ~ ${viewportEndMonth}（定基 ${viewportStartMonth}=100）${compareStatusText}。`
    : `已生成 ${rendered.length} 条走势（当前滑块区间 ${viewportStartMonth} ~ ${viewportEndMonth}，定基 ${viewportStartMonth}=100）${compareStatusText}。`;
  setStatus(statusMessage, false);
}

function bindEvents() {
  if (themeModeEl) {
    themeModeEl.addEventListener("change", () => {
      applyThemeMode(themeModeEl.value, { persist: true, rerender: true });
    });
  }

  if (dataSourceEl) {
    dataSourceEl.addEventListener("change", async () => {
      const targetSourceKey = dataSourceEl.value;
      const previousSourceKey = activeSourceMeta?.key || "";
      const currentNonce = ++sourceSwitchNonce;
      try {
        await ensureSourceDataLoaded(targetSourceKey, { showStatus: true });
      } catch (error) {
        if (currentNonce !== sourceSwitchNonce) return;
        setStatus("目标数据源加载失败，请稍后重试。", true);
        if (dataSourceEl && previousSourceKey) {
          dataSourceEl.value = previousSourceKey;
        }
        return;
      }
      if (currentNonce !== sourceSwitchNonce) return;
      populateSourceSelector();
      const applied = applyDataSource(targetSourceKey);
      if (!applied) {
        setStatus("数据源切换失败，请刷新重试。", true);
        if (dataSourceEl && previousSourceKey) {
          dataSourceEl.value = previousSourceKey;
        }
        return;
      }
      render();
    });
  }

  if (compareSourceEl) {
    compareSourceEl.addEventListener("change", () => {
      refreshCompareSourceControl({ keepSelection: true });
      render();
    });
  }

  renderBtn.addEventListener("click", () => {
    uiState.hiddenCityNames.clear();
    render();
  });

  drawdownBtn.addEventListener("click", () => {
    if (drawdownBtn.disabled) return;
    uiState.showDrawdownAnalysis = !uiState.showDrawdownAnalysis;
    render();
  });

  chartTableBtn.addEventListener("click", () => {
    if (chartTableBtn.disabled) return;
    uiState.showChartTable = !uiState.showChartTable;
    render();
  });

  chart.on("click", (params) => {
    if (params?.componentType === "series" && params?.seriesName) {
      chart.dispatchAction({
        type: "legendToggleSelect",
        name: params.seriesName,
      });
      chart.dispatchAction({ type: "hideTip" });
      chart.dispatchAction({ type: "updateAxisPointer", currTrigger: "leave" });
    }
  });

  chart.on("legendselectchanged", (params) => {
    if (isApplyingOption) return;
    const hidden = new Set();
    for (const [name, selected] of Object.entries(params.selected || {})) {
      if (!selected) hidden.add(name);
    }
    uiState.hiddenCityNames = hidden;
    render();
  });

  if (timeZoomStartEl && timeZoomEndEl) {
    timeZoomStartEl.addEventListener("input", () => {
      applyTimeZoomFromInputs("start");
    });
    timeZoomEndEl.addEventListener("input", () => {
      applyTimeZoomFromInputs("end");
    });
    timeZoomStartEl.addEventListener("change", () => {
      applyTimeZoomFromInputs("start");
    });
    timeZoomEndEl.addEventListener("change", () => {
      applyTimeZoomFromInputs("end");
    });
  }

  cityListEl.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || target.type !== "checkbox") return;

    const passed = enforceCitySelectionLimit(target);
    refreshCompareSourceControl({ keepSelection: true });
    if (!passed) {
      setStatus(`一次最多选择 ${MAX_SELECTED_CITY_COUNT} 个城市。`, true);
    }
  });

  if (citySearchEl) {
    citySearchEl.addEventListener("input", () => {
      filterCityListByKeyword(citySearchEl.value);
    });
  }

  selectAllBtn.addEventListener("click", () => {
    const allInputs = [...cityListEl.querySelectorAll('input[type="checkbox"]')].filter(
      (input) => input instanceof HTMLInputElement,
    );
    const normalizedKeyword = normalizeCitySearchKeyword(citySearchEl?.value || "");
    const visibleInputs = allInputs.filter((input) => {
      const label = input.closest(".city-item");
      return label ? !label.classList.contains("city-item-hidden-by-search") : true;
    });
    const scopedInputs = normalizedKeyword ? visibleInputs : allInputs;
    if (normalizedKeyword && scopedInputs.length === 0) {
      setStatus("当前筛选结果为空，无法执行全选。", true);
      return;
    }

    allInputs.forEach((input) => {
      input.checked = false;
    });

    scopedInputs.slice(0, MAX_SELECTED_CITY_COUNT).forEach((input) => {
      input.checked = true;
    });

    const selectedCount = scopedInputs.slice(0, MAX_SELECTED_CITY_COUNT).length;
    syncCitySelectionCapacityUi();
    refreshCompareSourceControl({ keepSelection: true });
    if (normalizedKeyword) {
      setStatus(
        `已在当前搜索结果中选择 ${selectedCount} 个城市（最多 ${MAX_SELECTED_CITY_COUNT} 个）。`,
        false,
      );
    } else {
      setStatus(`已选择前 ${MAX_SELECTED_CITY_COUNT} 个城市。`, false);
    }
  });

  clearAllBtn.addEventListener("click", () => {
    cityListEl.querySelectorAll('input[type="checkbox"]').forEach((el) => {
      el.checked = false;
    });
    syncCitySelectionCapacityUi();
    refreshCompareSourceControl({ keepSelection: false });
  });

  startMonthEl.addEventListener("change", () => {
    if (startMonthEl.value > endMonthEl.value) endMonthEl.value = startMonthEl.value;
    syncTimeZoomWidgetFromMonthSelects();
    render();
  });

  endMonthEl.addEventListener("change", () => {
    if (endMonthEl.value < startMonthEl.value) startMonthEl.value = endMonthEl.value;
    syncTimeZoomWidgetFromMonthSelects();
    render();
  });

  window.addEventListener("resize", () => {
    syncChartViewport();
    if (resizeRenderTimer) {
      clearTimeout(resizeRenderTimer);
      resizeRenderTimer = null;
    }
    resizeRenderTimer = setTimeout(() => {
      render();
    }, 120);
  });
}

async function init() {
  if (!chart) {
    const detail =
      typeof window !== "undefined" && window.__ECHARTS_LOAD_FAILURE_DETAIL
        ? `（${window.__ECHARTS_LOAD_FAILURE_DETAIL}）`
        : "";
    showChartBootstrapError(`图表库 ECharts 加载失败，请刷新重试；若为 GitHub Pages，请确认 vendor/echarts.min.js 已随站点发布${detail}`);
    return;
  }

  setStatus("正在加载核心数据...", false);
  try {
    await ensureSourceDataLoaded("centaline6");
  } catch (error) {
    // ignore and rely on available source fallback
  }

  let availableSources = listAvailableSources();
  if (availableSources.length === 0) {
    try {
      await ensureSourceDataLoaded("nbs70");
    } catch (error) {
      // ignore and fall through
    }
    availableSources = listAvailableSources();
  }
  if (availableSources.length === 0) {
    setStatus("数据加载失败，请先生成 house-price-data.js / house-price-data-nbs-70.js。", true);
    return;
  }

  applyThemeMode(THEME_MODE_LIGHT, { persist: false, rerender: false });

  populateSourceSelector();
  const defaultSource =
    availableSources.find((source) => source.key === "centaline6") || availableSources[0];
  const applied = applyDataSource(defaultSource.key);
  if (!applied) {
    setStatus("初始化数据源失败，请刷新页面重试。", true);
    return;
  }

  bindEvents();
  bindChartWheelToPageScroll();
  await waitForChartFonts();
  render();
  scheduleDeferredSourcePrefetch("nbs70");
}

init();
