# SKU Lint — 产品需求与技术架构规范文档 (PRD & Tech Spec v1.0)

| **文档属性**          | **内容**                                                     |
| --------------------- | ------------------------------------------------------------ |
| **项目代号 / 暂定名** | **ListingLint**（可选备选：`ShelfGuard` / `ShopImgQA`）      |
| **一句话定位**        | 面向跨境电商卖家的开源“商品图 ESLint”——100% 本地优先、隐私安全的多平台合规预检与 AI 生图防漂移视觉 QA 工具 |
| **核心交付形态**      | 托管免费 Web 工作台（主引流钩子）+ CLI 命令行 + MCP Server（开发者生态） |
| **商业模式边界**      | **Open-Core**：检测、可视化诊断、元数据写入与 BYOK AI 审计永久开源免费；云端一键无损修复、多平台合规套图生成与 Shopify 批量同步导流至商业版 |
| **文档版本与状态**    | `v1.0` / Draft for Implementation（2026-11）                 |

## 一、项目背景、目标与范围边界

### 1.1 市场痛点与立项依据

2025—2026 年欧美六大主流电商平台（Amazon、TikTok Shop、Walmart、Google Shopping/GMC、Etsy、Shopify）在商品图审核上呈现出**规范分叉加剧、机审前置化、AI 披露元数据强制化**三重收紧，同时 AI 生图引发的包装文字乱码、Logo 畸变与色差偏移正导致高频搜索抑制（Search Suppressed）与“货不对板”退货。现有免费合规检测工具（如 PixGT、Backgroundless）仅停留在浅层像素尺寸/白底判断，无法识别违规文字、AI 仿真人元数据漏标及 AI 生图漂移；而头部工具（如 Photoroom）将视觉质检锁在昂贵的 Enterprise 定制档位。

### 1.2 核心用户画像（Target Personas）

1. **欧美中小跨渠道卖家（Web 端主用户）**：在 Amazon / TikTok Shop / Shopify / Etsy 多平台铺货（10–300 SKU），不懂代码，怕图片隐私泄露，急需上架前快速排雷。
2. **跨境视觉代运营 / 独立站技术团队（CLI 端用户）**：管理数百至数千 SKU，需要将图片合规检查嵌入 CI/CD 或批量上架前处理脚本。
3. **AI 电商工作流开发者（MCP 端用户）**：使用 Claude、Cursor 或 AgentScope 构建自动化选品/上架 Agent，需要开箱即用的标准化图像合规质检 Tool。

### 1.3 明确的非目标（Non-Goals for V1）

为确保 3–7 天极速上线并维持接近 $0 的托管成本，V1 阶段**明确不做**以下内容：

- 不提供服务端图片存储、账号登录体系或任何云端 GPU 图像生成/修复接口；
- 不内置通用画布编辑器、滤镜或重型 AI 抠图模型（不替代 Photoshop/Photoroom）；
- 不在 V1 阶段接入收费的 Amazon SP-API（年费 $1,400+）或复杂的 OAuth 店铺同步；
- 不承诺“100% 零封店/零抑制担保”，明确将工具定位为**上架前预检与人工复核留痕辅助系统**。

## 二、核心功能需求规范（PRD）

系统包含 **2 大核心工作模式** 与 **4 层渐进式检测引擎**（`L1 像素硬规` → `L2 元数据透视` → `L1.5 端侧 MediaPipe ML` → `L3 可选 BYOK 云端 VLM`）。

### 2.1 模式一：多平台合规预检（Pre-Flight Check）

支持单图拖入，或一次拖入整个 SKU 文件夹（5–20 张图）并勾选目标平台（支持多选对比）及槽位类型（`Main 主图` / `Secondary 副图`）。

#### 2.1.1 L1 确定性像素与格式规则引擎（100% 本地免费，0 模型体积）

| **规则 ID**        | **检测项**         | **适用平台与槽位**                                 | **2026 判定标准与告警级别**                                  |
| ------------------ | ------------------ | -------------------------------------------------- | ------------------------------------------------------------ |
| `px_pure_white`    | 严格纯白底检测     | Amazon Main / TikTok Main / Walmart Silo           | 背景连通区域非 `RGB(255,255,255)` 像素占比 > 0.5% 报 `ERROR`（精准揪出肉眼难辨的 `RGB(254,254,254)` 与浅灰底） |
| `px_fill_ratio`    | 主体画面占比       | Amazon Main / GMC                                  | 前景外接矩形最长边占比 `< 85%`（Amazon）或 `< 75%`（GMC）报 `WARNING` / `ERROR` |
| `px_edge_touch`    | 触边阴影与安全白边 | Amazon Main（1px 边框）  Walmart Silo（2.5% 边距） | 检测外圈 1px（Amazon）或四周 2.5% 边缘带（Walmart）存在非纯白像素即报 `ERROR`（拦截阴影溢出导致的搜索抑制） |
| `px_cutout_halo`   | 抠图边缘灰边光晕   | Amazon Main / Walmart                              | 前景 Mask 外扩 3–5px 环带内，浅灰低饱和杂色像素（RGB 200–253）占比超阈值报 `WARNING` |
| `fmt_resolution`   | 分辨率与比例校验   | 全平台                                             | • Amazon：`<500px` `ERROR`，`<1000px` `WARNING`（无缩放），`<1600px` `INFO`  • **GMC 2027 专项预警**：`<500×500px` 报 `ERROR` 并高亮提示“2027年1月31日强制新规拒审”  • TikTok US/UK：`<600px` / `<800px` `ERROR`，非 1:1 提示  • Etsy：`<635px` `ERROR`（降权），`<2000px` `WARNING` |
| `fmt_filesize`     | 单图体积与格式     | 全平台                                             | • Walmart / TikTok：`>5MB` 报 `ERROR`  • GMC：`>16MB` 或 `>64MP` 报 `ERROR`  • Etsy：透明通道 PNG 或动图 GIF 报 `ERROR`；建议 `≤1MB` |
| `fmt_colorspace`   | 色域与命名规范     | Amazon / Walmart / Etsy                            | 解析 ICC Profile，检测为 `CMYK` 或非 `sRGB` 报 `ERROR`；Amazon 批量模式校验 `ASIN.MAIN.jpg` 命名规范 |
| `set_completeness` | SKU 套图完整性     | TikTok Shop / Etsy                                 | TikTok 单 SKU 图片总数 `< 5` 张报 `ERROR`（锁死 Fair 降权档）；Etsy 提醒保留至少 1 张未 AI 编辑的实拍原图 |

#### 2.1.2 L2 元数据透视与免费本地修复（100% 本地免费）

- **XMP 披露读取（Amazon 2026-07-23 新规）**：解析 `dc:subject`，检测是否存在 `contains-synthetic-performer` 标签。
- **IPTC 披露读取（GMC / Shopify 规范）**：解析 `DigitalSourceType`，核查 `compositeSynthetic` 或 `trainedAlgorithmicMedia` 是否被 CDN 剥离。
- **免费一键本地写入（高转化甜点功能）**：提供免上传浏览器本地工具，勾选“包含逼真 AI 人物”或“AI 合成背景”后，直接将标准 XMP/IPTC 元数据注入图片二进制段并导出：
  1. 注入后的无损合规图片；
  2. **合规审计存证 JSON（Compliance Receipt）**：包含原图 SHA-256 哈希、写入时间戳、注入字段明细与规则核验快照（解决 Amazon 上传后擦除 XMP 导致卖家无法自证的痛点）。

#### 2.1.3 L1.5 端侧轻量 ML 引擎（`@mediapipe/tasks-vision`，按需懒加载，100% 本地免费）

无需用户配置 API Key，直接赋予免费版语义级初筛能力：

- **`Face Detector` + `Hand Landmarker` 联动 XMP**：本地检出画面含人脸或手部，且 L2 未发现 `contains-synthetic-performer` 时，自动弹出 `WARNING`：“检测到人物/手部元素，若为 AI 仿真生成，须按 Amazon 2026 新规写入 XMP 披露标签（点击免费写入）”。
- **`Image Embedder`（MobileNet-V3 Small, 4.1 MB）多图防重复**：在 TikTok 批量模式下计算套图间 1024 维余弦相似度；任意两张图相似度 `> 0.90` 报 `WARNING`（疑似同角度换滤镜凑数，无法满足 5 图不同角度要求）。
- **`Pose Landmarker` 动态裁切安全监测**：在 Etsy 首图模拟 1:1、4:3、3:4、5:4 四种动态裁切框时，自动判定人物头部关键点是否落在安全区外；辅助检测 Amazon 成人服饰主图模特姿态截断。

#### 2.1.4 L3 可选 BYOK 云端 VLM 语义审计（用户自填 API Key）

右上角提供 `BYOK API Settings`，兼容所有 OpenAI Chat Completions 格式接口（OpenAI / Google Gemini / DeepSeek / OpenRouter / 本地 Ollama），Key 仅存储于浏览器 `localStorage`，直连模型厂商端点，不经过项目方服务器。开启后检测以下高危项：

1. **违规文字/角标/水印检测**：精准拦截 Amazon 主图文字、GMC 促销叠加（Promotional Overlay）以及 **TikTok Shop 全 9 张图禁字**。
2. **品类与构图红线**：识别 Amazon 服饰假人模特/衣架、拼图（Collage）及违规徽章。
3. **非随附道具提示（Human-in-the-Loop）**：标记画面中疑似装饰性非随附道具，生成人工确认勾选框，不强行误杀。

### 2.2 模式二：AI 生图“防漂移”对比模式（AI Fidelity / Drift Diff）

面向使用 Photoroom、Midjourney、Flux、Nano Banana 生成商品图的卖家，解决“货不对板”退货与包装乱码痛点：

- **输入**：左侧拖入 `Original Real Photo（实拍原图）`，右侧拖入 `AI-Generated Photo（AI 成图）`。
- **免 API 层（MediaPipe + 像素算子）**：
  - 使用 **`Interactive Segmenter` (`MagicTouch`, 32 MB)** 允许用户分别在左右两图点击一下商品主体，生成跨背景精准前景 Mask；
  - 对齐两张前景 Mask，计算主色调 **CIEDE2000 色差（$\Delta E_{00}$）**（$\Delta E_{00} > 5$ 标黄预警，$> 10$ 标红提示明显偏色），并用 `Image Embedder` 计算结构粗相似度。
- **BYOK VLM 层**：同时将双图缩放至 `1024px` 送入 VLM，强制输出**包装文字逐字 Diff**（高亮拼写错误、扭曲字母、错误容量数字）、Logo 保真度评估及“是否凭空增删配件/改变比例”清单。

### 2.3 工作台交互与视觉钩子设计（UI/UX Spec）

工作台采用左右分栏（左侧 60% 交互式视觉画布，右侧 40% 结构化体检报告与转化入口）：

- **核心视觉叠加层开关（Visual Overlays）**：
  - `[✓] Pure White Heatmap`：将背景连通区域中所有 `RGB != (255,255,255)` 的像素高亮渲染为荧光品红色（`#FF007F`, 50% 透明度），实现“肉眼纯白但机器判黑”的一秒破案效果；
  - `[✓] 85% Fill & Safe Margin`：虚线标出前景 Bounding Box、实时占比数值及 Walmart 2.5% 红线安全带；
  - `[ ] Halo Magnifier`：悬停 4 倍放大镜查看边缘灰边像素的实时 RGB 数值；
  - `[ ] Etsy Dynamic Crop`：一键切换 1:1 / 4:3 / 3:4 / 5:4 裁切遮罩，高亮被切到的头部/主体越界区。
- **Open-Core 商业化引流埋点（3 个高意图位）**：
  1. **Error 项旁内联按钮**：每条高危报错右侧放置 `Auto-Fix with AI →`，点击弹出商业版早鸟预约 / Concierge 表单（“锁定实拍原貌，30 秒一键输出 6 平台合规套图 + 视觉 QA，$49/月早鸟或免费试跑 3 个 SKU”）；
  2. **批量顶栏横幅**：拖入 ≥5 张图时展示“拥有 50+ SKU？预约 Shopify 店铺一键全量合规巡检”；
  3. **导出弹窗**：下载免费合规报告或 XMP 注入图时附带轻量产品链接与 GitHub Star 引导。

## 三、技术架构与核心工程设计（Tech Spec）

### 3.1 技术栈与 Monorepo 架构

采用 **pnpm + Turborepo** 管理 TypeScript Monorepo，确保“一套检测内核，三种出口（Web / CLI / MCP）”零重复逻辑：

Plaintext

```
listing-lint/
├── rules/                           # 社区可提 PR 维护的 2026 各平台声明式规则 JSON & 政策依据 MD
│   ├── amazon.json
│   ├── tiktok-shop.json
│   ├── walmart.json
│   ├── gmc.json
│   └── etsy.json
├── packages/
│   ├── core/                        # 纯 TS 检测内核（无 DOM 强绑定，兼容浏览器与 Node.js）
│   │   ├── src/
│   │   │   ├── rules/               # 规则加载与校验编排器
│   │   │   ├── l1-pixel/            # BFS 纯白热力图、BoundingBox、触边、光晕、CIEDE2000
│   │   │   ├── l2-metadata/         # exifr 解析 + XMP/IPTC 读写 + 存证 JSON 生成
│   │   │   ├── l15-ml/              # MediaPipe Vision 适配器（仅接口与 Web Worker 封装）
│   │   │   ├── l3-vlm/              # OpenAI 兼容 BYOK 客户端与 Structured Output Prompt
│   │   │   └── types.ts             # 全局统一 Schema 定义
│   ├── cli/                         # 命令行工具：npx sku-lint ./sku-dir --platform amazon,tiktok
│   └── mcp-server/                  # 标准 MCP Server（供 Claude/Cursor/AgentScope 直接调用）
├── apps/
│   └── web/                         # Next.js (App Router) + Tailwind CSS + shadcn/ui
│       ├── src/workers/             # 独立 Web Worker（运行 Canvas 像素分析 + MediaPipe WASM）
│       └── public/samples/          # 内置 3 张典型违规示例图（零门槛一键试玩）
└── docs/
    └── SPEC.md                      # 本规范文档
```

**基础设施零成本选型**：

- **Web 托管**：Vercel（静态与边缘渲染，欧美节点秒开）；
- **MediaPipe WASM & `.task` 模型托管**：Cloudflare R2（免出站流量费 + 强缓存，避免 Google CDN 在部分网络环境波动）；
- **留资与埋点**：Supabase（仅存 Waitlist 邮箱与匿名功能点击事件，**绝不存任何用户图片**）+ Plausible / PostHog。

### 3.2 四层混合检测数据流

Plaintext

```
用户拖入图片 (File/Blob)
   │
   ├─► [主线程] 读取图像尺寸/大小 + 缩放至 1024px 预览图
   │
   ├─► [Web Worker - L1 像素引擎 (<50ms)]
   │     └─ 四角 BFS Flood Fill (容差 235) → 提取背景 Mask & 前景 Mask
   │        ├─ 背景 Mask 非 RGB(255,255,255) → 生成荧光红 Heatmap ImageData
   │        ├─ 前景 Mask → 计算 BoundingBox (85% 占比) & 外扩 3px 环带 (Halo)
   │        └─ 外围 1px / 2.5% 边框扫描 → 触边阴影检测
   │
   ├─► [Web Worker - L2 元数据引擎 (<10ms)]
   │     └─ exifr 解析 ICC (sRGB/CMYK) + XMP (contains-synthetic-performer) + IPTC
   │
   ├─► [Web Worker - L1.5 MediaPipe 引擎 (按需懒加载, runningMode: "IMAGE")]
   │     ├─ 单图含 Amazon 规则 → 加载 FaceDetector + HandLandmarker → 联动 L2 告警
   │     ├─ 批量 ≥2 图 → 加载 ImageEmbedder (4.1MB) → 矩阵余弦相似度 (>0.90 告警)
   │     └─ AI Drift Diff 模式 → 加载 MagicTouch (32MB) → 点击取 Mask → 计算 CIEDE2000
   │
   └─► [可选 - L3 BYOK VLM (仅当用户配置 API Key 且主动点击运行)]
         └─ 压缩为 1024px JPEG (q=0.8) → 前端直连用户指定 Endpoint → 返回强类型 JSON
```

### 3.3 核心 TypeScript 数据结构定义

TypeScript

```
export type PlatformId = 'amazon' | 'tiktok_shop' | 'walmart' | 'gmc' | 'etsy';
export type SlotType = 'main' | 'secondary';
export type Severity = 'error' | 'warning' | 'info' | 'pass';
export type EngineLayer = 'L1_PIXEL' | 'L2_METADATA' | 'L15_MEDIAPIPE' | 'L3_BYOK_VLM';

export interface AuditIssue {
  ruleId: string;
  platform: PlatformId;
  layer: EngineLayer;
  severity: Severity;
  title: string;
  message: string;
  measuredValue?: string | number;
  expectedValue?: string | number;
  overlayType?: 'white_heatmap' | 'bbox_fill' | 'safe_margin' | 'crop_frame' | 'region_box';
  boundingBox?: [number, number, number, number]; // [x, y, w, h] normalized 0-1
  fixAction?: {
    type: 'local_metadata_inject' | 'commercial_autofix_cta';
    label: string;
  };
  requiresHumanCheck?: boolean; // Human-in-the-Loop 勾选标记
}

export interface ImageAuditReport {
  fileName: string;
  sha256: string;
  dimensions: { width: number; height: number; fileSizeBytes: number; format: string; colorSpace: string };
  score: number; // 0 - 100
  overallStatus: 'pass' | 'warning' | 'high_risk_suppression';
  issues: AuditIssue[];
  metadata: {
    hasAmazonSyntheticXmp: boolean;
    iptcDigitalSourceType?: string;
  };
  metrics: {
    nonPureWhiteBgRatio?: number;
    subjectFillRatio?: number;
    haloPixelRatio?: number;
    hasPersonOrHand?: boolean;
  };
  timestamp: string;
}

export interface BYOKConfig {
  provider: 'openai' | 'gemini' | 'deepseek' | 'openrouter' | 'ollama' | 'custom';
  baseUrl: string;
  apiKey: string; // 仅存浏览器 localStorage
  model: string;  // 默认推荐 gemini-2.5-flash-lite / gpt-4o-mini
}
```

### 3.4 L3 BYOK VLM 强制结构化输出 Schema

JSON

```
{
  "has_promotional_text": true,
  "detected_texts": ["50% OFF", "FREE SHIPPING"],
  "has_watermark_or_badge": false,
  "has_photorealistic_person_or_hand": true,
  "has_mannequin_or_hanger": false,
  "is_collage": false,
  "suspected_unincluded_props": [
    { "item": "decorative ceramic vase on right", "confidence": 0.82 }
  ],
  "drift_diff": {
    "packaging_text_errors": [
      { "original": "250ml", "generated": "250mI", "severity": "error" }
    ],
    "logo_distortion_detected": false,
    "hallucinated_or_missing_parts": []
  }
}
```

### 3.5 MCP Server 暴露工具规范（`packages/mcp-server`）

为 AI Agent 提供两个原子化、易组合的标准 MCP Tool（采用 stdio / Streamable HTTP 传输）：

1. `lint_ecommerce_image`: 输入本地文件路径或 Base64 + `platforms: PlatformId[]` + `slot: SlotType`，返回标准 `ImageAuditReport` JSON（Node 端 L1 使用 `sharp` 替代浏览器 Canvas）。
2. `inject_ai_disclosure_metadata`: 输入图片路径 + 披露类型（`amazon_synthetic_performer` / `gmc_composite_synthetic`），输出写入元数据后的新文件路径及存证 JSON。

## 四、关键工程避坑、性能与合规约束

1. **MediaPipe Web 端性能避坑**：
   - 静态图分析必须显式设置 `runningMode: "IMAGE"`；
   - 全部推理与像素遍历必须运行在 **Web Worker** 中，严禁阻塞主线程渲染；
   - 严格执行**按需懒加载**：首屏仅加载 L1/L2（0 MB 模型开销），仅当触发人物检测、批量相似度或点击进入 `AI Drift Diff` Tab 时再从 Cloudflare R2 拉取对应 `.task` 文件，并在 UI 展示加载进度条；
   - 优先在主流桌面浏览器实测 CPU/SIMD 与 GPU Delegate 的首帧耗时，规避静态单图场景下 WebGL `glReadPixels` 纹理回读造成的反常延迟。
2. **明确隐私承诺与透明度声明**：
   - 网页顶部显著展示隐私徽章：**“100% Local Processing — Your product photos never leave your browser”**；
   - 在开源 README 与网页隐私说明中严谨注明：L1/L2/L1.5 图像数据完全停留在本地浏览器（MediaPipe WASM 在端侧执行，仅按 Google SDK 默认行为可能产生匿名遥测）；开启 L3 BYOK 时，缩放后的图片直接从用户浏览器发往用户自行指定的模型 API 厂商，不经由本项目任何中转服务器。
3. **诚实的 QA 能力边界（避免过度承诺）**：
   - 对于高反光金属/玻璃材质、透明液体、极微小成分表字号以及灯芯绒/针织等细密纹理，系统在 `AI Drift Diff` 报告底部固定展示免责提示，建议运营在 100% 缩放下执行人工终审；
   - 对“非随附道具”类语义告警，统一标记 `requiresHumanCheck: true`，以人工复核勾选框收口。

## 五、分阶段交付排期与市场验证红线

| **阶段**                     | **时间周期**    | **核心交付物（Deliverables）**                               | **验收与市场验证指标（Go / No-Go）**                         |
| ---------------------------- | --------------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| **Phase 1: V0.1 极速上线**   | Day 1 – Day 3   | • `apps/web` 上线 Vercel，覆盖 **Amazon + TikTok + GMC** L1 像素引擎与纯白热力图  • 完成 L2 `exifr` 读取 + 免费 XMP/IPTC 注入与存证 JSON 下载  • 接入 MediaPipe `Face/Hand` 联动 XMP 告警 + `ImageEmbedder` 批量防重复  • 预置 3 张典型违规示例图 + 埋好 `Auto-Fix with AI` 留资表单  • 录制 20 秒无声对比 GIF，发布 GitHub 仓库 | • L1 检测耗时 `<100ms`  • 零报错跑通 5 组真实电商测试图  • 发布至 `r/FulfillmentByAmazon`、`r/TikTokshop`、`r/shopify`、`r/ecommerce` 与 X |
| **Phase 2: V0.2 差异化深化** | Day 4 – Day 7   | • 补齐 **Walmart（2.5% 白边/5MB）** 与 **Etsy（动态裁切框）** 规则集  • 上线 **BYOK VLM 语义审计** 与 **模式二：AI Drift Diff**（含 `MagicTouch` 跨背景色差比对 + 包装文字 Diff）  • 发布 `packages/cli` (`npx listing-lint`) 与 `packages/mcp-server` | • 连续 7 天收集真实用户上传日志（仅匿名统计量）与 Reddit 评论反馈  • 完成至少 15 位欧美跨渠道卖家的 1 对 1 痛点访谈（用免费体检报告+手工白手套修复破冰） |
| **Phase 3: 商业化决策点**    | Day 10 – Day 14 | 根据真实数据决定是否启动闭源商业版（Shopify App + 云端多平台合规套图修复 Agent） | • **绿灯启动商业版**：访客中 `>25%` 主动上传 ≥3 张实拍图；获得 `≥5` 位卖家明确预付 $49–$129 早鸟月费（或 $99 单次 10 SKU 合规套图包）  • **黄灯/止损**：若仅停留在免费体检且 0 付费意愿，保留开源仓库持续积累 GitHub Star 作为简历资产，14 天内将同一套“结构差分 QA”底座切换至次优方向（如加州 AB 723 房产合规虚拟布置 QA） |

如果你准备直接进入 Day 1 开发，接下来我可以直接为你生成 **V0.1 开箱即用的初始化代码包**：包括 `rules/` 下五大平台的完整 JSON 规则表，以及 `packages/core` 中纯白热力图 BFS 算法 + 85% 主体占比 + MediaPipe Face/Hand 联动 XMP 的核心 TypeScript 实现。需要直接输出这部分代码吗？