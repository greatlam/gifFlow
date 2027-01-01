import type { ColorAdjustments, HslBandKey } from "../types/giflow";
import { hasHslAdjust } from "../types/giflow";

// Hue center in degrees (0-360) and influence half-width for each of the 8 HSL bands
const HSL_BAND_CENTERS: { key: HslBandKey; center: number; width: number }[] = [
  { key: "red", center: 0, width: 32 },
  { key: "orange", center: 30, width: 28 },
  { key: "yellow", center: 60, width: 34 },
  { key: "green", center: 120, width: 48 },
  { key: "cyan", center: 180, width: 42 },
  { key: "blue", center: 240, width: 42 },
  { key: "purple", center: 278, width: 34 },
  { key: "magenta", center: 322, width: 34 },
];

function computeGlobalAffine(color: ColorAdjustments) {
  const bShift = (Math.max(0, Math.min(100, color.blackLevel)) / 100) * 0.35;
  const kB = 1 / (1 - bShift);
  const cf = 1 + Math.max(-100, Math.min(100, color.contrast)) / 100;
  const sf = 1 + Math.max(-100, Math.min(100, color.saturation)) / 100;

  const a = cf * kB;
  const off = 0.5 * (1 - cf) - cf * kB * bShift;

  const lr = 0.2126;
  const lg = 0.7152;
  const lb = 0.0722;

  return {
    m00: (sf + (1 - sf) * lr) * a,
    m01: (1 - sf) * lg * a,
    m02: (1 - sf) * lb * a,
    m10: (1 - sf) * lr * a,
    m11: (sf + (1 - sf) * lg) * a,
    m12: (1 - sf) * lb * a,
    m20: (1 - sf) * lr * a,
    m21: (1 - sf) * lg * a,
    m22: (sf + (1 - sf) * lb) * a,
    off,
  };
}

/**
 * Zero-overhead SVG color matrix for global contrast / saturation / black level.
 */
export function buildSvgColorMatrix(color: ColorAdjustments): string {
  const m = computeGlobalAffine(color);
  const f = (n: number) => n.toFixed(4);
  return [
    `${f(m.m00)} ${f(m.m01)} ${f(m.m02)} 0 ${f(m.off)}`,
    `${f(m.m10)} ${f(m.m11)} ${f(m.m12)} 0 ${f(m.off)}`,
    `${f(m.m20)} ${f(m.m21)} ${f(m.m22)} 0 ${f(m.off)}`,
    "0 0 0 1 0",
  ].join(" ");
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  return [h * 60, s, l];
}

function hueToRgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s <= 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hk = ((h % 360) + 360) % 360 / 360;
  return [
    hueToRgb(p, q, hk + 1 / 3),
    hueToRgb(p, q, hk),
    hueToRgb(p, q, hk - 1 / 3),
  ];
}

function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * Applies global contrast/saturation/blackLevel AND per-band 8-color HSL adjustments
 * directly to Canvas ImageData RGBA bytes.
 */
export function applyColorToImageData(
  data: Uint8ClampedArray,
  color: ColorAdjustments
): void {
  const hasGlobal =
    color.contrast !== 0 || color.saturation !== 0 || color.blackLevel !== 0;
  const useHsl = hasHslAdjust(color);
  if (!hasGlobal && !useHsl) return;

  const m = computeGlobalAffine(color);
  const off255 = m.off * 255;

  // Precompute only non-zero HSL bands for maximum speed
  const activeBands = useHsl
    ? HSL_BAND_CENTERS.filter((b) => {
        const v = color.hsl[b.key];
        return v.h !== 0 || v.s !== 0 || v.l !== 0;
      }).map((b) => ({
        ...b,
        dh: (color.hsl[b.key].h / 100) * 35, // max ±35° hue shift
        ds: color.hsl[b.key].s / 100,        // -1 ~ +1 sat multiplier/delta
        dl: (color.hsl[b.key].l / 100) * 0.45,
      }))
    : [];

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (hasGlobal) {
      const nr = m.m00 * r + m.m01 * g + m.m02 * b + off255;
      const ng = m.m10 * r + m.m11 * g + m.m12 * b + off255;
      const nb = m.m20 * r + m.m21 * g + m.m22 * b + off255;
      r = nr < 0 ? 0 : nr > 255 ? 255 : nr;
      g = ng < 0 ? 0 : ng > 255 ? 255 : ng;
      b = nb < 0 ? 0 : nb > 255 ? 255 : nb;
    }

    if (activeBands.length > 0) {
      let [h, s, l] = rgbToHsl(r / 255, g / 255, b / 255);
      // Skip pure grays/blacks/whites to avoid noisy hue tinting
      if (s > 0.03) {
        let dhTotal = 0;
        let dsTotal = 0;
        let dlTotal = 0;
        for (let k = 0; k < activeBands.length; k++) {
          const band = activeBands[k];
          const dist = hueDistance(h, band.center);
          if (dist < band.width) {
            // Smooth cosine bell falloff
            const t = dist / band.width;
            const w = 0.5 * (1 + Math.cos(Math.PI * t));
            dhTotal += band.dh * w;
            dsTotal += band.ds * w;
            dlTotal += band.dl * w;
          }
        }
        if (dhTotal !== 0 || dsTotal !== 0 || dlTotal !== 0) {
          h += dhTotal;
          s = dsTotal >= 0 ? s + (1 - s) * dsTotal * s * 1.4 : s * (1 + dsTotal);
          s = s < 0 ? 0 : s > 1 ? 1 : s;
          l += dlTotal * (0.25 + 0.75 * s);
          l = l < 0 ? 0 : l > 1 ? 1 : l;
          const [rr, gg, bb] = hslToRgb(h, s, l);
          r = rr * 255;
          g = gg * 255;
          b = bb * 255;
        }
      }
    }

    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
}
