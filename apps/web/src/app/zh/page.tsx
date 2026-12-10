import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { PLATFORM_ORDER, RULE_SETS } from "@skulint/core";
import { PlatformIcon } from "@/components/brand/platform-icon";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { PLATFORM_META } from "@/lib/platforms";
import { DEFAULT_OG_IMAGE, PLATFORM_SEO_PROFILES, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute:
      "SKU-Lint | 开源免费的跨境商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台",
  },
  description:
    "SKU-Lint 是一个开源免费的跨境电商商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台，100% 本地浏览器运行，一键排查纯白底、占比、边距与 AI 披露合规问题。",
  keywords: [
    "亚马逊主图纯白底检测",
    "跨境电商商品图合规工具",
    "RGB 254 假白底一键修复",
    "Amazon 85% 占比检测",
    "TikTok Shop 商品图尺寸要求",
    "Walmart Silo 2.5% 安全边距",
    "Google Merchant 2027 500x500 新规",
    "AI 商品图色差检测 CIEDE2000",
    "XMP AI 披露元数据写入",
  ],
  alternates: {
    canonical: "/zh",
    languages: {
      en: "/",
      "zh-CN": "/zh",
      "x-default": "/",
    },
  },
  openGraph: {
    title:
      "SKU-Lint | 开源免费的跨境商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台",
    description:
      "SKU-Lint 是一个开源免费的跨境电商商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台，100% 本地运行。",
    url: `${SITE_URL}/zh`,
    siteName: "SKU-Lint",
    locale: "zh_CN",
    alternateLocale: ["en_US"],
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "SKU-Lint | 开源免费的跨境商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台",
    description:
      "支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台的开源免费跨境商品图检测工具。",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

const ZH_FAQS = [
  {
    q: "SKULint 是什么？",
    a: "SKULint 是一款开源、免费、100% 本地运行的跨境电商商品图上架前合规体检、一键修复与 AI 防漂移审计工具。它可在浏览器本地一次性校验 Amazon、TikTok Shop、Walmart、Google Merchant Center（GMC）与 Etsy 五大平台 2026 图片规则，并支持一键修复纯白底 RGB(255,255,255)、CIEDE2000 AI 生图色差对比及无损写入 XMP/IPTC AI 披露标签。",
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
];

const ZH_PLATFORM_HIGHLIGHTS: Record<string, string> = {
  amazon: "纯白底 RGB(255,255,255)、85% 主体占比、1px 边框留白、抠图灰边、sRGB",
  tiktok_shop: "纯白主图底、600px/800px 最低分辨率、1:1 正方形比例、5 MB 上限、5 图套图完整度",
  walmart: "Silo 纯白底、2.5% 四周安全边距、抠图灰边检测、5 MB 体积上限",
  gmc: "75% 主体占比、2027 新规 500×500 最低像素、16 MB / 64 MP 上限、禁止促销水印",
  etsy: "最短边 ≥ 635px（推荐 2000px+）、禁止透明 PNG 与动图 GIF、1 MB 推荐体积",
};

const zhJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "SKULint",
    url: `${SITE_URL}/zh`,
    inLanguage: "zh-CN",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web Browser, Node.js CLI, MCP Server",
    isAccessibleForFree: true,
    description:
      "开源免费的 100% 本地跨境电商商品图上架前合规体检、一键修复与 AI 防漂移审计工具，覆盖 Amazon、TikTok Shop、Walmart、Google Merchant Center 与 Etsy。",
    offers: { "@type": "Offer", price: "0", priceCurrency: "CNY" },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: ZH_FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  },
];

export default function ZhHomePage() {
  return (
    <>
      <JsonLd data={zhJsonLd} />

      <article>
        <section className="border-b border-border">
          <div className="page-container pb-12 pt-12 lg:pb-16 lg:pt-16">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-secondary/70 px-3 py-1 text-[12px] text-ink-secondary">
                <ShieldCheck size={14} className="text-success" aria-hidden="true" />
                <span>100% 本地浏览器运行 · 开源免费 · 零图片上传</span>
              </div>
              <h1 className="text-[30px] font-medium leading-[1.2] tracking-[-0.025em] text-foreground sm:text-[40px]">
                SKULint — 跨境电商商品图上架前合规体检与一键纯白底修复
              </h1>
              <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
                在商品图上传至{" "}
                <strong className="font-medium text-foreground">
                  Amazon（亚马逊）、TikTok Shop、Walmart、Google Merchant（GMC）或 Etsy
                </strong>{" "}
                之前，一次扫描揪出 <code className="font-mono text-[13px]">RGB(254,254,254)</code>{" "}
                假白底、85% 主体占比不足、安全边距违规、抠图灰边、人物/手部误入、AI
                生图色差漂移（<code className="font-mono text-[13px]">ΔE00</code>）与缺失 XMP/IPTC
                AI 披露元数据等问题。
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/lint"
                  className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-[14px] font-medium text-background transition-opacity hover:opacity-85"
                >
                  <span>立即免费检测商品图</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link
                  href="/rules"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-4 py-2.5 text-[14px] font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <span>查看 2026 五平台完整规则库</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 px-3 py-2 text-[13px] text-muted-foreground hover:text-foreground"
                >
                  English Version
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="page-container py-12">
          <section aria-labelledby="zh-platforms-heading">
            <h2
              id="zh-platforms-heading"
              className="text-[22px] font-medium tracking-[-0.02em] text-foreground"
            >
              五大跨境电商平台 2026 图片合规红线速查
            </h2>
            <p className="mt-2 text-[14px] text-ink-secondary">
              所有检测阈值均以版本化 JSON 维护在开源核心引擎{" "}
              <code className="font-mono text-[13px]">@skulint/core</code> 中，并直连各平台官方政策文档。
            </p>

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
                          <h3 className="text-[15px] font-medium text-foreground">
                            {ruleSet.label}
                          </h3>
                        </div>
                        <span className="font-mono text-[12px] text-muted-foreground">
                          {ruleSet.rules.length} 条规则 · v{ruleSet.version}
                        </span>
                      </div>
                      <p className="mt-3 text-[13px] leading-relaxed text-ink-secondary">
                        {ZH_PLATFORM_HIGHLIGHTS[id]}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between text-[13px]">
                      <Link
                        href={`/rules/${profile.slug}`}
                        className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
                      >
                        <span>查看详细阈值</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                      <a
                        href={meta.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                      >
                        <span>官方文档</span>
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mt-14 border-t border-border pt-12" aria-labelledby="zh-arch-heading">
            <h2
              id="zh-arch-heading"
              className="text-[22px] font-medium tracking-[-0.02em] text-foreground"
            >
              四层本地优先检测架构
            </h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="glass-panel rounded-2xl p-5">
                <h3 className="text-[15px] font-medium text-foreground">
                  L1 · 确定性像素与格式引擎（100% 本地）
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
                  梯度感知边界连通域算法识别纯白底 RGB(255,255,255)，精准测算主体占比、1px/2.5%
                  触边、抠图灰边、分辨率、体积与 sRGB 色彩空间，不误伤商品内部白色标签。
                </p>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <h3 className="text-[15px] font-medium text-foreground">
                  L1.5 · 端侧 MediaPipe WASM 智能识别（100% 本地）
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
                  按需在浏览器 WebAssembly 中加载轻量视觉模型，本地检测主图违规人脸/手部，并对批量
                  SKU 套图做语义去重（&gt;90% 相似角度预警）。
                </p>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <h3 className="text-[15px] font-medium text-foreground">
                  L2 · 二进制无损 AI 披露标签与 SHA-256 存证
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
                  直接向 JPEG/PNG 二进制区块写入 Amazon{" "}
                  <code className="font-mono text-[12px]">contains-synthetic-performer</code> XMP 与
                  IPTC <code className="font-mono text-[12px]">DigitalSourceType</code>，零画质重压缩并导出
                  SHA-256 合规回执。
                </p>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <h3 className="text-[15px] font-medium text-foreground">
                  L3 · 可选 BYOK 视觉模型审计 + AI 色差防漂移
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
                  对比实拍原图与 AI 渲染图，计算 CIEDE2000（<code className="font-mono text-[12px]">ΔE00</code>
                  ）感知色差与结构相似度，并支持自带 API Key 检测促销水印与包装文字畸变。
                </p>
              </div>
            </div>
          </section>

          <section className="mt-14 border-t border-border pt-12" aria-labelledby="zh-faq-heading">
            <h2
              id="zh-faq-heading"
              className="text-[22px] font-medium tracking-[-0.02em] text-foreground"
            >
              常见问题（FAQ）
            </h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {ZH_FAQS.map((item) => (
                <div key={item.q} className="glass-panel rounded-2xl p-6">
                  <h3 className="text-[15px] font-medium text-foreground">{item.q}</h3>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">{item.a}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </article>

      <SiteFooter />
    </>
  );
}
