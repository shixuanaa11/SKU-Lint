import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-static";

async function readSkillMarkdown(): Promise<string> {
  const candidates = [
    path.resolve(process.cwd(), "..", "..", "skills", "skulint", "SKILL.md"),
    path.resolve(process.cwd(), "skills", "skulint", "SKILL.md"),
  ];
  for (const candidate of candidates) {
    try {
      return await readFile(candidate, "utf8");
    } catch {
      /* Try next candidate path */
    }
  }
  throw new Error("Could not locate skills/skulint/SKILL.md");
}

export async function GET() {
  const content = await readSkillMarkdown();
  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
