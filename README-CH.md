<div align="center">

# SKU-Lint

**开源免费的跨境商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台 —— 100% 本地浏览器运行。**

在商品图上架之前，一键排查并修复非纯白背景（`RGB 254`）、主体占比不足、安全边距违规、抠图灰边、人物/手部误入、AI 生图色差漂移以及缺失 AI 披露元数据等问题，避免 Listing 被平台机审拦截或降权。

[![License: MIT](https://img.shields.io/badge/License-MIT-111111?style=flat-square)](./LICENSE)
[![Local-First](https://img.shields.io/badge/Privacy-%E6%9C%AC%E5%9C%B0%E4%BC%98%E5%85%88-16a34a?style=flat-square)](#核心机制四层检测架构)
[![Languages](https://img.shields.io/badge/i18n-EN%20%7C%20%E4%B8%AD%E6%96%87-3f3f46?style=flat-square)](#核心功能)

[English](./README.md) · **简体中文**

[在线免费体验](https://www.sku-lint.cn) · [1080p 演示视频](./shots/zh/demo-showcase.mp4) · [核心功能](#核心功能) · [核心机制](#核心机制四层检测架构) · [支持平台](#支持平台与官方文档) · [快速开始](#快速开始)

<br />

[![SKULint 完整交互流程 Demo](./shots/zh/demo-walkthrough.gif)](./shots/zh/demo-showcase.mp4)

**[▶ 观看完整 1080p 高清演示视频 (MP4)](./shots/zh/demo-showcase.mp4)** · **[立即在线体验 →](https://www.sku-lint.cn)**

</div>

---

## 🎬 Demo 演示

上方动图展示了完整操作流程（点击可观看 [1080p 高清演示视频](./shots/zh/demo-showcase.mp4)），以下为最新界面各核心场景实拍截图：

| 01 · 五平台并行像素体检（`10 / 21 项通过`） | 一键合规修复（`10 / 21 → 14 / 21 项通过`） |
| :---: | :---: |
| ![SKULint 体检工作台 — 真实商品图检测](./shots/zh/workbench-preflight-light.png) | ![一键合规修复效果](./shots/zh/workbench-autofix.png) |
| *一次扫描 Amazon / TikTok Shop / Walmart / GMC / Etsy 五大平台规范；品红纯白热力图直观暴露 `RGB(254,254,254)` 假白底与 `4,092 px` 1px 触边裁切。* | *基于梯度感知连通域算法，自动将背景归一为纯白 `RGB(255,255,255)` 并保留商品细节，修复后即时复检并下载合规成品图。* |

| 无损 AI 披露元数据写入 & SHA-256 存证（L2） | 02 · AI 生图防漂移对比（实拍 vs AI 渲染） |
| :---: | :---: |
| ![无损 AI 披露元数据写入与存证](./shots/zh/workbench-disclosure.png) | ![AI 生图防漂移工作台](./shots/zh/workbench-drift-diff.png) |
| *本地二进制无损写入 Amazon XMP 与 IPTC `compositeSynthetic` 标签，零画质损耗并生成 SHA-256 合规存证回执。* | *双图对比测算 CIEDE2000（`ΔE00`）感知色差与结构相似度，支持可选 L3 包装文字与 Logo 畸变审计。* |

<div align="center">

![五大电商平台规则库与官方文档链接](./shots/zh/rules-marketplace.png)
*透明规则库（`/rules`）—— 所有阈值均以版本化 JSON 公开维护，并附带各平台官方原政策文档直达链接。*

</div>

---

## 核心功能

### 1. 可视化像素上架前体检（`01 Pre-Flight`）
- **纯白背景热力图（Heatmap）**：将背景中所有非 `RGB(255,255,255)` 的灰白像素以玫瑰红色高亮，一眼看穿平台机审眼中的瑕疵。
- **主体占比与安全边距辅助线**：自动测算商品主体外接框与画面占比（如 Amazon `≥ 85%`、GMC `≥ 75%`），并校验严格边缘留白（Amazon `1px` 纯白边框、Walmart `2.5%` 安全边距）。
- **抠图灰边 / 光晕检测**：扫描主体内边缘，提前发现去背残留的低饱和度灰边与毛刺。
- **4× 局部放大镜 & 实时 RGB 取色器**：支持 4 倍精细检视边缘，或悬停画布任意位置读取不受遮罩干扰的原始 `RGB` 值。
- **整套 SKU 批量体检 & 远程图片 URL 导入**：支持一次拖入整套商品图（自动校验套图数量与重复度），也支持粘贴公网商品图链接通过 `/api/fetch-image` 直接拉取体检。

### 2. 浏览器端侧 MediaPipe ML 智能检测（`L1.5 · Browser WASM`）
- **主图人脸与手部违规检测**：集成 `@mediapipe/tasks-vision`（`blaze_face_short_range` 人脸检测 + `hand_landmarker` 手部关键点检测），在浏览器 WebAssembly 中 100% 本地推理，快速排查主图中违规出现的人物、人脸或手部入镜，无需上传云端。
- **语义级套图查重**：基于本地 `mobilenet_v3_small`（L2 归一化 `ImageEmbedder`）提取商品图语义向量，精准识别整套 SKU 图片中角度高度重复的近似图。
- **零首屏开销与离线优先**：WASM 运行时与本地模型文件（`/mediapipe/wasm`、`/mediapipe/models`）采用首次触发懒加载机制，不影响页面首屏速度；本地模型缺失时自动回退至 Google MediaPipe 官方 CDN。

### 3. 一键合规自动修复（`/api/fix`）
- 复用与检测引擎一致的**梯度感知边界泛洪算法**，自动将连通背景像素精准归白为 `RGB(255,255,255)`，同时保护商品内部白色标签与浅色包装不被误伤。
- 自动重排画面边距与主体占比，修复完成后即时复检并下载合规成品图。

### 4. AI 生图防漂移对比（`02 AI Drift Diff`）
- 专为使用 AI 商拍 / 虚拟棚拍的团队设计，将**原始实拍图**与 **AI 生成图**并排对比。
- 支持跨背景测算商品主体的 **CIEDE2000（`ΔE00`）感知色差**（支持自动前景采样或点击锁定采样点）与**结构相似度**。
- 支持叠加 **L3 BYOK 包装文字与 Logo 审计**，排查 AI 常见的乱码文字、Logo 变形或产品结构幻觉。

### 5. 无损 AI 披露元数据写入与 SHA-256 存证（L2）
- 直接在 JPEG / PNG 二进制层写入 **Amazon `contains-synthetic-performer` XMP** 与 **IPTC `DigitalSourceType`**（`compositeSynthetic`、`trainedAlgorithmicMedia`、`algorithmicMedia`），**全程不重编码压缩，画质零损失**。
- 自动生成绑定输出文件精确字节的 **SHA-256 合规存证回执 JSON**。

### 6. 命令行工具（CLI）、MCP Server 与 Agent Skill
- **`@skulint/cli`**：在终端或 CI/CD 流水线中批量体检整个商品图目录（支持 `--fail-on-warning`、`--json`、`--report`）、无损注入 AI 披露元数据（`skulint inject`），以及本地对比 AI 生图色差漂移（`skulint drift`）。
- **`@skulint/mcp-server`**：标准 stdio 协议 MCP Server，提供 `lint_ecommerce_image`、`inject_ai_disclosure_metadata` 与 `compare_ai_drift` 三个工具，让 AI 编程/设计 Agent 自动完成商品图质检。
- **Agent Skill（`skills/skulint`）**：可直接安装到 Claude Code、Cursor、Codex、Antigravity 的标准技能包（`npx skills add shixuanaa11/SKU-Lint`）。

---

## 核心机制：四层检测架构

SKULint 将**确定性本地规则**与**端侧轻量模型 / 可选云端视觉模型**清晰分层，兼顾检测速度、零成本与新品原图隐私：

```mermaid
flowchart LR
    Input["商品图片 / 远程 URL"] --> L1["L1 · 确定性像素与格式引擎<br/>(@skulint/core)"]
    L1 --> L15["L1.5 · 浏览器端侧 MediaPipe ML<br/>(WebAssembly 本地推理)"]
    L1 --> L2["L2 · 二进制元数据与 XMP/IPTC<br/>(无损写入 + SHA-256 存证)"]
    L1 --> L3["L3 · 可选 BYOK 视觉大模型审计<br/>(直连或无状态 /api/vlm 中转)"]
    L1 --> Fix["一键自动修复引擎<br/>(sharp + 梯度感知泛洪)"]
    L15 --> Report["统一合规报告 & 可视化图层"]
    L2 --> Report
    L3 --> Report
```

### 各层级工作机制详解

| 检测层级 | 运行环境 | 检测内容与实现机制 | 网络与隐私特性 |
| --- | --- | --- | --- |
| **L1 · 像素与格式引擎** | 浏览器 / Node（`@skulint/core`） | 采用**梯度感知边界泛洪填充（Gradient-Aware Flood Fill）**从图像四边追踪连通背景，精准区分非纯白背景与商品内部白色标签；自动计算主体外接框、画面占比、1px / 2.5% 边缘触碰、内边缘抠图光晕比例、分辨率、宽高比、文件体积、ICC sRGB 色彩空间及套图完整度，并对照 `rules/*.json` 版本化规则出分。 | **100% 本地运行**（图片不离设备） |
| **L1.5 · 端侧轻量模型** | 浏览器 WASM（`@mediapipe/tasks-vision`） | 按需加载本地 MediaPipe 模型（`blaze_face_short_range`、`hand_landmarker`、`mobilenet_v3_small`），在浏览器本地完成**主图人脸/手部违规检测**，并提取图像语义向量用于**批量 >90% 近似重复图查重**。 | **100% 本地推理**（WASM 本地执行） |
| **L2 · 元数据与存证** | 浏览器 / Node（`@skulint/core`） | 直接解析 JPEG `APP1/APP13` 与 PNG `iTXt/eXIf/iCCP` 二进制块，无损插入 Amazon XMP 与 IPTC `DigitalSourceType` 标签（不触发像素重编码），并基于精确文件字节计算 SHA-256 摘要回执。 | **100% 本地无损**（零画质损耗） |
| **L3 · BYOK 视觉审计** | 用户自有 OpenAI 兼容 VLM | 按需开启语义级审查：识别促销角标（如 `20% OFF`）、水印、牛皮癣文案、多余道具及 AI 防漂移中的包装文字错误。默认由浏览器直连用户配置的模型接口，若遇浏览器 CORS 拦截则自动回退至本地无状态 `/api/vlm` 中转（不记录、不存储 API Key）。 | **完全可选（自带 Key）** |

---

## 支持平台与官方文档

所有规则阈值均以带版本号的 JSON 文件维护在 [`rules/`](./rules) 目录中，可直接核对各平台官方政策：

| 电商平台 | 核心检测项 | 官方政策原文档 |
| --- | --- | --- |
| **Amazon** | 纯白背景（`RGB 255`）、85% 主体占比、1px 纯白边框、抠图灰边、分辨率下限、sRGB 色彩空间 | [Amazon Seller Central (G1881)](https://sellercentral.amazon.com/help/hub/reference/external/G1881?locale=en-US) |
| **TikTok Shop** | 纯白主图、600px / 800px 分辨率下限、1:1 比例、5 MB 上限、5 张套图完整度 | [TikTok Shop Academy](https://seller-us.tiktok.com/university/essay?knowledge_id=481891871868714&lang=en) |
| **Walmart** | 纯白 Silo 背景、2.5% 安全边距、抠图灰边、5 MB 体积上限 | [Walmart Marketplace Learn](https://marketplacelearn.walmart.com/ca/guides/product-content-page-image-guidelines-requirements) |
| **Google Merchant (GMC)** | 75% 主体占比、500×500 最低分辨率（2027 新规）、16 MB / 64 MP 上限 | [Google Merchant Center](https://support.google.com/merchants/answer/6324350?hl=en) |
| **Etsy** | 635px 下限 / 2000px 推荐、禁止透明 PNG 与动图 GIF、1 MB 推荐上限 | [Etsy Legal Policy](https://www.etsy.com/legal/policy/listing-image-requirements/253962679005) |

---

## 快速开始

环境要求：**Node.js 22+** 与 **pnpm 8+**。

### Web 工作台

```bash
pnpm install
pnpm dev
```

启动后访问 [http://localhost:4310](http://localhost:4310)，拖入任意商品图（或点击 **Sample 1 / 2 / 3**，以及 `02 AI 生图防漂移` 中的 **加载示例对比图**）即可体验。

### 命令行工具（`@skulint/cli`）

```bash
# 对整个商品图目录按 Amazon 与 GMC 主图规则执行批量体检
node packages/cli/dist/index.js ./product-photos -p amazon,gmc -s main --report audit.json

# 无损写入 Amazon 与 IPTC AI 披露元数据并生成 SHA-256 存证回执
node packages/cli/dist/index.js inject ./hero.jpg --synthetic-performer --digital-source compositeSynthetic

# 本地对比实拍原图与 AI 生图的 CIEDE2000 色差与结构相似度
node packages/cli/dist/index.js drift ./real.jpg ./ai-render.png --max-delta-e 10
```

### MCP Server（`@skulint/mcp-server`）

在任意支持 MCP 的 AI 客户端（Claude Desktop、Cursor、Antigravity 等）中配置：

```json
{
  "mcpServers": {
    "skulint": {
      "command": "node",
      "args": ["packages/mcp-server/dist/index.js"]
    }
  }
}
```

### Agent Skill（`skills/skulint`）

一键安装到 Claude Code、Cursor、Codex 或 Antigravity：

```bash
npx skills add shixuanaa11/SKU-Lint
```

<details>
<summary><strong>常用开发命令与项目目录结构</strong></summary>

```bash
pnpm build        # 全仓生产构建
pnpm typecheck    # 全仓 TypeScript 类型检查
pnpm test         # 运行 @skulint/core 单元测试
pnpm lint         # 运行 ESLint 检查
```

```text
listing-lint/
├── apps/web/               Next.js 工作台、API 路由（/api/fix、/api/fetch-image、/api/vlm）与规则库界面
├── packages/core/          共享的 TypeScript L1 像素、漂移与 L2 元数据引擎（@skulint/core）
├── packages/cli/           面向终端与 CI 的批量合规命令行工具（@skulint/cli）
├── packages/mcp-server/    面向 AI Agent 的 stdio MCP Server（@skulint/mcp-server）
├── rules/                  五大平台版本化规则 JSON（欢迎提 PR 更新阈值）
└── shots/                  README 界面截图与 Demo 动图
```

</details>

---

## 参与贡献

电商平台规则经常迭代，非常欢迎通过 PR 更新 [`rules/*.json`](./rules) 中的阈值、补充新平台或完善多语言文案：

1. Fork 本仓库
2. 修改 `rules/` 下的规则文件或提交你的功能改进
3. 运行 `pnpm test` 与 `pnpm typecheck` 确认通过
4. 提交 Pull Request（若涉及平台规则变动，建议附上官方政策原文档链接）

---

## 开源协议

基于 [MIT License](./LICENSE) 开源。
