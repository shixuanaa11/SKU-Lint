// Deterministic QA fixtures, not product photographs or semantic ML results.
// Sharp is the image adapter already installed with Next.js.
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const output = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../apps/web/public/samples");
for (const kind of ["rgb254", "promo", "hand"]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200">
    <defs>
      <linearGradient id="glass" x1="0" x2="1"><stop stop-color="#252725"/><stop offset=".12" stop-color="#555753"/><stop offset=".22" stop-color="#3c3e3b"/><stop offset=".68" stop-color="#282b28"/><stop offset=".9" stop-color="#3d403c"/><stop offset="1" stop-color="#20221f"/></linearGradient>
      <linearGradient id="cap" x1="0" x2="1"><stop stop-color="#151615"/><stop offset=".4" stop-color="#333431"/><stop offset="1" stop-color="#161715"/></linearGradient>
      <linearGradient id="paper" x1="0" x2="1"><stop stop-color="#dcdcd5"/><stop offset=".2" stop-color="#eeeee8"/><stop offset=".8" stop-color="#e9e9e2"/><stop offset="1" stop-color="#d2d3cb"/></linearGradient>
    </defs>
    <rect width="1200" height="1200" fill="${kind === "rgb254" ? "#fefefe" : "#fff"}"/>
    <ellipse cx="600" cy="1034" rx="176" ry="13" fill="#ececea"/>
    <rect x="491" y="279" width="218" height="92" rx="15" fill="#222420"/>
    <rect x="414" y="335" width="372" height="692" rx="88" fill="url(#glass)"/>
    <path d="M451 433 Q451 389 481 380" fill="none" stroke="#ffffff" stroke-opacity=".09" stroke-width="12" stroke-linecap="round"/>
    <rect x="477" y="163" width="246" height="151" rx="24" fill="url(#cap)"/>
    ${Array.from({length: 19}, (_, index) => `<path d="M${491 + index * 12} 180v115" stroke="#fff" stroke-opacity=".07" stroke-width="2"/>`).join("")}
    <rect x="431" y="506" width="338" height="300" rx="3" fill="url(#paper)"/>
    <g fill="#282a26" font-family="Georgia,serif" text-anchor="middle"><text x="600" y="591" font-size="49" letter-spacing="10">STILL</text></g>
    <g fill="#55574f" font-family="Arial,sans-serif" text-anchor="middle"><text x="600" y="632" font-size="12" letter-spacing="4">THE DAILY FORMULA</text><path d="M483 669h234" stroke="#8c8e83" stroke-width="1"/><text x="600" y="708" font-size="13" letter-spacing="2">LESS, BUT BETTER.</text><text x="600" y="762" font-size="12" letter-spacing="2">01 / 250 ML</text></g>
    ${kind === "promo" ? '<rect x="60" y="60" width="320" height="115" rx="4" fill="#141414"/><text x="220" y="137" text-anchor="middle" font-family="Arial,sans-serif" font-size="54" fill="white">20% OFF</text><text x="60" y="1120" font-family="Arial,sans-serif" font-size="20" fill="#555">PROMOTIONAL TEXT / REVIEW FIXTURE</text>' : ""}
    ${kind === "hand" ? '<path d="M960 1200L752 1011Q674 982 666 874L733 749L853 802L917 976L1120 1200Z" fill="#aaa49a"/><g fill="#c8c1b5" stroke="#9b958c" stroke-width="2"><rect x="642" y="715" width="240" height="64" rx="31"/><rect x="638" y="781" width="276" height="64" rx="31"/><rect x="641" y="847" width="282" height="64" rx="31"/><rect x="650" y="913" width="245" height="64" rx="31"/><rect x="786" y="634" width="68" height="208" rx="32"/></g><text x="60" y="65" font-family="Arial,sans-serif" font-size="19" fill="#555">SYNTHETIC HAND / ILLUSTRATED REVIEW FIXTURE</text>' : ""}
  </svg>`;
  await sharp(Buffer.from(svg)).png().toFile(path.join(output, `specshot-${kind}.png`));
}
console.log("Generated three deterministic SpecShot fixtures.");
