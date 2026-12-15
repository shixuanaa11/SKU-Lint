import {
  RULE_SETS,
  type AuditIssue,
  type PlatformId,
  type RuleDefinition,
} from "@skulint/core";
import type { Locale } from "./types";

/**
 * Chinese copy for the rule registry. The JSON rule files stay English so
 * community PRs have one source of truth; the web layer maps them here.
 */
const RULE_ZH: Record<string, { title: string; policy: string }> = {
  "amazon:px_pure_white": {
    title: "纯白背景",
    policy: "Amazon 商品图片要求：主图背景必须为纯白。",
  },
  "amazon:px_fill_ratio": {
    title: "主体占满画面",
    policy: "Amazon 建议商品至少占据画面的 85%。",
  },
  "amazon:px_edge_touch": {
    title: "1px 边框无像素",
    policy: "Amazon 要求主图四周保留 1px 纯白边框。",
  },
  "amazon:px_cutout_halo": {
    title: "干净的抠图边缘",
    policy: "Amazon 图片质量指引：抠图避免出现明显的光晕或灰边。",
  },
  "amazon:fmt_resolution": {
    title: "分辨率下限",
    policy: "Amazon：图片至少 1000px，推荐 1600px；低于 500px 无法缩放。",
  },
  "amazon:fmt_colorspace": {
    title: "sRGB 色彩空间",
    policy: "Amazon 接受 sRGB 的 JPEG、PNG、TIFF 与非动态 GIF。",
  },
  "amazon:fmt_filename": {
    title: "批量 ASIN 命名规范",
    policy: "Amazon 批量上传命名规范：<ASIN>.<VARIANT>.<ext>（例如 B08N5WRWNW.MAIN.jpg）。",
  },
  "tiktok_shop:px_pure_white": {
    title: "纯白背景",
    policy: "TikTok Shop 主图：商品置于纯白背景上。",
  },
  "tiktok_shop:fmt_resolution": {
    title: "分辨率下限",
    policy: "TikTok Shop：最低 600x600（美国）/ 800x800（英国）。",
  },
  "tiktok_shop:fmt_aspect_ratio": {
    title: "正方形主图",
    policy: "TikTok Shop：推荐使用 1:1 主图。",
  },
  "tiktok_shop:fmt_filesize": {
    title: "文件小于 5 MB",
    policy: "TikTok Shop 图片上传上限：单张 5 MB。",
  },
  "tiktok_shop:set_completeness": {
    title: "每个 SKU 五张图",
    policy: "TikTok Shop 商品质量：每个商品至少 5 张图片。",
  },
  "walmart:px_pure_white": {
    title: "纯白 Silo 背景",
    policy: "Walmart Silo 图片标准：纯白背景。",
  },
  "walmart:px_edge_touch": {
    title: "2.5% 安全边距",
    policy: "Walmart 要求 Silo 图片四周保留 2.5% 白边。",
  },
  "walmart:px_cutout_halo": {
    title: "干净的抠图边缘",
    policy: "Walmart 图片质量指引：抠图边缘清晰利落。",
  },
  "walmart:fmt_filesize": {
    title: "文件小于 5 MB",
    policy: "Walmart 图片上传上限：5 MB。",
  },
  "walmart:fmt_colorspace": {
    title: "sRGB 色彩空间",
    policy: "Walmart 要求所有商品图使用 sRGB 色彩模式。",
  },
  "gmc:px_fill_ratio": {
    title: "主体占画面 75%",
    policy: "Google Merchant 图片要求：商品至少占据画面的 75%。",
  },
  "gmc:fmt_resolution": {
    title: "最低 500x500（2027 新规）",
    policy: "Google Merchant Center 2027 图片政策：最低 500x500，2027-01-31 起强制执行。",
  },
  "gmc:fmt_filesize": {
    title: "文件小于 16 MB 且不超过 64 MP",
    policy: "Google Merchant Center：最大 16 MB，最多 6400 万像素。",
  },
  "etsy:fmt_resolution": {
    title: "最低 635px，推荐 2000px",
    policy: "Etsy：图片宽度至少 635px；推荐 2000px 以支持缩放。",
  },
  "etsy:fmt_file_format": {
    title: "禁止透明 PNG 或 GIF",
    policy: "Etsy 商品图格式：JPG、PNG、GIF；不允许透明与动画。",
  },
  "etsy:fmt_filesize": {
    title: "文件保持在 1 MB 以内",
    policy: "Etsy 建议图片文件不超过 1 MB。",
  },
  "etsy:fmt_colorspace": {
    title: "sRGB 色彩空间",
    policy: "Etsy 建议所有商品图在上传前转换为 sRGB 色彩空间。",
  },
  "etsy:set_unedited_photo": {
    title: "保留至少一张未 AI 编辑实拍原图",
    policy: "Etsy 商品图真实性指引：使用 AI 辅助图时，套图中应保留至少一张未编辑的实拍原图。",
  },
};

const PLATFORM_NOTES_ZH: Record<PlatformId, string> = {
  amazon: "Amazon 美国站主图规则，以及副图的分辨率与色彩空间检查。语义文字检测需要 L3。",
  tiktok_shop:
    "TikTok Shop 美国/英国站商品图规则。覆盖像素、分辨率、体积与套图数量；文字检测需要 L3。",
  walmart: "Walmart 平台 Silo 图片规则：2.5% 白边与 5 MB 上限。",
  gmc: "Google Merchant Center 图片规则，包含 2027-01-31 最低分辨率新规。",
  etsy: "Etsy 商品图规则：最低 635px，禁止透明 PNG 与动图 GIF，建议不超过 1 MB。",
};

export function findRule(platform: PlatformId, ruleId: string): RuleDefinition | undefined {
  return RULE_SETS[platform]?.rules.find((rule) => rule.id === ruleId);
}

export function ruleTitle(
  locale: Locale,
  platform: PlatformId,
  rule: { id: string; title: string },
): string {
  if (locale !== "zh") return rule.title;
  return RULE_ZH[`${platform}:${rule.id}`]?.title ?? rule.title;
}

export function rulePolicyText(
  locale: Locale,
  platform: PlatformId,
  ruleId: string,
): string | undefined {
  const rule = findRule(platform, ruleId);
  if (!rule) return undefined;
  if (locale !== "zh") return rule.policy;
  return RULE_ZH[`${platform}:${ruleId}`]?.policy ?? rule.policy;
}

export function platformNotes(
  locale: Locale,
  platform: PlatformId,
  notes?: string,
): string | undefined {
  if (locale !== "zh") return notes;
  return PLATFORM_NOTES_ZH[platform] ?? notes;
}

function numberParam(rule: RuleDefinition, key: string): number | undefined {
  const value = rule.params[key];
  return typeof value === "number" ? value : undefined;
}

function pct(value: number, digits = 0): string {
  return `${(value * 100).toFixed(digits)}%`;
}

export function localizeValue(
  locale: Locale,
  value: string | number | undefined,
): string | number | undefined {
  if (locale !== "zh" || typeof value !== "string") return value;
  return value
    .replace("no background region", "无背景区域")
    .replace("flattened JPEG or PNG", "不透明 JPEG 或 PNG")
    .replace(/non-white px/g, "非白像素")
    .replace(/non-white/g, "非白")
    .replace(/(\d+) images?/g, "$1 张")
    .replace(" · alpha", " · 透明")
    .replace(" · animated", " · 动图");
}

export interface LocalizedIssue {
  title: string;
  message: string;
  measured: string | number | undefined;
  expected: string | number | undefined;
}

export function localizeIssue(locale: Locale, issue: AuditIssue): LocalizedIssue {
  const base: LocalizedIssue = {
    title: issue.title,
    message: issue.message,
    measured: issue.measuredValue,
    expected: issue.expectedValue,
  };
  const rule = findRule(issue.platform, issue.ruleId);
  if (locale !== "zh" || !rule) return base;

  const measured = String(issue.measuredValue ?? "");
  const expected = String(issue.expectedValue ?? "");
  let message = issue.message;

  switch (rule.check) {
    case "pure_white_bg":
      message =
        measured === "no background region"
          ? "从图像四角没有找到连通的纯白背景区域，机审会将其视为非白底。"
          : `背景中有 ${measured} 的像素不是 RGB(255,255,255)，超过 ${pct(
              numberParam(rule, "maxNonWhiteRatio") ?? 0.005,
              1,
            )} 的上限。`;
      break;
    case "subject_fill": {
      const min = pct(numberParam(rule, "minLongestSideRatio") ?? 0.85);
      message =
        measured === "0%"
          ? "未检测到前景主体。背景填充覆盖了整幅画面，通常意味着图中没有独立的商品。"
          : `主体仅占画面的 ${measured}，目标为至少 ${min}。`;
      break;
    }
    case "edge_touch":
      message = numberParam(rule, "bandPx")
        ? `外圈 1px 边框上有 ${measured} 非纯白像素。任何触边阴影都会被视为商品被裁切。`
        : `${pct(numberParam(rule, "bandRatio") ?? 0.025, 1)} 安全边距内存在非纯白像素（占边带 ${measured}）。安全边距必须保持纯白。`;
      break;
    case "cutout_halo":
      message = `主体内侧切边环带中有 ${measured} 为低饱和灰色（RGB 200-253），这是抠图后常见的灰边或色晕。`;
      break;
    case "resolution": {
      const threshold = expected.replace(/[^\d]/g, "");
      const qualifier = issue.severity === "info" ? "建议" : "最低要求";
      message = `图片尺寸为 ${measured.replace("×", " × ")} px，该刊登的最短边${qualifier}为 ${threshold} px。`;
      const deadline = rule.params.deadline;
      if (typeof deadline === "string") {
        message += `该要求将于 ${deadline} 起强制执行。`;
      }
      break;
    }
    case "file_size":
      message = `文件超出平台限制：实测 ${measured}，要求 ${expected}。`;
      break;
    case "file_format":
      message = `文件包含透明通道或为动图（${measured}）。Etsy 仅接受不透明的 JPEG、PNG 或静态 GIF 图片。`;
      break;
    case "color_space":
      message = `嵌入的色彩配置为 ${measured}。浏览器与平台期望 sRGB，上传后颜色会发生偏移。`;
      break;
    case "aspect_ratio":
      message = `图片比例为 ${measured}，主图应为 ${expected}。`;
      break;
    case "set_completeness": {
      const count = Number.parseInt(measured, 10) || 0;
      const min = numberParam(rule, "minImages") ?? 5;
      message = `该 SKU 仅载入 ${count} 张图片。TikTok Shop 至少需要 ${min} 张图片，否则会被锁定在 Fair 流量档。`;
      break;
    }
    case "filename_convention":
      message = `文件名 "${measured}" 不符合 Amazon 批量命名规范（如 B08N5WRWNW.MAIN.jpg 或 ASIN.PT01.jpg），批量表格上传时易发生匹配失败。`;
      break;
    case "unedited_photo_reminder":
      message =
        "检测到该图片包含 AI 披露元数据。Etsy 规范建议套图中至少保留 1 张未经 AI 编辑的实物拍摄原图。";
      break;
    default:
      break;
  }

  return {
    title: ruleTitle(locale, issue.platform, rule),
    message,
    measured: localizeValue(locale, issue.measuredValue),
    expected: localizeValue(locale, issue.expectedValue),
  };
}
