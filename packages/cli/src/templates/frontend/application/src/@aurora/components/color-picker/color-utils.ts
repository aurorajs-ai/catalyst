/**
 * Pure color-conversion utilities — ported from the design handoff reference
 * (`design_handoff_color_picker/Color Picker Input.dc.html`, `<script type="text/x-dc">`).
 *
 * All functions are framework-agnostic: no Angular dependencies, no side effects.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Hsv {
  h: number; // 0–360
  s: number; // 0–100
  v: number; // 0–100
}

// ─── Conversion ───────────────────────────────────────────────────────────────

/**
 * Convert HSV (h: 0–360, s: 0–100, v: 0–100) to RGB (each 0–255).
 * Uses the 6-sector algorithm; channels are rounded to integers.
 */
export function hsvToRgb(h: number, s: number, v: number): Rgb {
  const sNorm = s / 100;
  const vNorm = v / 100;
  const c = vNorm * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vNorm - c;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

/**
 * Convert RGB (each 0–255) to HSV (h: 0–360, s: 0–100, v: 0–100).
 * h/s/v are rounded to integers.
 */
export function rgbToHsv(r: number, g: number, b: number): Hsv {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const d = max - min;

  let h = 0;

  if (d !== 0) {
    if (max === rNorm) {
      h = ((gNorm - bNorm) / d) % 6;
    } else if (max === gNorm) {
      h = (bNorm - rNorm) / d + 2;
    } else {
      h = (rNorm - gNorm) / d + 4;
    }

    h *= 60;
    if (h < 0) {
      h += 360;
    }
  }

  return {
    h: Math.round(h),
    s: Math.round(max !== 0 ? (d / max) * 100 : 0),
    v: Math.round(max * 100),
  };
}

/**
 * Convert RGB (each 0–255) to an uppercase `#RRGGBB` hex string.
 * Values are clamped to [0, 255] before conversion.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number): number => Math.max(0, Math.min(255, n));
  const toHex = (n: number): string => clamp(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Parse a hex string (with or without leading `#`) into `{r, g, b}`.
 * Returns `null` if the string is not a valid 6-digit hex.
 */
export function hexToRgb(hex: string): Rgb | null {
  let x = (hex ?? '').trim();
  if (x[0] !== '#') {
    x = `#${x}`;
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(x)) {
    return null;
  }
  const n = parseInt(x.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/**
 * Parse a hex string (with or without `#`) to an uppercase `#RRGGBB` string.
 * Returns `null` if the input is not a valid 6-digit hex.
 */
export function parseHex(text: string | null | undefined): string | null {
  let x = (text ?? '').trim();
  if (x[0] !== '#') {
    x = `#${x}`;
  }
  return /^#[0-9a-fA-F]{6}$/.test(x) ? x.toUpperCase() : null;
}

/**
 * Parse any color string — a hex (`#RRGGBB` or `RRGGBB`) or a numeric
 * `r, g, b` triplet (comma/space-separated, or `rgb(r, g, b)` format).
 * Returns `{r, g, b}` on success, `null` on failure.
 */
export function parseAny(text: string | null | undefined): Rgb | null {
  const hexResult = parseHex(text);
  if (hexResult !== null) {
    return hexToRgb(hexResult);
  }

  const match = (text ?? '').match(/(\d{1,3})\D+(\d{1,3})\D+(\d{1,3})/);
  if (match) {
    const r = Number(match[1]);
    const g = Number(match[2]);
    const b = Number(match[3]);
    if (r < 256 && g < 256 && b < 256) {
      return { r, g, b };
    }
  }

  return null;
}

// ─── Convenience helpers ──────────────────────────────────────────────────────

/** Convert an HSV object to uppercase `#RRGGBB` hex. */
export function hsvToHex(hsv: Hsv): string {
  const { r, g, b } = hsvToRgb(hsv.h, hsv.s, hsv.v);
  return rgbToHex(r, g, b);
}

/** Convert an HSV object to a CSS `rgb(r, g, b)` string. */
export function hsvToRgbString(hsv: Hsv): string {
  const { r, g, b } = hsvToRgb(hsv.h, hsv.s, hsv.v);
  return `rgb(${r}, ${g}, ${b})`;
}
