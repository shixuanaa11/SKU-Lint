/**
 * CIEDE2000 colour difference (ΔE00).
 *
 * Used by the AI Drift Diff mode to compare the dominant product colour of a
 * real photo against an AI-generated render. Implementation follows Sharma,
 * Wu & Dalal (2005), "The CIEDE2000 Color-Difference Formula".
 */

interface Lab {
  L: number;
  a: number;
  b: number;
}

export function rgbToLab(r: number, g: number, b: number): Lab {
  const normalize = (value: number) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };

  const rl = normalize(r);
  const gl = normalize(g);
  const bl = normalize(b);

  const x = rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375;
  const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
  const z = rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041;

  const white = [0.95047, 1.0, 1.08883] as const;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

  const fx = f(x / white[0]);
  const fy = f(y / white[1]);
  const fz = f(z / white[2]);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

const DEG = Math.PI / 180;

function hueDegrees(b: number, a: number): number {
  if (a === 0 && b === 0) return 0;
  const hue = Math.atan2(b, a) / DEG;
  return hue >= 0 ? hue : hue + 360;
}

function hueDifference(a: number, b: number): number {
  const diff = Math.abs(a - b);
  return diff <= 180 ? diff : 360 - diff;
}

export function deltaE2000(
  [r1, g1, b1]: [number, number, number],
  [r2, g2, b2]: [number, number, number],
): number {
  const lab1 = rgbToLab(r1, g1, b1);
  const lab2 = rgbToLab(r2, g2, b2);

  const kL = 1;
  const kC = 1;
  const kH = 1;

  const c1 = Math.hypot(lab1.a, lab1.b);
  const c2 = Math.hypot(lab2.a, lab2.b);
  const cMean = (c1 + c2) / 2;

  const g = 0.5 * (1 - Math.sqrt(cMean ** 7 / (cMean ** 7 + 25 ** 7)));
  const a1p = (1 + g) * lab1.a;
  const a2p = (1 + g) * lab2.a;

  const c1p = Math.hypot(a1p, lab1.b);
  const c2p = Math.hypot(a2p, lab2.b);

  const h1p = hueDegrees(lab1.b, a1p);
  const h2p = hueDegrees(lab2.b, a2p);

  const deltaLp = lab2.L - lab1.L;
  const deltaCp = c2p - c1p;

  let deltaHp = 0;
  if (c1p * c2p !== 0) {
    deltaHp = 2 * Math.sqrt(c1p * c2p) * Math.sin((hueDifference(h1p, h2p) * DEG) / 2);
  }

  const lMean = (lab1.L + lab2.L) / 2;
  const cpMean = (c1p + c2p) / 2;

  let hpMean = h1p + h2p;
  if (c1p * c2p !== 0) {
    const diff = Math.abs(h1p - h2p);
    if (diff <= 180) {
      hpMean = (h1p + h2p) / 2;
    } else if (h1p + h2p < 360) {
      hpMean = (h1p + h2p + 360) / 2;
    } else {
      hpMean = (h1p + h2p - 360) / 2;
    }
  }

  const t =
    1 -
    0.17 * Math.cos((hpMean - 30) * DEG) +
    0.24 * Math.cos(2 * hpMean * DEG) +
    0.32 * Math.cos((3 * hpMean + 6) * DEG) -
    0.2 * Math.cos((4 * hpMean - 63) * DEG);

  const deltaTheta = 30 * Math.exp(-(((hpMean - 275) / 25) ** 2));
  const rc = 2 * Math.sqrt(cpMean ** 7 / (cpMean ** 7 + 25 ** 7));
  const sl = 1 + (0.015 * (lMean - 50) ** 2) / Math.sqrt(20 + (lMean - 50) ** 2);
  const sc = 1 + 0.045 * cpMean;
  const sh = 1 + 0.015 * cpMean * t;
  const rt = -Math.sin(2 * deltaTheta * DEG) * rc;

  const lTerm = deltaLp / (kL * sl);
  const cTerm = deltaCp / (kC * sc);
  const hTerm = deltaHp / (kH * sh);

  return Math.sqrt(lTerm ** 2 + cTerm ** 2 + hTerm ** 2 + rt * cTerm * hTerm);
}

export function deltaEToSeverity(deltaE: number): "pass" | "warning" | "error" {
  if (deltaE > 10) return "error";
  if (deltaE > 5) return "warning";
  return "pass";
}
