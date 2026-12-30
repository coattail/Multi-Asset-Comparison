#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const STOOQ_SERIES_URLS = Object.freeze({
  gold: "https://stooq.com/q/d/l/?s=xauusd&i=d",
  silver: "https://stooq.com/q/d/l/?s=xagusd&i=d",
});
const STATMUSE_METAL_SUPPLEMENT_TARGETS = Object.freeze({
  gold: {
    slug: "gold",
    urlForYear: (year) => `https://www.statmuse.com/money/ask/monthly-gold-prices-in-${year}`,
  },
  silver: {
    slug: "silver",
    urlForYear: (year) => `https://www.statmuse.com/money/ask/monthly-silver-prices-in-${year}`,
  },
});
const ENGLISH_MONTH_NUMBERS = Object.freeze({
  January: "01",
  February: "02",
  March: "03",
  April: "04",
  May: "05",
  June: "06",
  July: "07",
  August: "08",
  September: "09",
  October: "10",
  November: "11",
  December: "12",
});
export const EQUITY_TARGETS = Object.freeze([
  {
    id: "equity_sp500",
    name: "权益类资产·标普500",
    legendName: "标普500",
    source: "Yahoo Finance（^GSPC）",
    parser: "yahoo",
    symbol: "^GSPC",
  },
  {
    id: "equity_nasdaq100",
    name: "权益类资产·纳斯达克100",
    legendName: "纳斯达克100",
    source: "Yahoo Finance（^NDX）",
    parser: "yahoo",
    symbol: "^NDX",
  },
  {
    id: "equity_csi300",
    name: "权益类资产·沪深300",
    legendName: "沪深300",
    source: "东方财富（沪深300）",
    parser: "eastmoney",
    url:
      "https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=1.000300&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57,f58&klt=101&fqt=0&beg=20060101&end=20500101",
  },
  {
    id: "equity_apple",
    name: "权益类资产·苹果",
    legendName: "苹果（AAPL）",
    source: "Yahoo Finance（AAPL）",
    parser: "yahoo",
    symbol: "AAPL",
    unit: "美元",
  },
  {
    id: "equity_microsoft",
    name: "权益类资产·微软",
    legendName: "微软（MSFT）",
    source: "Yahoo Finance（MSFT）",
    parser: "yahoo",
    symbol: "MSFT",
    unit: "美元",
  },
  {
    id: "equity_alphabet",
    name: "权益类资产·Alphabet",
    legendName: "Alphabet（GOOGL）",
    source: "Yahoo Finance（GOOGL）",
    parser: "yahoo",
    symbol: "GOOGL",
    unit: "美元",
  },
  {
    id: "equity_amazon",
    name: "权益类资产·亚马逊",
    legendName: "亚马逊（AMZN）",
    source: "Yahoo Finance（AMZN）",
    parser: "yahoo",
    symbol: "AMZN",
    unit: "美元",
  },
  {
    id: "equity_nvidia",
    name: "权益类资产·英伟达",
    legendName: "英伟达（NVDA）",
    source: "Yahoo Finance（NVDA）",
    parser: "yahoo",
    symbol: "NVDA",
    unit: "美元",
  },
  {
    id: "equity_meta",
    name: "权益类资产·Meta",
    legendName: "Meta（META）",
    source: "Yahoo Finance（META）",
    parser: "yahoo",
    symbol: "META",
    unit: "美元",
  },
  {
    id: "equity_tesla",
    name: "权益类资产·特斯拉",
    legendName: "特斯拉（TSLA）",
    source: "Yahoo Finance（TSLA）",
    parser: "yahoo",
    symbol: "TSLA",
    unit: "美元",
  },
]);
const CASE_SHILLER_TARGETS = Object.freeze([
  {
    id: "us_cs_atxrsa",
    seriesId: "ATXRSA",
    name: "美国房产·亚特兰大都会区",
    legendName: "亚特兰大（Case-Shiller）",
  },
  {
    id: "us_cs_boxrsa",
    seriesId: "BOXRSA",
    name: "美国房产·波士顿都会区",
    legendName: "波士顿（Case-Shiller）",
  },
  {
    id: "us_cs_crxrsa",
    seriesId: "CRXRSA",
    name: "美国房产·夏洛特都会区",
    legendName: "夏洛特（Case-Shiller）",
  },
  {
    id: "us_cs_chxrsa",
    seriesId: "CHXRSA",
    name: "美国房产·芝加哥都会区",
    legendName: "芝加哥（Case-Shiller）",
  },
  {
    id: "us_cs_cexrsa",
    seriesId: "CEXRSA",
    name: "美国房产·克利夫兰都会区",
    legendName: "克利夫兰（Case-Shiller）",
  },
  {
    id: "us_cs_daxrsa",
    seriesId: "DAXRSA",
    name: "美国房产·达拉斯都会区",
    legendName: "达拉斯（Case-Shiller）",
  },
  {
    id: "us_cs_dnxrsa",
    seriesId: "DNXRSA",
    name: "美国房产·丹佛都会区",
    legendName: "丹佛（Case-Shiller）",
  },
  {
    id: "us_cs_dexrsa",
    seriesId: "DEXRSA",
    name: "美国房产·底特律都会区",
    legendName: "底特律（Case-Shiller）",
  },
  {
    id: "us_cs_lvxrsa",
    seriesId: "LVXRSA",
    name: "美国房产·拉斯维加斯都会区",
    legendName: "拉斯维加斯（Case-Shiller）",
  },
  {
    id: "us_cs_lxxrsa",
    seriesId: "LXXRSA",
    name: "美国房产·洛杉矶都会区",
    legendName: "洛杉矶（Case-Shiller）",
  },
  {
    id: "us_cs_mixrsa",
    seriesId: "MIXRSA",
    name: "美国房产·迈阿密都会区",
    legendName: "迈阿密（Case-Shiller）",
  },
  {
    id: "us_cs_mnxrsa",
    seriesId: "MNXRSA",
    name: "美国房产·明尼阿波利斯都会区",
    legendName: "明尼阿波利斯（Case-Shiller）",
  },
  {
    id: "us_cs_nyxrsa",
    seriesId: "NYXRSA",
    name: "美国房产·纽约都会区",
    legendName: "纽约（Case-Shiller）",
  },
  {
    id: "us_cs_phxrsa",
    seriesId: "PHXRSA",
    name: "美国房产·菲尼克斯都会区",
    legendName: "菲尼克斯（Case-Shiller）",
  },
  {
    id: "us_cs_poxrsa",
    seriesId: "POXRSA",
    name: "美国房产·波特兰都会区",
    legendName: "波特兰（Case-Shiller）",
  },
  {
    id: "us_cs_sdxrsa",
    seriesId: "SDXRSA",
    name: "美国房产·圣地亚哥都会区",
    legendName: "圣地亚哥（Case-Shiller）",
  },
  {
    id: "us_cs_sfxrsa",
    seriesId: "SFXRSA",
    name: "美国房产·旧金山都会区",
    legendName: "旧金山（Case-Shiller）",
  },
  {
    id: "us_cs_sexrsa",
    seriesId: "SEXRSA",
    name: "美国房产·西雅图都会区",
    legendName: "西雅图（Case-Shiller）",
  },
  {
    id: "us_cs_tpxrsa",
    seriesId: "TPXRSA",
    name: "美国房产·坦帕都会区",
    legendName: "坦帕（Case-Shiller）",
  },
  {
    id: "us_cs_wdxrsa",
    seriesId: "WDXRSA",
    name: "美国房产·华盛顿都会区",
    legendName: "华盛顿（Case-Shiller）",
  },
]);

const DEFAULT_START_MONTH = "2006-01";
const DEFAULT_OUTPUT_FILENAME = "multi-asset-data.js";
const WINDOW_VAR_NAME = "MULTI_ASSET_SOURCE_DATA";
const DEFAULT_FETCH_TIMEOUT_MS = 15_000;
const DEFAULT_CURL_CONNECT_TIMEOUT_SECONDS = 8;
const DEFAULT_CURL_MAX_TIME_SECONDS = 15;

function normalizeMonthToken(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^\d{4}-\d{2}$/.test(text)) return text;
  const matched = text.match(/^(\d{4})[-/](\d{1,2})$/);
  if (!matched) return "";
  return `${matched[1]}-${String(Number(matched[2])).padStart(2, "0")}`;
}

function normalizeDateToken(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const matched = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!matched) return "";
  return `${matched[1]}-${String(Number(matched[2])).padStart(2, "0")}-${String(
    Number(matched[3]),
  ).padStart(2, "0")}`;
}

export function parseStatMuseMonthlyMetalHtml(htmlText) {
  const source = String(htmlText || "");
  const rows = new Map();
  const rowPattern =
    /<tr\b[^>]*>[\s\S]*?<span>(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})<\/span>[\s\S]*?<span>\$([\d,]+(?:\.\d+)?)<\/span>[\s\S]*?<span>\$([\d,]+(?:\.\d+)?)<\/span>[\s\S]*?<span>\$([\d,]+(?:\.\d+)?)<\/span>[\s\S]*?<span>\$([\d,]+(?:\.\d+)?)<\/span>[\s\S]*?<\/tr>/gi;

  let match = rowPattern.exec(source);
  while (match) {
    const monthNumber = ENGLISH_MONTH_NUMBERS[match[1]];
    const closeValue = Number(String(match[6]).replace(/,/g, ""));
    if (monthNumber && isFiniteNumber(closeValue)) {
      rows.set(`${match[2]}-${monthNumber}`, closeValue);
    }
    match = rowPattern.exec(source);
  }

  return rows;
}

function currentMonthUtc() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function enumerateMonths(startMonth, endMonth) {
  const [startYear, startM] = startMonth.split("-").map(Number);
  const [endYear, endM] = endMonth.split("-").map(Number);
  const months = [];
  let year = startYear;
  let month = startM;
  while (year < endYear || (year === endYear && month <= endM)) {
    months.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function toRoundedNumber(value, digits = 6) {
  if (!isFiniteNumber(value)) return null;
  return Number(value.toFixed(digits));
}

function buildOhlcTuple(open, close, low, high, digits = 6) {
  const openValue = Number(open);
  const closeValue = Number(close);
  const lowValue = Number(low);
  const highValue = Number(high);
  if (
    !isFiniteNumber(openValue) ||
    !isFiniteNumber(closeValue) ||
    !isFiniteNumber(lowValue) ||
    !isFiniteNumber(highValue) ||
    openValue <= 0 ||
    closeValue <= 0 ||
    lowValue <= 0 ||
    highValue <= 0
  ) {
    return null;
  }
  const normalizedLow = Math.min(lowValue, openValue, closeValue, highValue);
  const normalizedHigh = Math.max(highValue, openValue, closeValue, lowValue);
  return [
    toRoundedNumber(openValue, digits),
    toRoundedNumber(closeValue, digits),
    toRoundedNumber(normalizedLow, digits),
    toRoundedNumber(normalizedHigh, digits),
  ];
}

function getCloseFromOhlcTuple(tuple) {
  if (!Array.isArray(tuple) || tuple.length < 2) return null;
  const closeValue = Number(tuple[1]);
  return isFiniteNumber(closeValue) ? closeValue : null;
}

function getLatestMonthInSeriesMap(seriesMap) {
  let latestMonth = "";
  for (const month of seriesMap.keys()) {
    if (normalizeMonthToken(month) && (!latestMonth || month > latestMonth)) {
      latestMonth = month;
    }
  }
  return latestMonth;
}

export function appendSupplementalMonthsAfterLatest(targetSeriesMap, supplementalSeriesMap) {
  const latestExistingMonth = getLatestMonthInSeriesMap(targetSeriesMap);
  const appendedMonths = [];

  [...supplementalSeriesMap.entries()]
    .filter(([month, value]) => normalizeMonthToken(month) && isFiniteNumber(Number(value)))
    .sort(([leftMonth], [rightMonth]) => leftMonth.localeCompare(rightMonth))
    .forEach(([month, value]) => {
      if (!latestExistingMonth || month > latestExistingMonth) {
        targetSeriesMap.set(month, Number(value));
        appendedMonths.push(month);
      }
    });

  return appendedMonths;
}

function buildAvailableRange(series, months) {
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
  if (startIndex < 0 || endIndex < 0 || startIndex > endIndex) return "";
  return `${months[startIndex]}:${months[endIndex]}`;
}

function getLatestMonthWithData(seriesById) {
  let latest = "";
  for (const monthValueMap of seriesById.values()) {
    for (const month of monthValueMap.keys()) {
      if (!latest || month > latest) latest = month;
    }
  }
  return latest;
}

function stripUrlProtocol(url) {
  return String(url || "").replace(/^https?:\/\//i, "");
}

function isResponseBodyUsable(sourceUrl, text) {
  const body = String(text || "").trim();
  if (!body) return false;

  const loweredSourceUrl = String(sourceUrl || "").toLowerCase();
  if (loweredSourceUrl.includes("fred.stlouisfed.org")) {
    return /(?:^|\n)observation_date,[^\n]+(?:\r?\n|$)/i.test(body);
  }
  if (loweredSourceUrl.includes("stooq.com")) {
    if (body.includes("Exceeded the daily hits limit")) return false;
    return /(?:^|\n)Date,Open,High,Low,Close(?:,Volume)?(?:\r?\n|$)/i.test(body);
  }
  if (loweredSourceUrl.includes("eastmoney.com")) {
    return body.includes("klines") && body.includes("{");
  }
  if (loweredSourceUrl.includes("finance.yahoo.com")) {
    const parsed = parseJsonLoose(body);
    return Array.isArray(parsed?.chart?.result) && parsed.chart.result.length > 0;
  }
  return true;
}

function runCurl(args, envOverrides = null) {
  const env = envOverrides ? { ...process.env, ...envOverrides } : process.env;
  return execFileSync("curl", args, {
    encoding: "utf8",
    maxBuffer: 1024 * 1024 * 128,
    env,
  });
}

export function buildCurlRequestArgs(
  args,
  connectTimeoutSeconds = DEFAULT_CURL_CONNECT_TIMEOUT_SECONDS,
  maxTimeSeconds = DEFAULT_CURL_MAX_TIME_SECONDS,
) {
  return [
    "--connect-timeout",
    String(connectTimeoutSeconds),
    "--max-time",
    String(maxTimeSeconds),
    ...args,
  ];
}

function createRequestAbortSignal(timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) {
  if (!isFiniteNumber(timeoutMs) || timeoutMs <= 0) return undefined;
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    return AbortSignal.timeout(timeoutMs);
  }
  if (typeof AbortController === "undefined") return undefined;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (typeof timer.unref === "function") timer.unref();
  return controller.signal;
}

async function fetchText(url) {
  const jinaMirrorUrl = `https://r.jina.ai/http://${stripUrlProtocol(url)}`;

  if (typeof fetch === "function") {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: "*/*",
          "User-Agent": "Mozilla/5.0 (compatible; data-script/1.0)",
        },
        signal: createRequestAbortSignal(),
      });
      if (response.ok) {
        const text = await response.text();
        if (isResponseBodyUsable(url, text)) {
          return text;
        }
      }
    } catch (error) {
      // continue to curl fallback
    }
  }

  const attempts = [
    () => runCurl(buildCurlRequestArgs(["-L", "-sS", url])),
    () =>
      runCurl(buildCurlRequestArgs(["-L", "-sS", url]), {
        HTTP_PROXY: "",
        HTTPS_PROXY: "",
        ALL_PROXY: "",
        http_proxy: "",
        https_proxy: "",
        all_proxy: "",
      }),
    () =>
      runCurl(buildCurlRequestArgs(["--noproxy", "*", "-L", "-sS", url]), {
        HTTP_PROXY: "",
        HTTPS_PROXY: "",
        ALL_PROXY: "",
        http_proxy: "",
        https_proxy: "",
        all_proxy: "",
      }),
    () => runCurl(buildCurlRequestArgs(["-L", "-sS", jinaMirrorUrl])),
  ];

  let lastError = null;
  for (const attempt of attempts) {
    try {
      const text = attempt();
      if (isResponseBodyUsable(url, text)) {
        return text;
      }
      lastError = new Error(`Received unusable payload from ${url}`);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error(`Failed to fetch ${url}`);
}

function loadWindowData(filePath, variableName) {
  const script = fs.readFileSync(filePath, "utf8");
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(script, context);
  const data = context.window?.[variableName];
  if (!data) {
    throw new Error(`Cannot read ${variableName} from ${filePath}`);
  }
  return data;
}

export function buildChinaHousingAssets(centalineData, nbsData) {
  const assets = [];
  const sourceSeriesByAssetId = new Map();

  function appendSource(sourceKey, sourceLabel, sourceName, sourceData) {
    for (const city of sourceData.cities || []) {
      const series = sourceData.values?.[city.id];
      if (!Array.isArray(series)) continue;
      const assetId = `cn_${sourceKey}_${city.id}`;
      const monthValueMap = new Map();
      sourceData.dates.forEach((month, index) => {
        const value = Number(series[index]);
        if (isFiniteNumber(value) && value > 0) {
          monthValueMap.set(month, value);
        }
      });
      sourceSeriesByAssetId.set(assetId, monthValueMap);
      assets.push({
        id: assetId,
        name: `中国房产·${sourceName}·${city.name}`,
        legendName: `${city.name}（${sourceLabel}）`,
        categoryKey: "cn_housing",
        categoryLabel: "中国房产",
        subgroupKey: sourceKey,
        subgroupLabel: `中国房产（${sourceName}）`,
        chinaSourceKey: sourceKey,
        chinaSourceLabel: sourceName,
        source: city.source || sourceName,
        unit: "指数",
      });
    }
  }

  appendSource("centaline", "中原", "中原6城", centalineData);
  appendSource("nbs70", "统计局", "统计局70城", nbsData);

  return { assets, sourceSeriesByAssetId };
}

function caseShillerSeriesUrl(seriesId, startDate = "") {
  const url = new URL("https://fred.stlouisfed.org/graph/fredgraph.csv");
  url.searchParams.set("id", seriesId);
  if (startDate) {
    url.searchParams.set("cosd", startDate);
  }
  return url.toString();
}

function parseCaseShillerCsv(csvText) {
  const monthValueMap = new Map();
  const lines = String(csvText || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .slice(1);
  for (const line of lines) {
    if (!line) continue;
    const cells = line.split(",");
    if (cells.length < 2) continue;
    const month = normalizeMonthToken(String(cells[0]).slice(0, 7));
    const value = Number(cells[1]);
    if (!month || !isFiniteNumber(value) || value <= 0) continue;
    monthValueMap.set(month, value);
  }
  return monthValueMap;
}

export async function loadCaseShillerCsvBySeriesId(
  previousOutputData,
  fetcher = fetchText,
  targets = CASE_SHILLER_TARGETS,
) {
  const csvBySeriesId = new Map();
  const results = await Promise.all(targets.map(async (target) => {
    try {
      const csvText = await fetcher(caseShillerSeriesUrl(target.seriesId));
      return [target.seriesId, csvText];
    } catch (error) {
      const cachedSeriesMap = buildSeriesMapFromPreviousOutput(previousOutputData, target.id);
      if (cachedSeriesMap.size === 0) throw error;
      console.warn(`[fallback] ${target.id}: ${error.message}`);
      return [target.seriesId, ""];
    }
  }));
  for (const [seriesId, csvText] of results) {
    csvBySeriesId.set(seriesId, csvText);
  }
  return csvBySeriesId;
}

export function buildCaseShillerAssets(caseShillerCsvBySeriesId, previousOutputData = null) {
  const assets = [];
  const sourceSeriesByAssetId = new Map();

  for (const target of CASE_SHILLER_TARGETS) {
    const csvText = caseShillerCsvBySeriesId.get(target.seriesId) || "";
    const sourceLabel = `S&P CoreLogic Case-Shiller（${target.seriesId}）`;
    let seriesMap = parseCaseShillerCsv(csvText);
    let assetSource = sourceLabel;
    if (seriesMap.size === 0 && previousOutputData) {
      const cachedSeriesMap = buildSeriesMapFromPreviousOutput(previousOutputData, target.id);
      if (cachedSeriesMap.size > 0) {
        console.warn(`[fallback] ${target.id}: using cached Case-Shiller data`);
        seriesMap = cachedSeriesMap;
        assetSource = `${sourceLabel}（缓存回退）`;
      }
    }
    sourceSeriesByAssetId.set(target.id, seriesMap);
    assets.push({
      id: target.id,
      name: target.name,
      legendName: target.legendName,
      categoryKey: "us_housing",
      categoryLabel: "美国房产",
      subgroupKey: "us_case_shiller",
      subgroupLabel: "美国房产（Case-Shiller）",
      source: assetSource,
      unit: "指数",
    });
  }

  return { assets, sourceSeriesByAssetId };
}

function aggregateDailyRowsToMonthOhlcMap(rows, digits = 6) {
  const monthStatsByMonth = new Map();
  const sortedRows = [...rows].sort((a, b) => a.date.localeCompare(b.date));

  for (const row of sortedRows) {
    if (!row || !Array.isArray(row.tuple) || row.tuple.length < 4) continue;
    const month = normalizeMonthToken(String(row.date).slice(0, 7));
    if (!month) continue;

    const openValue = Number(row.tuple[0]);
    const closeValue = Number(row.tuple[1]);
    const lowValue = Number(row.tuple[2]);
    const highValue = Number(row.tuple[3]);
    if (
      !isFiniteNumber(openValue) ||
      !isFiniteNumber(closeValue) ||
      !isFiniteNumber(lowValue) ||
      !isFiniteNumber(highValue)
    ) {
      continue;
    }

    const previous = monthStatsByMonth.get(month);
    if (!previous) {
      monthStatsByMonth.set(month, {
        firstDate: row.date,
        lastDate: row.date,
        open: openValue,
        close: closeValue,
        low: lowValue,
        high: highValue,
      });
      continue;
    }

    if (row.date < previous.firstDate) {
      previous.firstDate = row.date;
      previous.open = openValue;
    }
    if (row.date >= previous.lastDate) {
      previous.lastDate = row.date;
      previous.close = closeValue;
    }
    if (lowValue < previous.low) previous.low = lowValue;
    if (highValue > previous.high) previous.high = highValue;
  }

  const monthOhlcMap = new Map();
  for (const [month, stats] of monthStatsByMonth) {
    const tuple = buildOhlcTuple(stats.open, stats.close, stats.low, stats.high, digits);
    if (tuple) {
      monthOhlcMap.set(month, tuple);
    }
  }
  return monthOhlcMap;
}

function buildMonthCloseMapFromMonthOhlcMap(monthOhlcMap, digits = 6) {
  const monthValueMap = new Map();
  monthOhlcMap.forEach((tuple, month) => {
    const closeValue = getCloseFromOhlcTuple(tuple);
    if (isFiniteNumber(closeValue)) {
      monthValueMap.set(month, toRoundedNumber(closeValue, digits));
    }
  });
  return monthValueMap;
}

function parseStooqCsvToDailyRows(csvText) {
  const rows = [];
  const lines = String(csvText || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .slice(1);

  for (const line of lines) {
    if (!line) continue;
    const cells = line.split(",");
    if (cells.length < 5) continue;
    const date = normalizeDateToken(cells[0]);
    const tuple = buildOhlcTuple(cells[1], cells[4], cells[3], cells[2], 6);
    if (!date || !tuple) continue;
    rows.push({ date, tuple });
  }

  return rows;
}

function parseJsonLoose(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    // continue with loose extraction
  }
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch (error) {
    return null;
  }
}

function parseStooqCsvToMonthOhlcMap(csvText) {
  return aggregateDailyRowsToMonthOhlcMap(parseStooqCsvToDailyRows(csvText), 6);
}

function parseStooqCsvToMonthMap(csvText) {
  return buildMonthCloseMapFromMonthOhlcMap(parseStooqCsvToMonthOhlcMap(csvText), 6);
}

function buildStooqAsset(assetId, assetName, legendName, categoryKey, categoryLabel, sourceLabel, csvText) {
  const monthValueMap = parseStooqCsvToMonthMap(csvText);
  const monthOhlcMap = parseStooqCsvToMonthOhlcMap(csvText);

  return {
    asset: {
      id: assetId,
      name: assetName,
      legendName,
      categoryKey,
      categoryLabel,
      subgroupKey: categoryKey,
      subgroupLabel: categoryLabel,
      source: sourceLabel,
      unit: "美元",
    },
    seriesMap: monthValueMap,
    ohlcMap: monthOhlcMap,
  };
}

function parseFredValueCsvToDailyRows(csvText) {
  const rows = [];
  const lines = String(csvText || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .slice(1);

  for (const line of lines) {
    if (!line) continue;
    const cells = line.split(",");
    if (cells.length < 2) continue;
    const date = normalizeDateToken(cells[0]);
    const rawValue = String(cells[1] || "").trim();
    if (!rawValue || rawValue === ".") continue;
    const value = Number(rawValue);
    if (!date || !isFiniteNumber(value)) continue;
    rows.push({
      date,
      tuple: [value, value, value, value],
    });
  }

  return rows;
}

export function buildEquityAssetFromFred(target, csvText) {
  const monthOhlcMap = aggregateDailyRowsToMonthOhlcMap(parseFredValueCsvToDailyRows(csvText), 6);
  const monthValueMap = buildMonthCloseMapFromMonthOhlcMap(monthOhlcMap, 6);

  return {
    asset: {
      id: target.id,
      name: target.name,
      legendName: target.legendName,
      categoryKey: "equities",
      categoryLabel: "权益类资产",
      subgroupKey: "equities",
      subgroupLabel: "权益类资产",
      source: target.source || `FRED（${target.seriesId || target.id}）`,
      unit: "指数",
    },
    seriesMap: monthValueMap,
    ohlcMap: monthOhlcMap,
  };
}

function parseYahooFinanceChartToDailyRows(jsonText) {
  const rows = [];
  const parsed = parseJsonLoose(jsonText);
  const result = parsed?.chart?.result?.[0];
  const timestamps = result?.timestamp;
  const quote = result?.indicators?.quote?.[0];
  if (!Array.isArray(timestamps) || !quote) return rows;

  for (let index = 0; index < timestamps.length; index += 1) {
    const timestamp = Number(timestamps[index]);
    const date = isFiniteNumber(timestamp)
      ? normalizeDateToken(new Date(timestamp * 1000).toISOString().slice(0, 10))
      : "";
    const tuple = buildOhlcTuple(
      quote.open?.[index],
      quote.close?.[index],
      quote.low?.[index],
      quote.high?.[index],
      6,
    );
    if (!date || !tuple) continue;
    rows.push({ date, tuple });
  }

  return rows;
}

export function buildEquityAssetFromYahooFinance(target, jsonText) {
  const monthOhlcMap = aggregateDailyRowsToMonthOhlcMap(parseYahooFinanceChartToDailyRows(jsonText), 6);
  const monthValueMap = buildMonthCloseMapFromMonthOhlcMap(monthOhlcMap, 6);

  return {
    asset: {
      id: target.id,
      name: target.name,
      legendName: target.legendName,
      categoryKey: "equities",
      categoryLabel: "权益类资产",
      subgroupKey: "equities",
      subgroupLabel: "权益类资产",
      source: target.source || `Yahoo Finance（${target.symbol || target.id}）`,
      unit: target.unit || "指数",
    },
    seriesMap: monthValueMap,
    ohlcMap: monthOhlcMap,
  };
}

function parseEastmoneyKlineToDailyRows(jsonText) {
  const rows = [];
  const parsed = parseJsonLoose(jsonText);
  const klines = parsed?.data?.klines;
  if (!Array.isArray(klines)) return rows;

  for (const row of klines) {
    const cells = String(row || "").split(",");
    if (cells.length < 5) continue;
    const date = normalizeDateToken(cells[0]);
    const tuple = buildOhlcTuple(cells[1], cells[2], cells[4], cells[3], 6);
    if (!date || !tuple) continue;
    rows.push({ date, tuple });
  }

  return rows;
}

function parseEastmoneyKlineToMonthOhlcMap(jsonText) {
  return aggregateDailyRowsToMonthOhlcMap(parseEastmoneyKlineToDailyRows(jsonText), 6);
}

function parseEastmoneyKlineToMonthMap(jsonText) {
  return buildMonthCloseMapFromMonthOhlcMap(parseEastmoneyKlineToMonthOhlcMap(jsonText), 6);
}

function buildEquityAssetFromEastmoney(target, jsonText) {
  const monthValueMap = parseEastmoneyKlineToMonthMap(jsonText);
  const monthOhlcMap = parseEastmoneyKlineToMonthOhlcMap(jsonText);
  if (monthValueMap.size === 0 && monthOhlcMap.size > 0) {
    monthOhlcMap.forEach((tuple, month) => {
      const closeValue = getCloseFromOhlcTuple(tuple);
      if (isFiniteNumber(closeValue)) {
        monthValueMap.set(month, closeValue);
      }
    });
  }

  return {
    asset: {
      id: target.id,
      name: target.name,
      legendName: target.legendName,
      categoryKey: "equities",
      categoryLabel: "权益类资产",
      subgroupKey: "equities",
      subgroupLabel: "权益类资产",
      source: target.source || "东方财富",
      unit: "指数",
    },
    seriesMap: monthValueMap,
    ohlcMap: monthOhlcMap,
  };
}

function mergeSeriesMaps(seriesMaps) {
  const merged = new Map();
  for (const [assetId, valueMap] of seriesMaps) {
    merged.set(assetId, valueMap);
  }
  return merged;
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return null;
  }
}

function buildSeriesMapFromPreviousOutput(previousOutputData, assetId) {
  const monthValueMap = new Map();
  const months = Array.isArray(previousOutputData?.dates) ? previousOutputData.dates : [];
  const values = Array.isArray(previousOutputData?.values?.[assetId]) ? previousOutputData.values[assetId] : [];

  months.forEach((month, index) => {
    const rawValue = values[index];
    if (rawValue === null || rawValue === undefined || rawValue === "") return;
    const value = Number(rawValue);
    if (normalizeMonthToken(month) && isFiniteNumber(value)) {
      monthValueMap.set(month, value);
    }
  });

  return monthValueMap;
}

function buildOhlcMapFromPreviousOutput(previousOutputData, assetId) {
  const monthOhlcMap = new Map();
  const months = Array.isArray(previousOutputData?.dates) ? previousOutputData.dates : [];
  const tuples = Array.isArray(previousOutputData?.ohlcValues?.[assetId]) ? previousOutputData.ohlcValues[assetId] : [];

  months.forEach((month, index) => {
    const tuple = Array.isArray(tuples[index]) ? tuples[index] : null;
    if (normalizeMonthToken(month) && Array.isArray(tuple) && tuple.length >= 4) {
      const normalizedTuple = buildOhlcTuple(tuple[0], tuple[1], tuple[2], tuple[3], 6);
      if (normalizedTuple) {
        monthOhlcMap.set(month, normalizedTuple);
      }
    }
  });

  return monthOhlcMap;
}

export function buildAssetPartFromPreviousOutput(previousOutputData, assetMeta) {
  const seriesMap = buildSeriesMapFromPreviousOutput(previousOutputData, assetMeta.id);
  const ohlcMap = buildOhlcMapFromPreviousOutput(previousOutputData, assetMeta.id);
  if (seriesMap.size === 0 && ohlcMap.size === 0) {
    throw new Error(`No cached data available for ${assetMeta.id}`);
  }

  return {
    asset: {
      id: assetMeta.id,
      name: assetMeta.name,
      legendName: assetMeta.legendName,
      categoryKey: assetMeta.categoryKey,
      categoryLabel: assetMeta.categoryLabel,
      subgroupKey: assetMeta.subgroupKey || assetMeta.categoryKey,
      subgroupLabel: assetMeta.subgroupLabel || assetMeta.categoryLabel,
      source: assetMeta.source || "缓存回退",
      unit: assetMeta.unit || "指数",
    },
    seriesMap,
    ohlcMap,
  };
}

export function buildCachedAssetGroupFromPreviousOutput(previousOutputData, categoryKeys) {
  const categorySet = new Set(categoryKeys);
  const cachedAssets = Array.isArray(previousOutputData?.assets) ? previousOutputData.assets : [];
  const assets = cachedAssets
    .filter((asset) => asset && categorySet.has(asset.categoryKey))
    .map((asset) => ({ ...asset }));
  if (assets.length === 0) {
    throw new Error(`No cached assets available for ${[...categorySet].join(", ")}`);
  }

  const sourceSeriesByAssetId = new Map();
  for (const asset of assets) {
    sourceSeriesByAssetId.set(asset.id, buildSeriesMapFromPreviousOutput(previousOutputData, asset.id));
  }

  return { assets, sourceSeriesByAssetId };
}

function findCachedAssetMeta(previousOutputData, assetId) {
  const assets = Array.isArray(previousOutputData?.assets) ? previousOutputData.assets : [];
  return assets.find((asset) => asset?.id === assetId) || null;
}

export function withCachedAssetFallback(previousOutputData, assetMeta, buildPrimaryPart) {
  return Promise.resolve()
    .then(buildPrimaryPart)
    .then((part) => {
      if (!part?.seriesMap?.size) throw new Error(`No valid prices for ${assetMeta.id}`);
      return part;
    })
    .catch((error) => {
      if (!previousOutputData) throw error;
      // eslint-disable-next-line no-console
      console.warn(`[fallback] ${assetMeta.id}: ${error.message}`);
      return buildAssetPartFromPreviousOutput(
        previousOutputData,
        findCachedAssetMeta(previousOutputData, assetMeta.id) || assetMeta,
      );
    });
}

async function supplementMetalPartWithStatMuse(part, metalKey, year) {
  const target = STATMUSE_METAL_SUPPLEMENT_TARGETS[metalKey];
  if (!target) return { part, sourceUrl: "", appendedMonths: [] };

  const sourceUrl = target.urlForYear(year);
  try {
    const htmlText = await fetchText(sourceUrl);
    const supplementalSeriesMap = parseStatMuseMonthlyMetalHtml(htmlText);
    const appendedMonths = appendSupplementalMonthsAfterLatest(part.seriesMap, supplementalSeriesMap);
    if (appendedMonths.length > 0) {
      part.asset.source = `${part.asset.source} + StatMuse（月度补充）`;
    }
    return { part, sourceUrl, appendedMonths };
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn(`[supplement] ${part.asset.id}: ${error.message}`);
    return { part, sourceUrl, appendedMonths: [] };
  }
}

function resolveEquitySourceUrl(target) {
  if (target.url) return target.url;
  if (target.parser === "yahoo" && target.symbol) {
    return `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      target.symbol,
    )}?period1=1136073600&period2=253402300799&interval=1d&events=history&includeAdjustedClose=true`;
  }
  if (target.parser === "fred" && target.seriesId) return caseShillerSeriesUrl(target.seriesId);
  return "";
}

function stripGeneratedAt(data) {
  if (!data || typeof data !== "object") return null;
  const cloned = { ...data };
  delete cloned.generatedAt;
  return cloned;
}

function resolveGeneratedAt(nextData, previousData) {
  const previousPayload = stripGeneratedAt(previousData);
  const nextPayload = stripGeneratedAt(nextData);
  if (!previousPayload || !nextPayload) {
    return new Date().toISOString();
  }
  if (JSON.stringify(previousPayload) === JSON.stringify(nextPayload)) {
    const previousGeneratedAt = String(previousData.generatedAt || "").trim();
    if (previousGeneratedAt) return previousGeneratedAt;
  }
  return new Date().toISOString();
}

function buildFontSubsetIfEnabled(rootDir) {
  if (String(process.env.SKIP_FONT_SUBSET || "").trim() === "1") {
    // eslint-disable-next-line no-console
    console.log("Skip font subset update (SKIP_FONT_SUBSET=1).");
    return;
  }
  const scriptPath = path.resolve(rootDir, "scripts", "build-font-subset.mjs");
  execFileSync(process.execPath, [scriptPath], { stdio: "inherit" });
}

function shouldRefreshMarketsOnly() {
  const flag = String(process.env.MULTI_ASSET_MARKET_ONLY || "").trim().toLowerCase();
  const scope = String(process.env.MULTI_ASSET_REFRESH_SCOPE || "").trim().toLowerCase();
  return flag === "1" || flag === "true" || scope === "markets" || scope === "market-only";
}

function writeDataset(outputJsPath, outputJsonPath, data) {
  const json = JSON.stringify(data, null, 2);
  fs.writeFileSync(outputJsonPath, `${json}\n`, "utf8");
  fs.writeFileSync(outputJsPath, `window.${WINDOW_VAR_NAME} = ${json};\n`, "utf8");
}

// The monthly publication can arrive after the market-only job has cached housing.
// Keep the shared market timeline and all other observations intact.
export function syncNbsSnapshot(rootDir) {
  const outputJsPath = path.join(rootDir, DEFAULT_OUTPUT_FILENAME);
  const outputJsonPath = outputJsPath.replace(/\.js$/, ".json");
  const cached = readJsonIfExists(outputJsonPath);
  const nbs = readJsonIfExists(path.join(rootDir, "house-price-data-nbs-70.json"));
  const { sourceSeriesByAssetId } = buildChinaHousingAssets({}, nbs);
  const data = structuredClone(cached);
  const assets = data.assets.filter((asset) => asset.chinaSourceKey === "nbs70");
  if (sourceSeriesByAssetId.size !== 70 || new Set(assets.map(asset => asset.id)).size !== 70) {
    throw new Error("Expected 70 NBS cities in both snapshots.");
  }
  if (!data.dates.includes(nbs.dates.at(-1))) {
    throw new Error("Latest NBS month is outside the multi-asset timeline.");
  }
  for (const asset of assets) {
    const source = sourceSeriesByAssetId.get(asset.id);
    const previous = data.values[asset.id];
    if (!source?.has(nbs.dates.at(-1)) || previous.length !== data.dates.length ||
        previous.some((value, i) => value !== null && !source.has(data.dates[i]))) {
      throw new Error(`Incomplete NBS series for ${asset.id}`);
    }
    const series = data.dates.map(month => toRoundedNumber(source.get(month), 6));
    data.values[asset.id] = series;
    asset.availableRange = buildAvailableRange(series, data.dates);
  }
  if (JSON.stringify(data) === JSON.stringify(cached)) return false;
  data.generatedAt = new Date().toISOString();
  writeDataset(outputJsPath, outputJsonPath, data);
  return true;
}

async function main() {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const rootDir = path.resolve(__dirname, "..");
  if (process.argv[2] === "--sync-nbs") {
    console.log(syncNbsSnapshot(rootDir) ? "Updated NBS housing assets." : "NBS housing assets already current.");
    return;
  }

  const outputPathArg = process.argv[2] || path.resolve(rootDir, DEFAULT_OUTPUT_FILENAME);
  const outputJsPath = path.isAbsolute(outputPathArg)
    ? outputPathArg
    : path.resolve(process.cwd(), outputPathArg);
  const outputJsonPath = outputJsPath.replace(/\.js$/i, ".json");
  const previousOutputData = readJsonIfExists(outputJsonPath);

  const startMonth = normalizeMonthToken(process.env.MULTI_ASSET_START_MONTH) || DEFAULT_START_MONTH;
  const nowMonth = currentMonthUtc();
  const marketOnlyRefresh = shouldRefreshMarketsOnly();

  let nonMarketPart = null;
  let centalineData = null;
  let nbsData = null;
  let caseShillerCsvBySeriesId = null;
  if (marketOnlyRefresh) {
    if (!previousOutputData) {
      throw new Error("MULTI_ASSET_MARKET_ONLY requires an existing multi-asset-data.json cache");
    }
    // eslint-disable-next-line no-console
    console.log("Loading cached non-market asset groups...");
    nonMarketPart = buildCachedAssetGroupFromPreviousOutput(previousOutputData, [
      "cn_housing",
      "us_housing",
    ]);
  } else {
    // eslint-disable-next-line no-console
    console.log("Loading local China housing sources...");
    centalineData = loadWindowData(path.resolve(rootDir, "house-price-data.js"), "HOUSE_PRICE_SOURCE_DATA");
    nbsData = loadWindowData(path.resolve(rootDir, "house-price-data-nbs-70.js"), "HOUSE_PRICE_SOURCE_DATA_NBS_70");

    // eslint-disable-next-line no-console
    console.log("Fetching Case-Shiller city data...");
    caseShillerCsvBySeriesId = await loadCaseShillerCsvBySeriesId(previousOutputData);
  }

  // eslint-disable-next-line no-console
  console.log("Fetching metals data...");
  const goldBasePart = await withCachedAssetFallback(
    previousOutputData,
    {
      id: "metal_gold_spot_usd",
      name: "贵金属·黄金现货（USD）",
      legendName: "黄金（USD）",
      categoryKey: "metals",
      categoryLabel: "贵金属",
      subgroupKey: "metals",
      subgroupLabel: "贵金属",
      source: "Stooq",
      unit: "美元",
    },
    async () => {
      const goldCsv = await fetchText(STOOQ_SERIES_URLS.gold);
      return buildStooqAsset(
        "metal_gold_spot_usd",
        "贵金属·黄金现货（USD）",
        "黄金（USD）",
        "metals",
        "贵金属",
        "Stooq",
        goldCsv,
      );
    },
  );
  const silverBasePart = await withCachedAssetFallback(
    previousOutputData,
    {
      id: "metal_silver_spot_usd",
      name: "贵金属·白银现货（USD）",
      legendName: "白银（USD）",
      categoryKey: "metals",
      categoryLabel: "贵金属",
      subgroupKey: "metals",
      subgroupLabel: "贵金属",
      source: "Stooq",
      unit: "美元",
    },
    async () => {
      const silverCsv = await fetchText(STOOQ_SERIES_URLS.silver);
      return buildStooqAsset(
        "metal_silver_spot_usd",
        "贵金属·白银现货（USD）",
        "白银（USD）",
        "metals",
        "贵金属",
        "Stooq",
        silverCsv,
      );
    },
  );
  const supplementYear = new Date().getUTCFullYear();
  const goldSupplement = await supplementMetalPartWithStatMuse(goldBasePart, "gold", supplementYear);
  const silverSupplement = await supplementMetalPartWithStatMuse(silverBasePart, "silver", supplementYear);
  const goldPart = goldSupplement.part;
  const silverPart = silverSupplement.part;

  // eslint-disable-next-line no-console
  console.log("Fetching equities data...");
  const equityPartList = [];
  for (const target of EQUITY_TARGETS) {
    const sourceUrl = resolveEquitySourceUrl(target);
    if (!sourceUrl) continue;
    if (target.parser === "stooq") {
      const part = await withCachedAssetFallback(
        previousOutputData,
        {
          id: target.id,
          name: target.name,
          legendName: target.legendName,
          categoryKey: "equities",
          categoryLabel: "权益类资产",
          subgroupKey: "equities",
          subgroupLabel: "权益类资产",
          source: target.source || "Stooq",
          unit: "指数",
        },
        async () => {
          const csvText = await fetchText(sourceUrl);
          return buildStooqAsset(
            target.id,
            target.name,
            target.legendName,
            "equities",
            "权益类资产",
            target.source || "Stooq",
            csvText,
          );
        },
      );
      part.asset.unit = "指数";
      equityPartList.push(part);
      continue;
    }
    if (target.parser === "fred") {
      const part = await withCachedAssetFallback(
        previousOutputData,
        {
          id: target.id,
          name: target.name,
          legendName: target.legendName,
          categoryKey: "equities",
          categoryLabel: "权益类资产",
          subgroupKey: "equities",
          subgroupLabel: "权益类资产",
          source: target.source || `FRED（${target.seriesId}）`,
          unit: "指数",
        },
        async () => {
          const csvText = await fetchText(sourceUrl);
          return buildEquityAssetFromFred(target, csvText);
        },
      );
      equityPartList.push(part);
      continue;
    }
    if (target.parser === "yahoo") {
      const part = await withCachedAssetFallback(
        previousOutputData,
        {
          id: target.id,
          name: target.name,
          legendName: target.legendName,
          categoryKey: "equities",
          categoryLabel: "权益类资产",
          subgroupKey: "equities",
          subgroupLabel: "权益类资产",
          source: target.source || `Yahoo Finance（${target.symbol || target.id}）`,
          unit: target.unit || "指数",
        },
        async () => {
          const jsonText = await fetchText(sourceUrl);
          return buildEquityAssetFromYahooFinance(target, jsonText);
        },
      );
      equityPartList.push(part);
      continue;
    }
    if (target.parser === "eastmoney") {
      const part = await withCachedAssetFallback(
        previousOutputData,
        {
          id: target.id,
          name: target.name,
          legendName: target.legendName,
          categoryKey: "equities",
          categoryLabel: "权益类资产",
          subgroupKey: "equities",
          subgroupLabel: "权益类资产",
          source: target.source || "东方财富",
          unit: "指数",
        },
        async () => {
          const jsonText = await fetchText(sourceUrl);
          return buildEquityAssetFromEastmoney(target, jsonText);
        },
      );
      equityPartList.push(part);
    }
  }

  const chinaPart = marketOnlyRefresh ? null : buildChinaHousingAssets(centalineData, nbsData);
  const usPart = marketOnlyRefresh ? null : buildCaseShillerAssets(caseShillerCsvBySeriesId, previousOutputData);

  const assets = [
    ...(marketOnlyRefresh ? nonMarketPart.assets : [...chinaPart.assets, ...usPart.assets]),
    goldPart.asset,
    silverPart.asset,
    ...equityPartList.map((item) => item.asset),
  ];

  const sourceSeriesByAssetId = mergeSeriesMaps([
    ...(marketOnlyRefresh
      ? nonMarketPart.sourceSeriesByAssetId.entries()
      : [
          ...chinaPart.sourceSeriesByAssetId.entries(),
          ...usPart.sourceSeriesByAssetId.entries(),
        ]),
    [goldPart.asset.id, goldPart.seriesMap],
    [silverPart.asset.id, silverPart.seriesMap],
    ...equityPartList.map((item) => [item.asset.id, item.seriesMap]),
  ]);
  const sourceOhlcByAssetId = mergeSeriesMaps(
    equityPartList
      .filter((item) => item.ohlcMap instanceof Map && item.ohlcMap.size > 0)
      .map((item) => [item.asset.id, item.ohlcMap]),
  );

  const latestMonthBySources = [
    marketOnlyRefresh ? previousOutputData?.dates?.[previousOutputData.dates.length - 1] || "" : "",
    centalineData?.dates?.[centalineData.dates.length - 1] || "",
    nbsData?.dates?.[nbsData.dates.length - 1] || "",
    getLatestMonthWithData(sourceSeriesByAssetId),
  ].filter(Boolean);

  let endMonth = startMonth;
  for (const month of latestMonthBySources) {
    if (!endMonth || month > endMonth) endMonth = month;
  }
  if (endMonth > nowMonth) endMonth = nowMonth;

  const months = enumerateMonths(startMonth, endMonth);
  const values = {};
  const ohlcValues = {};

  for (const asset of assets) {
    const sourceMap = sourceSeriesByAssetId.get(asset.id) || new Map();
    const series = months.map((month) => {
      const value = Number(sourceMap.get(month));
      return isFiniteNumber(value) ? toRoundedNumber(value, 6) : null;
    });
    const range = buildAvailableRange(series, months);
    asset.availableRange = range;
    values[asset.id] = series;

    const sourceOhlcMap = sourceOhlcByAssetId.get(asset.id);
    if (sourceOhlcMap instanceof Map && sourceOhlcMap.size > 0) {
      const ohlcSeries = months.map((month) => {
        const tuple = sourceOhlcMap.get(month);
        if (!Array.isArray(tuple) || tuple.length < 4) return null;
        return buildOhlcTuple(tuple[0], tuple[1], tuple[2], tuple[3], 6);
      });
      if (ohlcSeries.some((tuple) => Array.isArray(tuple))) {
        ohlcValues[asset.id] = ohlcSeries;
      }
    }
  }

  const categories = [
    {
      key: "cn_housing",
      label: "中国房产",
      description: "中原6城 + 统计局70城",
    },
    {
      key: "us_housing",
      label: "美国房产",
      description: "Case-Shiller 城市月度指数",
    },
    {
      key: "metals",
      label: "贵金属",
      description: "黄金、白银",
    },
    {
      key: "equities",
      label: "权益类资产",
      description: "标普500、纳斯达克100、沪深300、美股科技七巨头",
    },
  ];

  const outputData = {
    generatedAt: "",
    baseMonth: startMonth,
    dates: months,
    categories,
    assets,
    values,
    ohlcValues,
    sourceNotes: {
      china_centaline: "Wind / 中原研究中心（本地数据文件）",
      china_nbs: "国家统计局（本地链式数据文件）",
      us_housing: CASE_SHILLER_TARGETS.map((item) => caseShillerSeriesUrl(item.seriesId)),
      metals: [
        ...Object.values(STOOQ_SERIES_URLS),
        ...[goldSupplement.sourceUrl, silverSupplement.sourceUrl].filter(Boolean),
      ],
      equities: EQUITY_TARGETS.map((item) => resolveEquitySourceUrl(item)).filter(Boolean),
    },
  };

  outputData.generatedAt = resolveGeneratedAt(outputData, previousOutputData);

  writeDataset(outputJsPath, outputJsonPath, outputData);

  // eslint-disable-next-line no-console
  console.log(`Saved ${outputJsPath}`);
  // eslint-disable-next-line no-console
  console.log(`Saved ${outputJsonPath}`);
  // eslint-disable-next-line no-console
  console.log(`Months: ${months[0]} -> ${months[months.length - 1]} (${months.length})`);
  // eslint-disable-next-line no-console
  console.log(`Assets: ${assets.length}`);
  buildFontSubsetIfEnabled(rootDir);
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  main().catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exitCode = 1;
  });
}
