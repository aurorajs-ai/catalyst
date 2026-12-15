/**
 * Colour maths for the mobile palettes: OKLCH (the format of the web palettes) to sRGB, with the
 * gamut mapping of CSS Color 4, plus the mixing and contrast helpers that Ionic's derived colours
 * and the contrast test need. Pure functions, no I/O.
 *
 * Written in-repo instead of adding a colour library: the repository has none as a direct
 * dependency (`colorjs.io` is only reachable through `sass-embedded`), and the whole need is this
 * file. The tests pin the output to colorjs.io 0.7.1.
 */

export type Srgb = [number, number, number];

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

type Triple = [number, number, number];

const OKLCH_PATTERN = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;

export const parseOklch = (value: string): Oklch => {
  const match = OKLCH_PATTERN.exec(value.trim());
  if (!match) throw new Error(`Unsupported colour "${value}": the web palettes must use oklch(L C H)`);
  return { l: Number(match[1]), c: Number(match[2]), h: Number(match[3]) };
};

const oklchToOklab = ({ l, c, h }: Oklch): Triple => {
  const radians = (h * Math.PI) / 180;
  return [l, c * Math.cos(radians), c * Math.sin(radians)];
};

const oklabToLinearSrgb = ([l, a, b]: Triple): Triple => {
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
};

const encodeGamma = (linear: number): number =>
  linear <= 0.0031308 ? 12.92 * linear : 1.055 * Math.abs(linear) ** (1 / 2.4) - 0.055;

const decodeGamma = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

const EPSILON = 1e-6;
const inGamut = (rgb: Triple): boolean => rgb.every((v) => v >= -EPSILON && v <= 1 + EPSILON);
const clip = (rgb: Triple): Triple => rgb.map((v) => Math.min(1, Math.max(0, v))) as Triple;
const linearOf = (color: Oklch): Triple => oklabToLinearSrgb(oklchToOklab(color));

const clipToOklab = (color: Oklch): Triple => {
  const [r, g, b] = clip(linearOf(color));
  // Oklab of the clipped linear colour, the space of the colour difference below
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const deltaEOk = (x: Triple, y: Triple): number => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);

const JUST_NOTICEABLE_DIFFERENCE = 0.02;
const SEARCH_PRECISION = 0.0001;

/**
 * CSS Color 4 gamut mapping: reduce the chroma by bisection until the clipped colour is closer to
 * the original than a just-noticeable difference, keeping lightness and hue.
 */
const mapToGamut = (origin: Oklch): Triple => {
  if (origin.l >= 1) return [1, 1, 1];
  if (origin.l <= 0) return [0, 0, 0];
  if (inGamut(linearOf(origin))) return linearOf(origin);

  const originLab = oklchToOklab(origin);
  let clipped = clip(linearOf(origin));
  if (deltaEOk(clipToOklab(origin), originLab) < JUST_NOTICEABLE_DIFFERENCE) return clipped;

  let min = 0;
  let max = origin.c;
  let minInGamut = true;
  while (max - min > SEARCH_PRECISION) {
    const current: Oklch = { ...origin, c: (min + max) / 2 };
    const currentLinear = linearOf(current);
    if (minInGamut && inGamut(currentLinear)) {
      min = current.c;
      continue;
    }
    clipped = clip(currentLinear);
    const difference = deltaEOk(clipToOklab(current), oklchToOklab(current));
    if (difference < JUST_NOTICEABLE_DIFFERENCE) {
      if (JUST_NOTICEABLE_DIFFERENCE - difference < SEARCH_PRECISION) return clipped;
      minInGamut = false;
      min = current.c;
    } else {
      max = current.c;
    }
  }
  return clipped;
};

export const oklchToSrgb = (color: Oklch): Srgb =>
  mapToGamut(color).map((linear) => Math.round(Math.min(1, Math.max(0, encodeGamma(linear))) * 255)) as Srgb;

export const toHex = (rgb: Srgb): string => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** `share` is the weight of `to`: 0 gives `from`, 1 gives `to`. */
export const mixSrgb = (from: Srgb, to: Srgb, share: number): Srgb =>
  from.map((v, i) => Math.round(v + (to[i]! - v) * share)) as Srgb;

const relativeLuminance = (rgb: Srgb): number => {
  const [r, g, b] = rgb.map((v) => decodeGamma(v / 255)) as Triple;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG 2.1 contrast ratio, from 1 to 21. */
export const contrastRatio = (a: Srgb, b: Srgb): number => {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
};

const BLACK: Srgb = [0, 0, 0];
const WHITE: Srgb = [255, 255, 255];

/** Ionic's `-shade`: the colour mixed with 12% of black. */
export const shadeOf = (rgb: Srgb): Srgb => mixSrgb(rgb, BLACK, 0.12);

/** Ionic's `-tint`: the colour mixed with 10% of white. */
export const tintOf = (rgb: Srgb): Srgb => mixSrgb(rgb, WHITE, 0.1);

/** Black or white, whichever reads better on `rgb`. */
export const contrastColorOf = (rgb: Srgb): Srgb =>
  contrastRatio(rgb, WHITE) >= contrastRatio(rgb, BLACK) ? WHITE : BLACK;
