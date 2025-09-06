# html2png.prd

**版本**: v0.1 (MVP)

**负责人**:
- 产品/技术对接：Toby（需求方）
- 研发落地：Claude Code（执行）

**目标上线平台**: Windows / macOS（优先），Linux（可选）

---

## 0. 刺痛式结论（TL;DR）
- 你要的是**稳定可控的像素级还原**，而不是“网页截图碰运气”。
- 纯前端 `html2canvas` 一类方案全是坑（跨域、字体、阴影、滤镜、视频、WebGL、CSP），**直接排除**。
- 正解：**Electron + Chromium 渲染内核 + Playwright 截图管线**，离线可用、可精细控制、可扩展批量/CLI/水印。
- MVP 聚焦 4 个硬指标：
  1) 支持**导入文件**与**粘贴源码**两种输入；
  2) 可预览且**所见即所得**；
  3) 可**指定分辨率/裁切区域/透明背景**，导出 PNG/JPEG；
  4) 对包含 **CDN 字体/Tailwind/Font Awesome** 的页面可成功渲染并导出（网络开关可控）。

---

## 1. 背景与问题
AI 生成的知识卡片以 HTML 形式存在，需要批量转换为 PNG/JPEG 便于分发（公众号首图、社媒分享、投放物料）。当前痛点：
- 在线截图服务不可控（隐私、速率、稳定性、排队）；
- 纯前端截图对跨域/字体/复杂 CSS 支持差；
- 无统一导出分辨率规范、无法预览校对；
- 后续希望叠加水印、批量、模板等能力。

**成功判据**：在离线/弱网环境下，稳定把 HTML 卡片**像素级**导出，支持指定尺寸与裁切区域，误差<1px（同倍率下）。

---

## 2. 目标与非目标
### 2.1 目标（MVP）
- 输入：
  - 模式 A：选择本地 HTML 文件（单个）并预览。
  - 模式 B：粘贴 HTML 源码并预览。
- 预览：内置 Chromium 真机渲染，禁用 Node 集成，支持缩放、切换视口、暗/亮背景板对比。
- 导出：PNG/JPEG；可配置宽×高、DPR（deviceScaleFactor）、背景透明（PNG）、JPEG 质量；可选**全屏/元素选择器/自动侦测最大卡片**三种裁切策略。
- 网络与字体：默认允许加载外部资源；可一键切换到“**离线强制模式**”（拦截外链、提示缺失资源），引导用户使用“资源内联”。
- 基础健壮性：等待 `window.onload`、`document.fonts.ready`、网络空闲（network idle）后再截图；最长等待超时可配置。

### 2.2 非目标（MVP 不做）
- 批量导出、目录递归、并发队列（列入 v1.1）。
- 水印/边框/叠加贴纸（列入 v1.1）。
- 在线分享/云同步。

---

## 3. 关键技术方案（强约束）
### 3.1 架构选择
- **桌面端**：**Electron**（主进程） + **React + Vite + TypeScript**（渲染进程 GUI）。
- **渲染与截图引擎**：**Playwright (Chromium)** 嵌入式控制；也可用 Electron `webContents.capturePage`，但 Playwright 对**等待策略、DPR、裁切**更灵活，后续易扩展到 **CLI/无头**。
- **资源内联器**（可选模块）：解析 HTML，将外链 CSS/字体/图片转 `data:` URL；用于“离线强制模式”。

**为何不是纯 Web？** 浏览器安全沙箱限制、跨源字体/图片、截图 API 不稳定，且难离线。

**为何不是 Puppeteer？** Playwright API 更一致、等待条件更强、Windows 环境稳定性更佳；后续若需多内核（WebKit/Firefox）也更方便。

### 3.2 运行模式
- **本地 GUI**：单文件/粘贴预览 → 配置 → 导出。
- **可选 CLI（v1.1）**：`html2png --in a.html --out out.png --w 1600 --h 900 --selector "#card" --dpr 2`。

---

## 4. 交互与流程（MVP）
1) **导入**
   - A. 选择文件（.html）；
   - B. 粘贴源码（带“保存为临时文件”复选框）。
2) **预览区**
   - 顶部工具条：缩放（25%~200%）、视口预设（1080×1920、1600×900、自定义）、背景（棋盘格/白/黑）、网络开关（在线/离线）。
   - 裁切策略：
     - `Full Page`：全页面截图；
     - `CSS Selector`：输入选择器，预览中高亮；
     - `Auto Detect`：按 Heuristics 自动选“**面积最大且接近目标宽高比**”的卡片节点（可手动改选）。
3) **导出设置**
   - 输出格式：PNG / JPEG（质量）；
   - 分辨率：宽、高（px），DPR（1/1.5/2/3）；
   - 背景：透明（仅 PNG）/不透明（颜色可选）。
   - 命名：`{title}_{yyyyMMdd_HHmmss}.{ext}`（支持模板变量）。
4) **导出**
   - 等待策略：`load`→`fonts.ready`→网络空闲（无请求 500ms）→`idleDelay`（默认 200ms）→截图；
   - 成功/失败提醒（带日志按钮）。

---

## 5. 详细需求（可实现与验收）
### 5.1 输入
- 支持拖拽/文件选择器；
- 粘贴模式支持清空与切换；
- 最近 5 次文件与 5 次粘贴记录（本地存储）；
- 允许设置**默认选择器**（如 `#app, .card, .info-card-wrapper`）。

**验收**：两种模式均能加载、渲染、滚动；报错信息明确（缺文件、编码异常、脚本报错）。

### 5.2 预览渲染
- 使用 **<webview>** / `BrowserView`（禁 Node 集成，开 `contextIsolation`）；
- 注入辅助脚本：
  - `document.fonts.ready` 探测；
  - 元素高亮与框选（`mousemove` + outline）；
  - Auto Detect：遍历可见节点，过滤 `display:none/visibility:hidden/opacity:0`，计算 `clientWidth×clientHeight`、与目标宽高比差值，选 Top-3 供用户点选。

**验收**：放大/缩小清晰；切换背景不影响页面；选择器高亮准确；自动侦测能命中常见卡片容器。

### 5.3 截图导出
- 使用 **Playwright** 启动无头 Chromium（与预览分离，避免 GUI 影响像素结果）；
- 设置：视口（width/height）、`deviceScaleFactor`、`omitBackground`；
- 裁切：
  - FullPage：`fullPage:true`；
  - Selector：先 `page.$(selector)` 获取 `boundingBox`，再 `clip`截图；
  - Auto：与预览逻辑一致，选择相同节点。
- 等待：
  - `page.waitForLoadState("load")`；
  - `page.evaluate(() => document.fonts.ready)`；
  - 网络空闲：监听请求计数，空闲≥500ms；
  - 额外静默延时 `idleDelay`。
- 输出：PNG/JPEG（质量 0–100）；透明背景（PNG）；
- 错误兜底：字体加载超时（给出替代提示）、选择器不存在、视口太小/太大（> 10k px 提示）。

**验收**：
- 1080×1080 / 1600×900 / 2160×3840 等常见尺寸导出成功；
- PNG 透明背景正确；
- JPEG 在 85 质量下无明显色带；
- 与预览对齐，无 1px 以上错位。

### 5.4 资源内联（可选，若启用）
- 解析 HTML，抓取 `<link rel="stylesheet">`、`@font-face src`、`<img src>`、`<script src>`，以 `data:` URL 内联；
- 对谷歌字体/Font Awesome 提供一键内联（下载后缓存到用户目录 `.html2png/cache`）。

**验收**：离线模式下图标/字体仍可见；网络请求数下降。

---

## 6. 非功能性要求
- 性能：单页渲染 + 导出在普通办公本（i5/16G）小于 2s（不含大网字库下载时间）。
- 资源占用：Chromium 进程池上限 2；任务串行，避免 OOM。
- 安全：预览禁用 Node；默认屏蔽 `file://` 跨读；CSP 注入 `sandbox allow-scripts allow-same-origin`。
- 隐私：所有处理本地化，不上传；日志仅本地。

---

## 7. 模块与目录结构（建议）
```
html2png/
  ├─ app/
  │   ├─ main/                # Electron 主进程
  │   │   ├─ main.ts
  │   │   ├─ ipc.ts           # IPC 通道定义
  │   │   └─ previewManager.ts
  │   ├─ renderer/            # React + Vite GUI
  │   │   ├─ App.tsx
  │   │   ├─ PreviewPane.tsx
  │   │   ├─ ExportPanel.tsx
  │   │   └─ store.ts
  │   └─ engine/              # Playwright 截图引擎
  │       ├─ engine.ts
  │       ├─ capture.ts
  │       └─ autodetect.ts
  ├─ assets/
  ├─ types/
  │   └─ options.d.ts
  └─ package.json
```

### 7.1 关键类型定义（TypeScript）
```ts
export type CropMode = 'full' | 'selector' | 'auto';

export interface ExportOptions {
  htmlPath?: string;       // 文件模式
  htmlString?: string;     // 粘贴模式
  width: number;           // 视口宽
  height: number;          // 视口高
  dpr: number;             // deviceScaleFactor
  format: 'png' | 'jpeg';
  quality?: number;        // jpeg 0-100
  background?: string | 'transparent';
  cropMode: CropMode;
  selector?: string;       // cropMode=selector
  idleDelayMs: number;     // 额外静默
  networkPolicy: 'online' | 'offline';
  timeoutMs: number;       // 总超时
  outPath: string;         // 输出路径
}
```

### 7.2 IPC 接口（示例）
- `preview:load({ htmlPath | htmlString, networkPolicy })` → 渲染器加载 & 回传可见区域信息/标题。
- `preview:queryNodeList({ heuristics })` → 返回候选节点 CSS 路径与 bbox。
- `export:run(ExportOptions)` → 返回文件路径或错误。

---

## 8. 测试用例（节选）
1. **外链字体**：引入 Google Fonts + Font Awesome；在线模式正确显示图标与字体；切离线显示 fallback。
2. **Tailwind CDN**：含 `backdrop-filter`、`aspect-ratio`、`clamp()` 等 CSS，截图与预览一致。
3. **透明背景**：白色文字+透明背景 PNG；导入到 PS 检查 alpha。
4. **选择器裁切**：提供 `#card`，仅导出该区域；修改选择器为空时报错清晰。
5. **极端尺寸**：10000×3000 提示风险；200×200 仍可导出。
6. **阻塞脚本**：页面 `setInterval` 动画存在，`idleDelay` 生效，图像无抖动。

---

## 9. 风险与对策
- **外链资源不可控**：
  - MVP 默认在线加载；提供**离线强制模式** + 资源内联器（可选）。
- **像素偏差**：不同缩放/字体回退引起；固定 DPR，等待 `document.fonts.ready`，必要时强制内联字体。
- **超长页面内存飙升**：限制 fullPage 最大尺寸，超限提示改用 selector/auto。
- **跨平台差异**：Windows 字体渲染与 macOS 不同；提供“字体替换清单”与可内联字体。

---

## 10. 路线图
- **v0.1（MVP）**：文件/粘贴导入、所见即所得预览、三种裁切、PNG/JPEG 导出、在线/离线切换、基本日志。
- **v1.1**：批量导出（队列/并发=1-2）、水印（角标/九宫格）、CLI、预设分辨率集（公众号/小红书/B站）。
- **v1.2**：资源内联器、导出配置模板、工程化插件（自定义后处理、加边框阴影、统一留白）。

---

## 11. 竞品与替代方案对比（简）
- **Puppeteer 脚本**：无 GUI，上手门槛对非技术用户较高；
- **在线截图站**：隐私/速率/费用不可控；
- **前端 canvas 渲染**：在字体/滤镜/跨域处频繁翻车；
- **Electron + Playwright（本方案）**：可控、稳定、易扩展。

---

## 12. 验收清单（硬性）
- [ ] 同一 HTML，在 1600×900 @2x 输出，预览与导出像素对齐（±1px）。
- [ ] CDN 字体页面可成功导出；离线模式给出明确缺字库提示。
- [ ] 三种裁切模式均可用；`selector` 高亮与导出区域一致。
- [ ] PNG 透明背景、JPEG 质量可调；输出命名符合模板；
- [ ] 错误可定位（文件路径、选择器、网络/字体、超时）。

---

## 13. 备注
- 适配常见卡片容器命名（`.info-card-wrapper`, `.card`, `.poster`, `#app`）。
- 对大多由 AI 生成、包含 Tailwind/Google Fonts/Font Awesome 的卡片页面进行专项用例验证。

