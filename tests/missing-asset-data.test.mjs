import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCaseShillerAssets,
  buildChinaHousingAssets,
  withCachedAssetFallback,
} from "../scripts/build-multi-asset-data.mjs";

test("missing housing observations never create a zero index or a 100% drawdown", () => {
  const local = buildChinaHousingAssets({
    dates: ["2026-01", "2026-02"],
    cities: [{ name: "香港", id: "hk" }],
    values: { hk: [110, null] },
  }, {});
  assert.deepEqual([...local.sourceSeriesByAssetId.get("cn_centaline_hk")], [["2026-01", 110]]);
  const csv = "observation_date,ATXRSA\n2026-01-01,245\n2026-02-01,\n";
  const remote = buildCaseShillerAssets(new Map([["ATXRSA", csv]]));
  assert.deepEqual([...remote.sourceSeriesByAssetId.get("us_cs_atxrsa")], [["2026-01", 245]]);
});

test("a successful HTTP response without any usable prices cannot erase the market cache", async () => {
  const previous = { dates: ["2026-01"], values: { sp500: [7000] } };
  const buildEmpty = () => ({ seriesMap: new Map(), ohlcMap: new Map() });
  const part = await withCachedAssetFallback(previous, { id: "sp500" }, buildEmpty);
  assert.deepEqual([...part.seriesMap], [["2026-01", 7000]]);
  await assert.rejects(withCachedAssetFallback(null, { id: "sp500" }, buildEmpty), /sp500/);
});
