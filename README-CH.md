<div align="center">

# SKULint

**面向跨境电商的商品图上架前合规体检工具 —— 100% 本地运行、完全开源免费。**

在商品图上传到 Amazon、TikTok Shop、Walmart、Google Merchant (GMC) 或 Etsy 之前，提前揪出非纯白背景、主体占比不足、抠图灰边、尺寸不达标和缺失 AI 披露标签等问题，避免 Listing 被平台机审拦截或降权。

[![License: MIT](https://img.shields.io/badge/License-MIT-111111?style=flat-square)](./LICENSE)
[![100% Local](https://img.shields.io/badge/Privacy-100%25%20%E6%9C%AC%E5%9C%B0%E8%BF%90%E8%A1%8C-16a34a?style=flat-square)](#隐私与本地优先)
[![Languages](https://img.shields.io/badge/i18n-EN%20%7C%20%E4%B8%AD%E6%96%87-3f3f46?style=flat-square)](#核心功能)

[English](./README.md) · **简体中文**

[核心功能](#核心功能) · [支持平台与官方文档](#支持平台与官方文档) · [项目开发进度](#项目开发进度) · [快速开始](#快速开始) · [参与贡献](#参与贡献)

<br />

![SKULint 工作台浅色模式](./shots/workbench-light.png)

</div>

---

## 为什么做 SKULint？

做跨境电商和视觉设计的团队经常遇到这种糟心事：精修好的主图刚上传，几小时后就被平台机审打回或限制搜索展现——原因往往只是肉眼根本看不出的细节：背景角落是 `RGB(254, 254, 254)` 而非纯白 `255`、主体只占画面的 `73%` 没到 `85%`、边缘留了隐约的抠图灰边，或者漏写了 AI 合成披露元数据。

市面上大多数检测工具都需要**注册账号、按月付费，还要把未发布的新品原图上传到第三方云服务器**。

**SKULint 选择了完全相反的方式：**
- **完全开源免费** —— MIT 协议开源，无需登录、无水印、无检测次数限制。
- **零上传、100% 本地** —— 所有像素分析与元数据写入均在你的浏览器本地完成，新品原图绝不离开你的设备。
- **所见即所得** —— 不只给一个模糊分数，而是直接在画布上用热力图标出每一处违规像素，并给出对应的平台标准阈值。

---

## 核心功能

### 可视化像素诊断
- **纯白背景热力图（Heatmap）**：将背景中所有非 `RGB(255, 255, 255)` 的灰白像素以玫瑰红色直观高亮，一眼看到平台机审眼中的瑕疵。
- **主体占比与安全边距检查**：自动框选商品主体并测算画面占比，同时校验严苛的边缘留白（如 Amazon 1px 边框、Walmart 2.5% 安全边距）。
- **抠图灰边 / 光晕检测**：提前发现去背残留的灰色边缘与毛刺，避免详情页放大后露出破绽。
- **实时像素取色器**：鼠标悬停画布任意位置即可读取原始像素的精确 `RGB` 数值，不受叠加图层干扰。

### 多平台同时体检与批量排查
- 支持单图即拖即测，也支持一次拖入整套 SKU 图片，同时对照 **Amazon、TikTok Shop、Walmart、Google Merchant (GMC)、Etsy** 五大平台规则进行检查。
- 支持一键切换 **主图（Main）** 与 **副图（Secondary）**，自动匹配对应坑位的合规标准。
- 支持导出结构化 **JSON 审计报告**，方便同步给摄影师、修图师或运营团队逐项整改。

### 无损 AI 披露元数据写入与 SHA-256 存证
- 针对平台日益严格的 AI 合成内容披露要求，支持在本地直接将 **Amazon `synthetic-performer` XMP** 与 **IPTC `DigitalSourceType`** 写入 JPEG / PNG 二进制文件，**全程不重编码压缩，原始画质零损失**。
- 写入完成后自动生成绑定文件精确字节的 **SHA-256 存证回执**，方便留档备查。

### 为日常工作流打磨的清爽体验
- **浅色 & 暗房双主题**：纯净中性灰阶搭配克制的磨砂玻璃浮层，白天黑夜都能准确校色与看图。
- **中英文双语切换**：默认英文（适配海外团队），右上角一键切换简体中文，包含完整中文规则与诊断文案。
- **透明规则库（`/rules`）**：所有规则阈值公开透明，并附带各平台**官方原政策文档直达链接**。

---

## 更多界面截图

| 暗房模式（Darkroom Mode） | 规则库与官方文档入口 |
| :---: | :---: |
| ![SKULint 工作台深色模式](./shots/workbench-dark.png) | ![SKULint 规则库](./shots/rules-1440.png) |

---

## 支持平台与官方文档

所有规则阈值均以带版本号的 JSON 文件维护在 [`rules/`](./rules) 目录中，并可直接对照平台官方政策：

| 电商平台 | 核心检测项 | 官方政策原文档 |
| --- | --- | --- |
| **Amazon** | 纯白背景、85% 主体占比、1px 边框、抠图灰边、分辨率下限、sRGB 色彩空间 | [Amazon Seller Central (G1881)](https://sellercentral.amazon.com/help/hub/reference/external/G1881?locale=en-US) |
| **TikTok Shop** | 纯白主图、600px / 800px 分辨率下限、1:1 比例、5 MB 上限、5 张套图完整度 | [TikTok Shop Academy](https://seller-us.tiktok.com/university/essay?knowledge_id=481891871868714&lang=en) |
| **Walmart** | 纯白 Silo 背景、2.5% 安全边距、抠图灰边、5 MB 体积上限 | [Walmart Marketplace Learn](https://marketplacelearn.walmart.com/ca/guides/product-content-page-image-guidelines-requirements) |
| **Google Merchant (GMC)** | 75% 主体占比、500×500 最低分辨率（2027 新规）、16 MB / 64 MP 上限 | [Google Merchant Center](https://support.google.com/merchants/answer/6324350?hl=en) |
| **Etsy** | 635px 下限 / 2000px 推荐、禁止透明 PNG 与动图 GIF、1 MB 推荐上限 | [Etsy Legal Policy](https://www.etsy.com/legal/policy/listing-image-requirements/253962679005) |

---

## 项目开发进度

SKULint 正在持续开源迭代中，以下是当前各模块的实际完成情况：

| 模块 | 功能说明 | 当前状态 |
| --- | --- | --- |
| **像素合规检测引擎（L1）** | 纯白背景连通域检测、主体占比、1px / 2.5% 安全边距、抠图光晕、分辨率、比例、体积、ICC 色彩空间、套图完整度 | ✅ 已完成 |
| **可视化工作台** | 拖放上传与批量切换、玫瑰红纯白热力图、主体占比框、悬停 RGB 取色、浅色/暗房主题、JSON 报告导出 | ✅ 已完成 |
| **AI 披露元数据工具（L2）** | 解析并无损写入 Amazon XMP `synthetic-performer` 与 IPTC `DigitalSourceType` 标签 + SHA-256 存证回执 | ✅ 已完成 |
| **五大平台规则库（`/rules`）** | 社区可编辑的版本化 JSON 规则集，附带各平台官方文档原链接 | ✅ 已完成 |
| **命令行工具（`npx skulint`）** | 在终端或 CI 流水线中批量检测整个商品目录 | 🚧 开发中 |
| **MCP Server** | 让 AI 编程与设计 Agent 自动调用 SKULint 校验商品图 | 🚧 开发中 |
| **端侧轻量模型（L1.5）** | 浏览器本地人脸/手部检测、重复角度查重与裁切安全检查 | 📋 规划中 |
| **可选 BYOK 视觉检测（L3）** | 支持配置自有 OpenAI 兼容接口，识别促销文字、角标与水印 | 📋 规划中 |

---

## 隐私与本地优先

- **无任何上传接口**：图片解码、像素扫描、元数据注入均在你的本机浏览器中执行。
- **免登录、零追踪**：打开即用，无需账号，也不收集任何商品图片数据。
- **完全透明可审计**：检测算法与平台阈值全部开源，随时可自行审查或定制。

---

## 快速开始

只需两行命令即可在本地启动 SKULint（需要 **Node.js 22+** 与 **pnpm 8+**）：

```bash
pnpm install
pnpm dev
```

启动后访问 [http://localhost:4310](http://localhost:4310)，拖入任意商品图即可开始体检。

<details>
<summary><strong>开发命令与项目目录说明</strong></summary>

```bash
pnpm build        # 生产构建
pnpm typecheck    # 全仓 TypeScript 类型检查
pnpm test         # 运行核心引擎单元测试
pnpm lint         # 运行 ESLint 检查
```

```text
listing-lint/
├── apps/web/          Next.js 工作台、落地页与规则库界面
├── packages/core/     共享的 TypeScript 像素与元数据检测引擎（@skulint/core）
├── rules/             五大平台规则 JSON 文件（欢迎直接提 PR 更新阈值）
└── DESIGN.md          UI 设计系统规范
```

</details>

---

## 参与贡献

电商平台规则经常调整，非常欢迎通过 PR 更新 [`rules/*.json`](./rules) 中的阈值、补充新平台规则或完善翻译！

1. Fork 本仓库
2. 修改 `rules/` 下的规则文件或提交你的功能改进
3. 运行 `pnpm test` 与 `pnpm typecheck` 确认通过
4. 提交 Pull Request（如涉及平台规则变动，建议附上官方政策原链接）

---

## 开源协议

基于 [MIT License](./LICENSE) 开源。
