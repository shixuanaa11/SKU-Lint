import { NextResponse } from "next/server";
import { PLATFORM_ORDER, RULE_SETS, type RuleDefinition } from "@skulint/core";
import { PLATFORM_META } from "@/lib/platforms";
import { PLATFORM_SEO_PROFILES, REPO_URL, SITE_NAME, SITE_URL, platformUrl } from "@/lib/seo";

export const dynamic = "force-static";

function formatParams(rule: RuleDefinition): string {
  const entries = Object.entries(rule.params ?? {});
  if (entries.length === 0) return "—";
  return entries.map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(", ");
}

export function GET() {
  const sections = PLATFORM_ORDER.map((id) => {
    const ruleSet = RULE_SETS[id];
    const meta = PLATFORM_META[id];
    const profile = PLATFORM_SEO_PROFILES[id];

    const tableRows = ruleSet.rules
      .map(
        (rule) =>
          `| \`${rule.id}\` | ${rule.title} | ${rule.severity} | ${rule.slots.join(", ")} | ${rule.layer} | ${formatParams(rule)} |`,
      )
      .join("\n");

    const notes = ruleSet.notes
      ? `- ${ruleSet.notes}`
      : "- See official policy documentation for edge cases.";

    const faqs = profile.faqs
      .map((f) => `#### ${f.question}\n${f.answer}`)
      .join("\n\n");

    return `## ${ruleSet.label} (v${ruleSet.version})

- **Guide URL**: ${platformUrl(id)}
- **Official Policy**: ${meta.sourceUrl}
- **Summary**: ${profile.summary}

### Deterministic Rules (${ruleSet.rules.length})

| Rule ID | Title | Severity | Slots | Layer | Threshold Parameters |
| --- | --- | --- | --- | --- | --- |
${tableRows}

### Policy Notes

${notes}

### Frequently Asked Questions

${faqs}`;
  }).join("\n\n---\n\n");

  const body = `# ${SITE_NAME} — Full Product & Compliance Reference

> Open-source, local-first pre-flight compliance linter, auto-fixer, and AI drift auditor for e-commerce product images.

- **Live App**: ${SITE_URL}
- **Workbench**: ${SITE_URL}/lint
- **Rulebook**: ${SITE_URL}/rules
- **GitHub Repository**: ${REPO_URL}
- **License**: MIT (Free & Open Source)
- **Privacy Guarantee**: L1 pixel analysis, L1.5 MediaPipe WASM inference, and L2 binary XMP/IPTC metadata injection run 100% locally in the browser with zero image uploads.

---

${sections}
`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
