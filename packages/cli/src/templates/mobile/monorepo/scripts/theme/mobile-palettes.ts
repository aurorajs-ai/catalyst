#!/usr/bin/env tsx
/**
 * Web palettes → Ionic palettes for the mobile application.
 *
 * Reads the `.theme-*` blocks of `frontend/src/styles.css` (OKLCH, light under `:root`, dark under
 * `:root.dark`) and writes the Ionic colour variables of each one, light and dark, so one brand
 * definition serves both applications.
 *
 * Usage: pnpm theme:mobile
 *
 * The transform is pure; only `main` touches the file system. A drift test regenerates the output
 * and compares it with the committed files (HR-ARTIFACTS-001).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  contrastColorOf,
  contrastRatio,
  mixSrgb,
  oklchToSrgb,
  parseOklch,
  shadeOf,
  tintOf,
  toHex,
  type Srgb,
} from './color.ts';

/** A web token name (without `--`) and its value, as written in `styles.css`. */
export type Tokens = Record<string, string>;

export interface WebPalette {
  id: string;
  /** Tokens in force in light mode: the base blocks, then the palette block. */
  light: Tokens;
  /** Tokens in force in dark mode: the base blocks, then the palette's light and dark blocks. */
  dark: Tokens;
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const WEB_STYLES = resolve(ROOT, 'frontend/src/styles.css');
export const PALETTES_CSS = resolve(ROOT, 'mobile/src/themes/palettes.generated.css');
export const PALETTES_TS = resolve(ROOT, 'mobile/src/themes/palettes.generated.ts');

const COMMAND = 'pnpm theme:mobile';
const SOURCE = 'frontend/src/styles.css';

const BLOCK = /^(:root(?:\.dark)?(?: \.theme-([a-z0-9-]+))?)\s*\{([^{}]*)\}/gm;

const declarationsOf = (body: string): Tokens =>
  Object.fromEntries([...body.matchAll(/^\s*--([a-z0-9-]+):\s*([^;]+);/gm)].map(([, name, value]) => [name!, value!.trim().replace(/\s+/g, ' ')]));

export const parseWebPalettes = (css: string): WebPalette[] => {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const base = { light: {} as Tokens, dark: {} as Tokens };
  const blocks = new Map<string, { light?: Tokens; dark?: Tokens }>();

  for (const [, selector, id, body] of withoutComments.matchAll(BLOCK)) {
    const mode = selector!.startsWith(':root.dark') ? 'dark' : 'light';
    const tokens = declarationsOf(body!);
    if (!id) {
      Object.assign(base[mode], tokens);
      continue;
    }
    blocks.set(id, { ...blocks.get(id), [mode]: tokens });
  }

  return [...blocks].map(([id, { light, dark }]) => {
    if (!light || !dark) throw new Error(`The web palette "${id}" needs a light and a dark block in ${SOURCE}`);
    return {
      id,
      light: { ...base.light, ...light },
      dark: { ...base.light, ...base.dark, ...light, ...dark },
    };
  });
};

/** Ionic colour → the web token that supplies it. */
const IONIC_COLORS: Record<string, string> = {
  primary: 'primary',
  secondary: 'secondary',
  tertiary: 'accent',
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
  light: 'muted',
  medium: 'muted-foreground',
  dark: 'foreground',
};

const STEPS = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950];

// Ionic draws its own secondary text (alert message, second line of an item, helper text) with the
// steps from 550 up, so they must read on every surface, not just follow the linear ramp.
const TEXT_STEPS_FROM = 550;
const MINIMUM_CONTRAST = 4.5;
// WCAG 1.4.11: the boundary of a control must stand out from its surroundings
const MINIMUM_BOUNDARY_CONTRAST = 3;

/** The smallest share of the way from the background to the text colour that reads on every surface. */
const readableShare = (text: Srgb, surfaces: Srgb[]): number => {
  const background = surfaces[0]!;
  for (let share = 0.5; share < 1; share += 0.005) {
    const color = mixSrgb(background, text, share);
    if (surfaces.every((surface) => contrastRatio(color, surface) >= MINIMUM_CONTRAST)) return share;
  }
  return 1;
};

/**
 * The colour itself when it already reads on every surface; otherwise the nearest point on the way to
 * the text colour that does. The web value is never touched when it passes.
 */
const readableOn = (color: Srgb, text: Srgb, surfaces: Srgb[], minimum = MINIMUM_CONTRAST): Srgb => {
  const reads = (candidate: Srgb): boolean => surfaces.every((surface) => contrastRatio(candidate, surface) >= minimum);
  if (reads(color)) return color;
  for (let share = 0.005; share < 1; share += 0.005) {
    const candidate = mixSrgb(color, text, share);
    if (reads(candidate)) return candidate;
  }
  return text;
};

const channels = (rgb: Srgb): string => rgb.join(', ');

const srgbOf = (tokens: Tokens, name: string): Srgb => {
  const value = tokens[name];
  if (!value) throw new Error(`The web palette has no --${name}`);
  return oklchToSrgb(parseOklch(value));
};

/** The Ionic variables of one palette in one mode, in a stable order. */
export const ionicVariables = (tokens: Tokens): [string, string][] => {
  const variables: [string, string][] = [];
  const colorForms = (name: string, rgb: Srgb): void => {
    variables.push([`--ion-${name}`, toHex(rgb)], [`--ion-${name}-rgb`, channels(rgb)]);
  };

  const background = srgbOf(tokens, 'background');
  const text = srgbOf(tokens, 'foreground');
  const surfaces = ['background', 'card', 'popover'].map((name) => srgbOf(tokens, name));
  // Secondary text (placeholder, tab label, medium) is the web muted text, moved only as far as it needs.
  const mutedText = readableOn(srgbOf(tokens, 'muted-foreground'), text, surfaces);

  for (const [ionic, web] of Object.entries(IONIC_COLORS)) {
    const rgb = ionic === 'medium' ? mutedText : srgbOf(tokens, web);
    const contrast = contrastColorOf(rgb);
    colorForms(`color-${ionic}`, rgb);
    variables.push(
      [`--ion-color-${ionic}-contrast`, toHex(contrast)],
      [`--ion-color-${ionic}-contrast-rgb`, channels(contrast)],
      [`--ion-color-${ionic}-shade`, toHex(shadeOf(rgb))],
      [`--ion-color-${ionic}-tint`, toHex(tintOf(rgb))],
    );
  }

  // Ionic paints text with the brand colours (alert buttons, outline and clear buttons, focused
  // labels, error text, select options). The fills stay the web value; these are their text forms.
  for (const name of ['primary', 'danger']) {
    variables.push([`--au-color-${name}-text`, toHex(readableOn(srgbOf(tokens, IONIC_COLORS[name]!), text, surfaces))]);
  }

  // The web border is a hairline for cards and dividers. The edge of an input or a select is what
  // tells the user where to type, so it is the web border moved only as far as it needs.
  variables.push([
    '--au-color-control-border',
    toHex(readableOn(srgbOf(tokens, 'border'), text, surfaces, MINIMUM_BOUNDARY_CONTRAST)),
  ]);

  colorForms('background-color', background);
  colorForms('text-color', text);
  const textFloor = readableShare(text, surfaces);
  for (const step of STEPS) {
    const share = step >= TEXT_STEPS_FROM ? Math.max(step / 1000, textFloor) : step / 1000;
    variables.push([`--ion-color-step-${step}`, toHex(mixSrgb(background, text, share))]);
  }

  const border = toHex(srgbOf(tokens, 'border'));
  const card = toHex(srgbOf(tokens, 'card'));
  const cardText = toHex(srgbOf(tokens, 'card-foreground'));
  variables.push(
    ['--ion-border-color', border],
    ['--ion-item-border-color', border],
    ['--ion-toolbar-border-color', border],
    ['--ion-item-background', card],
    ['--ion-item-color', cardText],
    ['--ion-card-background', card],
    ['--ion-card-color', cardText],
    ['--ion-toolbar-background', card],
    ['--ion-toolbar-color', cardText],
    ['--ion-tab-bar-background', card],
    ['--ion-tab-bar-color', toHex(mutedText)],
    ['--ion-overlay-background-color', toHex(srgbOf(tokens, 'popover'))],
    ['--ion-placeholder-color', toHex(mutedText)],
  );

  const font = tokens['font-sans'];
  if (!font) throw new Error('The web palette has no --font-sans');
  variables.push(['--ion-font-family', font]);
  return variables;
};

const block = (selector: string, scheme: 'light' | 'dark', tokens: Tokens, indent: string): string => {
  const lines = [`${indent}${selector} {`, `${indent}  color-scheme: ${scheme};`];
  for (const [name, value] of ionicVariables(tokens)) lines.push(`${indent}  ${name}: ${value};`);
  lines.push(`${indent}}`);
  return lines.join('\n');
};

export const renderPalettesCss = (palettes: WebPalette[]): string => {
  const sections = palettes.flatMap(({ id, light, dark }) => {
    const selector = `[data-palette='${id}']`;
    return [
      block(selector, 'light', light, ''),
      `@media (prefers-color-scheme: dark) {\n${block(selector, 'dark', dark, '  ')}\n}`,
    ];
  });
  return [
    `/* Generated by scripts/theme/mobile-palettes.ts from ${SOURCE}. Do not edit: run \`${COMMAND}\`. */`,
    ...sections,
    '',
  ].join('\n\n').replace(/\n\n$/, '\n');
};

export const renderPaletteIdsTs = (palettes: WebPalette[]): string => {
  const ids = palettes.map(({ id }) => `'${id}'`);
  const oneLine = `export const PALETTE_IDS = [${ids.join(', ')}] as const;`;
  // Prettier's layout, so the committed file survives `pnpm --filter aurora-mobile format`
  const declaration = oneLine.length <= 100 ? oneLine : `export const PALETTE_IDS = [\n${ids.map((id) => `  ${id},`).join('\n')}\n] as const;`;
  return [
    `// Generated by scripts/theme/mobile-palettes.ts from ${SOURCE}. Do not edit: run \`${COMMAND}\`.`,
    declaration,
    'export type PaletteId = (typeof PALETTE_IDS)[number];',
    '',
  ].join('\n');
};

export const generate = (css: string): { css: string; ts: string } => {
  const palettes = parseWebPalettes(css);
  if (palettes.length === 0) throw new Error(`No \`.theme-*\` palette found in ${SOURCE}`);
  return { css: renderPalettesCss(palettes), ts: renderPaletteIdsTs(palettes) };
};

const main = (): void => {
  const output = generate(readFileSync(WEB_STYLES, 'utf8'));
  writeFileSync(PALETTES_CSS, output.css);
  writeFileSync(PALETTES_TS, output.ts);
  console.log(`Wrote ${PALETTES_CSS}\nWrote ${PALETTES_TS}`);
};

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
