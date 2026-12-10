"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { PLATFORM_ORDER, RULE_SETS, type PlatformId } from "@skulint/core";
import { PlatformIcon } from "@/components/brand/platform-icon";
import { useI18n } from "@/lib/i18n/provider";
import { PLATFORM_META } from "@/lib/platforms";
import { PLATFORM_SEO_PROFILES } from "@/lib/seo";

const HOME_COPY = {
  zh: {
    badge: "100% 本地浏览器运行 · 开源免费 · 零图片上传",
    title: "SKU-Lint — 开源免费的跨境商品图检测工具",
    subPrefix: "支持",
    subPlatforms: "亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台",
    subSuffix:
      "，在商品图上架前一键排查并修复 RGB(254,254,254) 假白底、85% 主体占比不足、安全边距违规、抠图灰边、人物/手部误入、AI 色差漂移（ΔE00）与缺失 XMP/IPTC AI 披露元数据等问题。",
    ctaPrimary: "立即免费检测商品图",
    ctaSecondary: "查看 2026 五平台完整规则库",
    platformsTitle: "五大跨境电商平台 2026 图片合规红线速查",
    platformsSub: "所有检测阈值均以版本化 JSON 维护在开源核心引擎 @skulint/core 中，并直连各平台官方政策文档。",
    rulesCount: (n: number, v: string) => `${n} 条规则 · v${v}`,
    viewThresholds: "查看详细阈值",
    officialDocs: "官方文档",
    highlights: {
      amazon: "纯白底 RGB(255,255,255)、85% 主体占比、1px 边框留白、抠图灰边、sRGB",
      tiktok_shop: "纯白主图底、600px/800px 最低分辨率、1:1 正方形比例、5 MB 上限、5 图套图完整度",
      walmart: "Silo 纯白底、2.5% 四周安全边距、抠图灰边检测、5 MB 体积上限",
      gmc: "75% 主体占比、2027 新规 500×500 最低像素、16 MB / 64 MP 上限、禁止促销水印",
      etsy: "最短边 ≥ 635px（推荐 2000px+）、禁止透明 PNG 与动图 GIF、1 MB 推荐体积",
    } as Record<PlatformId, string>,
    archTitle: "四层本地优先检测架构",
    archLayers: [
      {
        title: "L1 · 确定性像素与格式引擎（100% 本地）",
        body: "梯度感知边界连通域算法识别纯白底 RGB(255,255,255)，精准测算主体占比、1px/2.5% 触边、抠图灰边、分辨率、体积与 sRGB 色彩空间，不误伤商品内部白色标签。",
      },
      {
        title: "L1.5 · 端侧 MediaPipe WASM 智能识别（100% 本地）",
        body: "按需在浏览器 WebAssembly 中加载轻量视觉模型，本地检测主图违规人脸/手部，并对批量 SKU 套图做语义去重（>90% 相似角度预警）。",
      },
      {
        title: "L2 · 二进制无损 AI 披露标签与 SHA-256 存证",
        body: "直接向 JPEG/PNG 二进制区块写入 Amazon contains-synthetic-performer XMP 与 IPTC DigitalSourceType，零画质重压缩并导出 SHA-256 合规回执。",
      },
      {
        title: "L3 · 可选 BYOK 视觉模型审计 + AI 色差防漂移",
        body: "对比实拍原图与 AI 渲染图，计算 CIEDE2000（ΔE00）感知色差与结构相似度，并支持自带 API Key 检测促销水印与包装文字畸变。",
      },
    ],
    faqTitle: "常见问题（FAQ）",
    faqs: [
      {
        q: "SKULint 是什么？",
        a: "SKULint 是一款开源、免费、100% 本地运行的跨境电商商品图上架前合规体检、一键修复与 AI 防漂移审计工具。它可在浏览器本地一次性校验亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）与 Etsy 等 5 个平台的 2026 图片规则，并支持一键修复纯白底 RGB(255,255,255)、CIEDE2000 AI 色差对比及无损写入 XMP/IPTC AI 披露标签。",
      },
      {
        q: "为什么肉眼看起来很白的背景，还是会被亚马逊机审拦截？",
        a: "亚马逊主图机审要求背景像素严格为纯白 RGB(255,255,255)。很多修图软件或 AI 生图导出的 RGB(254,254,254) 或 RGB(250,250,250) 肉眼几乎看不出区别，但会被机审判定为非纯白。SKULint 的品红纯白热力图会高亮每一个非 255 像素，并支持一键梯度感知连通域修复。",
      },
      {
        q: "检测商品图时，我的原图会上传到服务器吗？",
        a: "不会。L1 像素分析、L1.5 本地 MediaPipe WASM 人脸/手部/重复图检测、以及 L2 二进制无损 XMP/IPTC 元数据写入 100% 在你自己的浏览器本地运行，零图片上传。",
      },
      {
        q: "Google Merchant Center（GMC）2027 年图片新规是什么？",
        a: "GMC 针对商品主图明确了 500 × 500 像素的最低分辨率门槛（2027 年 1 月生效）以及 75% 主体占比、16 MB 体积上限与禁止促销水印。SKULint 已提前内置该阈值，方便卖家尽早排查。",
      },
    ],
  },
  en: {
    badge: "100% Local in Browser · Open Source · Free · Zero Image Uploads",
    title: "SKU-Lint — Free Open-Source Product Image Compliance Checker",
    subPrefix: "Built for 5 marketplaces: ",
    subPlatforms: "Amazon, TikTok Shop, Walmart, Google Merchant (GMC), and Etsy",
    subSuffix:
      ". Catch off-white RGB(254,254,254) backgrounds, 85% framing violations, safe-margin clips, cutout halos, unauthorized hands/faces, AI color drift (ΔE00), and missing XMP/IPTC AI disclosure metadata before listing review.",
    ctaPrimary: "Open Free Image Workbench",
    ctaSecondary: "Explore 2026 Marketplace Rulebook",
    platformsTitle: "Five Marketplaces, Deterministic 2026 Image Rules",
    platformsSub: "Every threshold lives in versioned JSON inside @skulint/core and links directly to official marketplace documentation.",
    rulesCount: (n: number, v: string) => `${n} rules · v${v}`,
    viewThresholds: "View thresholds",
    officialDocs: "Official docs",
    highlights: {
      amazon: "Pure white RGB(255,255,255), 85% subject fill, 1px white border, cutout halo, sRGB",
      tiktok_shop: "Pure white main image, 600px/800px floor, 1:1 ratio, 5 MB cap, 5-image SKU set",
      walmart: "Pure white Silo background, 2.5% safe margin, cutout halo check, 5 MB cap",
      gmc: "75% subject fill, 500×500 minimum (2027 rule), 16 MB / 64 MP cap, no promo badges",
      etsy: "635px min (2000px+ recommended), no transparent PNG or animated GIF, 1 MB target",
    } as Record<PlatformId, string>,
    archTitle: "4-Layer Local-First Inspection Architecture",
    archLayers: [
      {
        title: "L1 · Deterministic Pixel & Format Engine (100% Local)",
        body: "Gradient-aware border flood-fill checks pure-white RGB(255,255,255) without leaking into white interior labels, plus subject fill, 1px/2.5% border touch, cutout halo, resolution, size, and sRGB profile.",
      },
      {
        title: "L1.5 · On-Device MediaPipe WASM ML (100% Local)",
        body: "Lazy-loads lightweight WebAssembly models in your browser to catch unauthorized human faces/hands on main images and flag >90% near-duplicate angles across SKU sets.",
      },
      {
        title: "L2 · Lossless Binary AI Disclosure & SHA-256 Receipts",
        body: "Injects Amazon contains-synthetic-performer XMP and IPTC DigitalSourceType tags directly into JPEG/PNG binary chunks with zero pixel re-encoding and exports a verifiable SHA-256 receipt.",
      },
      {
        title: "L3 · Optional BYOK Vision Audit & AI Drift Diff",
        body: "Compares original photos against AI renders using CIEDE2000 (ΔE00) perceptual color drift and structural similarity, with optional BYOK VLM checks for promo overlays and packaging text.",
      },
    ],
    faqTitle: "Frequently Asked Questions",
    faqs: [
      {
        q: "What is SKULint?",
        a: "SKULint is a free, open-source, local-first pre-flight compliance checker, one-click auto-fixer, and AI drift auditor for e-commerce product images across Amazon, TikTok Shop, Walmart, Google Merchant (GMC), and Etsy — running 100% locally in your browser.",
      },
      {
        q: "Why does Amazon reject off-white RGB(254,254,254) backgrounds?",
        a: "Amazon automated listing review checks for pure white RGB(255,255,255) backgrounds on main images. Near-white pixels like RGB(254,254,254) look white to human eyes but fail machine review. SKULint highlights every non-255 pixel in crimson and fixes it in one click.",
      },
      {
        q: "Where do my images go during analysis?",
        a: "Nowhere. L1 pixel checks, L1.5 MediaPipe WASM inference, and L2 lossless XMP/IPTC metadata writes execute 100% locally in your browser with zero uploads.",
      },
      {
        q: "What changes for Google Merchant Center (GMC) in January 2027?",
        a: "GMC enforces a 500 × 500 pixel minimum resolution effective January 2027 alongside 75% subject fill and a 16 MB cap. SKULint checks this threshold today so your catalog stays compliant ahead of enforcement.",
      },
    ],
  },
};

export function HomeOverview() {
  const { locale, href } = useI18n();
  const c = HOME_COPY[locale];

  return (
    <article>
      <section className="border-b border-border">
        <div className="page-container pb-12 pt-12 lg:pb-16 lg:pt-16">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-secondary/70 px-3 py-1 text-[12px] text-ink-secondary">
              <ShieldCheck size={14} className="text-success" aria-hidden="true" />
              <span>{c.badge}</span>
            </div>
            <h1 className="text-[30px] font-medium leading-[1.2] tracking-[-0.025em] text-foreground sm:text-[40px]">
              {c.title}
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
              {c.subPrefix}
              <strong className="font-medium text-foreground">{c.subPlatforms}</strong>
              {c.subSuffix}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={href("/lint")}
                className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-[14px] font-medium text-background transition-opacity hover:opacity-85"
              >
                <span>{c.ctaPrimary}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href={href("/rules")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-4 py-2.5 text-[14px] font-medium text-foreground transition-colors hover:bg-accent"
              >
                <span>{c.ctaSecondary}</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="page-container py-12">
        <section aria-labelledby="home-platforms-heading">
          <h2
            id="home-platforms-heading"
            className="text-[22px] font-medium tracking-[-0.02em] text-foreground"
          >
            {c.platformsTitle}
          </h2>
          <p className="mt-2 text-[14px] text-ink-secondary">{c.platformsSub}</p>

          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_ORDER.map((id) => {
              const ruleSet = RULE_SETS[id];
              const meta = PLATFORM_META[id];
              const profile = PLATFORM_SEO_PROFILES[id];
              return (
                <div key={id} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
                          style={{
                            backgroundColor: meta.tintBg,
                            borderColor: meta.tintBorder,
                          }}
                        >
                          <PlatformIcon platform={id} size={16} />
                        </span>
                        <h3 className="text-[15px] font-medium text-foreground">{ruleSet.label}</h3>
                      </div>
                      <span className="font-mono text-[12px] text-muted-foreground">
                        {c.rulesCount(ruleSet.rules.length, ruleSet.version)}
                      </span>
                    </div>
                    <p className="mt-3 text-[13px] leading-relaxed text-ink-secondary">
                      {c.highlights[id]}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between text-[13px]">
                    <Link
                      href={href(`/rules/${profile.slug}`)}
                      className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
                    >
                      <span>{c.viewThresholds}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                    <a
                      href={meta.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <span>{c.officialDocs}</span>
                      <ArrowUpRight size={12} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-14 border-t border-border pt-12" aria-labelledby="home-arch-heading">
          <h2
            id="home-arch-heading"
            className="text-[22px] font-medium tracking-[-0.02em] text-foreground"
          >
            {c.archTitle}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {c.archLayers.map((layer) => (
              <div key={layer.title} className="glass-panel rounded-2xl p-5">
                <h3 className="text-[15px] font-medium text-foreground">{layer.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">{layer.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14 border-t border-border pt-12" aria-labelledby="home-faq-heading">
          <h2
            id="home-faq-heading"
            className="text-[22px] font-medium tracking-[-0.02em] text-foreground"
          >
            {c.faqTitle}
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {c.faqs.map((item) => (
              <div key={item.q} className="glass-panel rounded-2xl p-6">
                <h3 className="text-[15px] font-medium text-foreground">{item.q}</h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </article>
  );
}
