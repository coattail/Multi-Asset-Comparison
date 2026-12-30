# Multi-Asset Dashboard · 多资产与房价可视化

[![Website](https://img.shields.io/website?url=https%3A%2F%2Fcoattail.github.io%2FMulti-Asset-Comparison%2F&up_message=online&down_message=offline)](https://coattail.github.io/Multi-Asset-Comparison/)
[![NBS Auto Update](https://github.com/coattail/Multi-Asset-Comparison/actions/workflows/auto-update-nbs-data.yml/badge.svg)](https://github.com/coattail/Multi-Asset-Comparison/actions/workflows/auto-update-nbs-data.yml)
[![Multi-Asset Auto Update](https://github.com/coattail/Multi-Asset-Comparison/actions/workflows/auto-update-multi-asset-data.yml/badge.svg)](https://github.com/coattail/Multi-Asset-Comparison/actions/workflows/auto-update-multi-asset-data.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D18-43853d?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/python-%3E%3D3.9-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Architecture](https://img.shields.io/badge/architecture-static%20site-blue)](https://github.com/coattail/Multi-Asset-Comparison)

一个面向研究与内容创作的**纯静态仪表盘**：  
支持中国房价双源对比 + 多资产统一时间轴观察，兼顾可读性、导出质量与长期维护。

- 在线主页：[房价主面板](https://coattail.github.io/Multi-Asset-Comparison/)
- 在线多资产页：[multi-assets.html](https://coattail.github.io/Multi-Asset-Comparison/multi-assets.html)
- English doc: [README.en.md](./README.en.md)

---

## ✨ 为什么值得用

- **双房价数据源**：中原 6 城 + 统计局 70 城
- **多资产统一观察**：中国房产、美国房产、贵金属、主要股指与美股科技七巨头
- **分析能力完整**：区间重定基、回撤分析、跨源比较、图内表格
- **生产可用导出**：标准 / 超清 PNG，导图时自动隐藏干扰控件
- **长期维护友好**：GitHub Actions 定时更新数据，静态部署即用

---

## 🧩 功能矩阵

| 模块 | 能力 | 入口 |
| --- | --- | --- |
| 中国房价主面板 | 双数据源切换、跨源对比、回撤分析 | `index.html` |
| 多资产面板 | 统一时间轴、不同资产同屏对比 | `multi-assets.html` |
| 图表交互 | 最多 7 条序列、时间滑块联动、主题切换 | 页面内控件 |
| 导出能力 | 标准 / 超清 PNG 导出 | 图表工具栏 |

---

### 房价图的累计跌幅与跌回月份

累计跌幅按所选区间内的峰值与最新有效值计算。回撤达到 10% 时可开启标注。跌回月份从该数据源的完整历史中查找，取峰前首次升至当前水平时最接近的月份，可能早于当前区间。无匹配或未达阈值时显示横线。环比、同比也按最新观测月查找上月和上年同月，缺值时显示横线。

“跌回”月份居中显示在水平虚线上，标注相撞时优先沿虚线错开。单城的累计跌幅标在竖向虚线旁。多城对比时，宽屏在曲线末端标示跌幅，窄屏在图下按行列出跌幅与跌回月份。遮挡曲线的汇总表会移至图下。导出 PNG 时保留当前布局。

## 🚀 30 秒本地启动

```bash
git clone https://github.com/coattail/Multi-Asset-Comparison.git
cd Multi-Asset-Comparison
python3 -m http.server 9013
```

浏览器访问：<http://127.0.0.1:9013>

> 请使用 `http://` 访问，避免 `file://` 带来的资源加载限制。

---

## 🔄 数据更新（常用命令）

### 1) 更新中原主数据（Excel）

```bash
node scripts/extract-house-price-data.mjs <excel-file.xlsx>
```

### 2) 更新统计局 70 城

```bash
node scripts/fetch-nbs-70city-secondhand.mjs
```

### 3) 更新多资产数据

```bash
node scripts/build-multi-asset-data.mjs
```

### 4) 手动重建字体子集（可选）

```bash
node scripts/build-font-subset.mjs
```

---

## ⚙️ 自动化更新（GitHub Actions）

- 统计局月更：`.github/workflows/auto-update-nbs-data.yml`（每月 6、15、20 日各检查一次）。校验通过后，使用 `node scripts/build-multi-asset-data.mjs --sync-nbs` 同步多资产页的 70 城数据，其他资产保持不变。
- 多资产日更：`.github/workflows/auto-update-multi-asset-data.yml`

两条流水线都会：

1. 拉取/构建最新数据
2. 自动重建 `STKaiti` 子集字体
3. 若文件变更则自动提交回仓库

---

## 🖥️ 本地每日自动更新（不依赖 GitHub）

当 GitHub Actions 暂时不可用时，可改用本地 `launchd`（macOS）每天自动跑一次数据更新。

默认行为：

- 每天本地时间 `07:40` 执行
- 顺序执行：
  1) `node scripts/build-multi-asset-data.mjs`
  2) `node scripts/fetch-nbs-70city-secondhand.mjs`
- 自动写入日志到 `.local-auto-update/`
- 仅更新本地文件，不会自动 `git push`

### 1) 安装（macOS）

```bash
chmod +x scripts/local-daily-update.sh scripts/install-local-daily-update-macos.sh scripts/uninstall-local-daily-update-macos.sh
./scripts/install-local-daily-update-macos.sh
```

若想改执行时间（示例：每天 06:20）：

```bash
UPDATE_HOUR=6 UPDATE_MINUTE=20 ./scripts/install-local-daily-update-macos.sh
```

### 2) 立即手动跑一次（验证）

```bash
launchctl kickstart -k gui/$(id -u)/com.multiassetdashboard.dailyupdate
```

### 3) 查看状态与日志

```bash
launchctl print gui/$(id -u)/com.multiassetdashboard.dailyupdate
tail -f .local-auto-update/launchd.stdout.log
tail -f .local-auto-update/logs/update-$(date +%Y%m%d).log
```

### 4) 卸载

```bash
./scripts/uninstall-local-daily-update-macos.sh
```

---

## ⚡ 性能设计

### 字体优化

- 原始字库：`fonts/STKaiti-full.woff2`
- 线上子集：`fonts/STKaiti-subset.woff2`
- 字符池：`fonts/STKaiti-subset-chars.txt`（随数据更新自动扩容）

### ECharts 回退链路

默认优先加载：

- `./vendor/echarts.min.js`

失败后自动回退：

1. `https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.min.js`
2. `https://cdn.bootcdn.net/ajax/libs/echarts/5.5.0/echarts.min.js`
3. `https://cdn.staticfile.org/echarts/5.5.0/echarts.min.js`

---

## 🛠️ 环境变量（高级）

### 字体子集

- `SKIP_FONT_SUBSET=1`：跳过自动子集构建
- `FONT_SUBSET_RESET=1`：从零重建字符池（不继承历史）

### NBS 构建

- `NBS_OUTPUT_MIN_MONTH=YYYY-MM`
- `NBS_OUTPUT_BASE_MONTH=YYYY-MM`
- `NBS_OUTPUT_MAX_MONTH=YYYY-MM`
- `NBS_SCAN_START_YEAR=YYYY`

### 多资产构建

- `MULTI_ASSET_START_MONTH=YYYY-MM`

---

## 📁 项目结构

```text
Multi-Asset-Dashboard/
├── index.html
├── multi-assets.html
├── style.css
├── app.js
├── housing-analysis.js
├── chart-summary-export.js
├── multi-assets.js
├── house-price-data.js
├── house-price-data-nbs-70.js
├── multi-asset-data.js
├── fonts/
├── vendor/
├── scripts/
└── .github/workflows/
```

---

## ❓ FAQ

### 页面一直“正在加载”？

- 确认通过 `http://` 访问而非 `file://`
- 确认 `house-price-data*.js` / `multi-asset-data.js` 存在且内容完整
- 确认 GitHub Pages 已同时发布 `vendor/echarts.min.js` 与 `fonts/STKaiti-subset.woff2`
- 若外网受限，优先保证本地 `vendor/echarts.min.js` 可访问

### 新增城市/资产后字体缺字？

- 重跑对应数据脚本（会自动触发字体子集扩容）
- 或手动运行：`node scripts/build-font-subset.mjs`

### 导出图与当前展示不一致？

- 先点击“一键生成”
- 导出结果遵循当前主题、区间、勾选项与分析开关

---

## 🤝 参与与反馈

- 建议/问题：欢迎提交 [Issues](https://github.com/coattail/Multi-Asset-Comparison/issues)
- 代码改进：欢迎发起 PR

---

## 📌 声明

- 数据使用需遵循来源平台条款与当地法规。
- 本项目用于研究与交流，不构成投资建议。
