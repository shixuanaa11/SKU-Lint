import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-static";

export async function GET() {
  const skillPath = path.resolve(process.cwd(), "..", "..", "skills", "skulint", "SKILL.md");
  const content = await readFile(skillPath, "utf8");
  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
