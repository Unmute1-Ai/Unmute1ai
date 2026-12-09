// Generates the 26 ASL manual-alphabet handshape SVGs in public/hands/.
// Original stylized line drawings drawn parametrically — no copied assets.
// Run: node scripts/generate-hands.mjs  (or npm run generate:hands)

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "hands");

const W = 200;
const H = 240;
const STROKE = "#44403c";
const ACCENT = "#d97706";

// Palm geometry: rounded rect the finger bases and wrist tuck under.
const PALM = { x: 70, y: 136, w: 60, h: 76, rx: 18 };
const FINGER_BASES = [82, 95, 108, 121].map((x) => ({ x, y: 142 }));
const THUMB_BASE = { x: 74, y: 196 };

/**
 * Finger spec: angle in degrees from vertical (positive leans right),
 * length in px, curl 0 (straight) .. 1 (folded back down).
 */
function fingerPath(base, { angle = 0, len = 60, curl = 0, width = 13 }) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const l1 = len * 0.55;
  const l2 = len * 0.45;
  const dir = (a) => ({
    x: Math.sin(rad(a)),
    y: -Math.cos(rad(a)),
  });
  const d1 = dir(angle);
  const mid = { x: base.x + d1.x * l1, y: base.y + d1.y * l1 };
  let tip;
  let path;
  if (curl <= 0.01) {
    tip = { x: base.x + d1.x * len, y: base.y + d1.y * len };
    path = `M ${base.x} ${base.y} L ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`;
  } else {
    // Bend the distal segment downward by up to ~150°.
    const bendAngle = angle + curl * 150;
    const d2 = dir(bendAngle);
    tip = { x: mid.x + d2.x * l2, y: mid.y + d2.y * l2 };
    path = `M ${base.x} ${base.y} L ${mid.x.toFixed(1)} ${mid.y.toFixed(1)} L ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`;
  }
  return {
    path,
    width,
  };
}

function palmSvg() {
  return `<rect x="${PALM.x}" y="${PALM.y}" width="${PALM.w}" height="${PALM.h}" rx="${PALM.rx}" fill="#fafaf9" stroke="${STROKE}" stroke-width="4"/>`;
}

function wristSvg() {
  const cx = PALM.x + PALM.w / 2;
  return `<path d="M ${cx - 16} ${PALM.y + PALM.h} L ${cx - 14} ${H - 8}" stroke="${STROKE}" stroke-width="4" stroke-linecap="round"/>
<path d="M ${cx + 16} ${PALM.y + PALM.h} L ${cx + 14} ${H - 8}" stroke="${STROKE}" stroke-width="4" stroke-linecap="round"/>`;
}

function svgDocument(inner, trail = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-hidden="true">
<g stroke-linecap="round" stroke-linejoin="round" fill="none">
${trail}${inner}
</g>
</svg>
`;
}

function renderHand({ fingers, thumb, trail }) {
  const fingerMarkup = fingers
    .map((spec, i) => {
      const { path, width } = fingerPath(FINGER_BASES[i], spec);
      return `<path d="${path}" stroke="${STROKE}" stroke-width="${width}"/>`;
    })
    .join("\n");
  const thumbMarkup = thumb
    ? (() => {
        const { path, width } = fingerPath(THUMB_BASE, { ...thumb, width: 14 });
        return `<path d="${path}" stroke="${STROKE}" stroke-width="${width}"/>`;
      })()
    : "";
  return svgDocument(`${fingerMarkup}\n${thumbMarkup}\n${palmSvg()}\n${wristSvg()}`, trail ?? "");
}

// Motion trails for J (pinky hooks a J shape) and Z (index draws a Z),
// drawn dashed in the accent color with an arrow head.
const J_TRAIL = `<path d="M 128 84 C 150 104, 150 140, 122 148 C 100 154, 96 176, 118 184" stroke="${ACCENT}" stroke-width="4" stroke-dasharray="7 7"/>
<path d="M 110 176 L 120 185 L 108 190" stroke="${ACCENT}" stroke-width="4"/>`;
const Z_TRAIL = `<path d="M 60 80 L 150 80 L 60 150 L 150 150" stroke="${ACCENT}" stroke-width="4" stroke-dasharray="7 7"/>
<path d="M 136 140 L 150 150 L 136 160" stroke="${ACCENT}" stroke-width="4"/>`;

const UP = (len, angle = 0, curl = 0) => ({ len, angle, curl });

// Per-letter handshape configs (stylized, right hand).
const LETTERS = {
  A: { fingers: [UP(30, 0, 0.95), UP(30, 0, 0.95), UP(30, 0, 0.95), UP(30, 0, 0.95)], thumb: { angle: 12, len: 40, curl: 0 } },
  B: { fingers: [UP(66), UP(66), UP(64), UP(58, 6)], thumb: { angle: 55, len: 34, curl: 0.7 } },
  C: { fingers: [UP(56, 4, 0.55), UP(56, 2, 0.55), UP(54, 0, 0.55), UP(48, -2, 0.55)], thumb: { angle: 48, len: 40, curl: 0.5 } },
  D: { fingers: [UP(66), UP(30, 0, 0.95), UP(30, 0, 0.95), UP(28, 0, 0.95)], thumb: { angle: 14, len: 34, curl: 0.4 } },
  E: { fingers: [UP(38, 0, 1), UP(38, 0, 1), UP(36, 0, 1), UP(32, 0, 1)], thumb: { angle: 40, len: 30, curl: 0.85 } },
  F: { fingers: [UP(32, 0, 0.85), UP(62), UP(60), UP(54, 6)], thumb: { angle: 34, len: 34, curl: 0.7 } },
  G: { fingers: [UP(62, 88), UP(30, 0, 0.95), UP(30, 0, 0.95), UP(28, 0, 0.95)], thumb: { angle: 80, len: 34, curl: 0.2 } },
  H: { fingers: [UP(64), UP(64, 3), UP(24, 0, 0.95), UP(24, 0, 0.95)], thumb: { angle: 50, len: 28, curl: 0.8 } },
  I: { fingers: [UP(28, 0, 0.95), UP(28, 0, 0.95), UP(28, 0, 0.95), UP(60)], thumb: { angle: 52, len: 32, curl: 0.7 } },
  J: { fingers: [UP(28, 0, 0.95), UP(28, 0, 0.95), UP(28, 0, 0.95), UP(60)], thumb: { angle: 52, len: 32, curl: 0.7 }, trail: J_TRAIL },
  K: { fingers: [UP(62, 8), UP(62, -6)], thumb: { angle: 0, len: 36, curl: 0 }, extraFingers: [UP(26, 0, 0.95), UP(26, 0, 0.95)] },
  L: { fingers: [UP(68), UP(28, 0, 0.95), UP(28, 0, 0.95), UP(26, 0, 0.95)], thumb: { angle: -72, len: 48, curl: 0 } },
  M: { fingers: [UP(36, 0, 1), UP(36, 0, 1), UP(36, 0, 1), UP(30, 0, 0.95)], thumb: { angle: 38, len: 26, curl: 0.95 } },
  N: { fingers: [UP(36, 0, 1), UP(36, 0, 1), UP(26, 0, 0.95), UP(26, 0, 0.95)], thumb: { angle: 38, len: 26, curl: 0.95 } },
  O: { fingers: [UP(46, 6, 0.8), UP(46, 3, 0.8), UP(44, 0, 0.8), UP(40, -2, 0.8)], thumb: { angle: 44, len: 34, curl: 0.6 } },
  P: { fingers: [UP(58, 168, 0.15), UP(58, 174, 0.15), UP(28, 0, 0.95), UP(28, 0, 0.95)], thumb: { angle: 20, len: 32, curl: 0.3 } },
  Q: { fingers: [UP(60, 172, 0.1), UP(30, 0, 0.95), UP(30, 0, 0.95), UP(28, 0, 0.95)], thumb: { angle: 80, len: 30, curl: 0.2 } },
  R: { fingers: [UP(66, 3), UP(66, -3), UP(28, 0, 0.95), UP(26, 0, 0.95)], thumb: { angle: 50, len: 28, curl: 0.8 } },
  S: { fingers: [UP(30, 0, 0.95), UP(30, 0, 0.95), UP(30, 0, 0.95), UP(30, 0, 0.95)], thumb: { angle: 60, len: 30, curl: 0.6 } },
  T: { fingers: [UP(30, 0, 0.95), UP(30, 0, 0.95), UP(30, 0, 0.95), UP(30, 0, 0.95)], thumb: { angle: 8, len: 34, curl: 0.1 } },
  U: { fingers: [UP(66), UP(66, 2), UP(24, 0, 0.95), UP(24, 0, 0.95)], thumb: { angle: 55, len: 30, curl: 0.75 } },
  V: { fingers: [UP(66, 9), UP(66, -9), UP(24, 0, 0.95), UP(24, 0, 0.95)], thumb: { angle: 55, len: 30, curl: 0.75 } },
  W: { fingers: [UP(64, 11), UP(66, 0), UP(62, -11), UP(24, 0, 0.95)], thumb: { angle: 55, len: 28, curl: 0.8 } },
  X: { fingers: [UP(48, 0, 0.55), UP(28, 0, 0.95), UP(28, 0, 0.95), UP(26, 0, 0.95)], thumb: { angle: 52, len: 30, curl: 0.75 } },
  Y: { fingers: [UP(28, 0, 0.95), UP(28, 0, 0.95), UP(28, 0, 0.95), UP(58)], thumb: { angle: -68, len: 50, curl: 0 } },
  Z: { fingers: [UP(52, 55, 0.5), UP(28, 0, 0.95), UP(28, 0, 0.95), UP(26, 0, 0.95)], thumb: { angle: 30, len: 30, curl: 0.5 }, trail: Z_TRAIL },
};

mkdirSync(OUT_DIR, { recursive: true });

for (const [letter, spec] of Object.entries(LETTERS)) {
  const fingers = spec.fingers;
  // K and P hold a four-finger hand: extend with the folded pair.
  if (spec.extraFingers) fingers.push(...spec.extraFingers);
  while (fingers.length < 4) fingers.push(UP(28, 0, 0.95));
  const svg = renderHand({ fingers, thumb: spec.thumb, trail: spec.trail });
  writeFileSync(join(OUT_DIR, `${letter}.svg`), svg);
}

console.log(`Wrote ${Object.keys(LETTERS).length} handshape SVGs to ${OUT_DIR}`);
