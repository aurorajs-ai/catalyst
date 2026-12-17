import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { contrastRatio, type Srgb } from './color.ts';
import { PALETTES_CSS } from './mobile-palettes.ts';

const MINIMUM = 4.5;
// WCAG 1.4.11: the boundary of a control against what surrounds it
const MINIMUM_BOUNDARY = 3;

type Variables = Map<string, string>;

interface ShippedPalette {
  id: string;
  light: Variables;
  dark: Variables;
}

const variablesOf = (body: string): Variables =>
  new Map([...body.matchAll(/^\s*(--[a-z0-9-]+): ([^;]+);/gm)].map(([, name, value]) => [name!, value!]));

/** Reads the palettes the way the application ships them: from the generated stylesheet. */
const readShippedPalettes = (css: string): ShippedPalette[] => {
  const dark = new Map<string, Variables>();
  for (const [, id, body] of css.matchAll(/@media \(prefers-color-scheme: dark\) \{\s*\[data-palette='([^']+)'\] \{([^}]*)\}/g)) {
    dark.set(id!, variablesOf(body!));
  }
  return [...css.matchAll(/^\[data-palette='([^']+)'\] \{([^}]*)\}/gm)].map(([, id, body]) => ({
    id: id!,
    light: variablesOf(body!),
    dark: dark.get(id!) ?? new Map(),
  }));
};

const rgbOf = (variables: Variables, name: string): Srgb => {
  const hex = variables.get(name);
  assert.ok(hex, `${name} is not in the palette`);
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const IONIC_COLORS = ['primary', 'secondary', 'tertiary', 'success', 'warning', 'danger', 'light', 'medium', 'dark'];

const SURFACES: [string, string][] = [
  ['--ion-background-color', 'page'],
  ['--ion-item-background', 'item and card'],
  ['--ion-toolbar-background', 'toolbar'],
  ['--ion-overlay-background-color', 'dialog and sheet'],
];

/** The text/background combinations the theme puts on screen. */
const PAIRS: { name: string; text: string; background: string }[] = [
  { name: 'text on page', text: '--ion-text-color', background: '--ion-background-color' },
  { name: 'text on item and card', text: '--ion-item-color', background: '--ion-item-background' },
  { name: 'text on toolbar', text: '--ion-toolbar-color', background: '--ion-toolbar-background' },
  { name: 'text on dialog and sheet', text: '--ion-text-color', background: '--ion-overlay-background-color' },
  { name: 'placeholder on page', text: '--ion-placeholder-color', background: '--ion-background-color' },
  { name: 'placeholder on item and card', text: '--ion-placeholder-color', background: '--ion-item-background' },
  { name: 'secondary text on dialog', text: '--ion-color-medium', background: '--ion-overlay-background-color' },
  { name: 'tab label on tab bar', text: '--ion-tab-bar-color', background: '--ion-tab-bar-background' },
  // Ionic draws its own secondary text with these steps: the alert message (550), the second line
  // of a list item (600), helper text (700), the labels of radios and checkboxes (850).
  ...[550, 600, 650, 700, 850].flatMap((step) => [
    { name: `step-${step} text on page`, text: `--ion-color-step-${step}`, background: '--ion-background-color' },
    { name: `step-${step} text on item and card`, text: `--ion-color-step-${step}`, background: '--ion-item-background' },
    {
      name: `step-${step} text on dialog and sheet`,
      text: `--ion-color-step-${step}`,
      background: '--ion-overlay-background-color',
    },
  ]),
  // Medium is the secondary-text colour (ion-text, ion-note, placeholders): it is text on every surface.
  ...SURFACES.map(([surface, name]) => ({
    name: `medium text on ${name}`,
    text: '--ion-color-medium',
    background: surface,
  })),
  // Ionic paints text with the brand colours (alert buttons, outline and clear buttons, focused
  // labels, error text, select options). The readable text forms replace them there.
  ...['primary', 'danger'].flatMap((color) =>
    SURFACES.map(([surface, name]) => ({
      name: `${color} text on ${name}`,
      text: `--au-color-${color}-text`,
      background: surface,
    })),
  ),
  // A toast that has no colour is an inverted surface: its text and its buttons read on step-800.
  { name: 'toast text on toast', text: '--ion-color-step-50', background: '--ion-color-step-800' },
  { name: 'toast button on toast', text: '--ion-color-step-100', background: '--ion-color-step-800' },
  ...IONIC_COLORS.map((color) => ({
    name: `${color} contrast on ${color}`,
    text: `--ion-color-${color}-contrast`,
    background: `--ion-color-${color}`,
  })),
];

const palettes = readShippedPalettes(readFileSync(PALETTES_CSS, 'utf8'));

if (process.env['CONTRAST_TABLE']) {
  for (const palette of palettes) {
    for (const mode of ['light', 'dark'] as const) {
      for (const pair of PAIRS) {
        const ratio = contrastRatio(rgbOf(palette[mode], pair.text), rgbOf(palette[mode], pair.background));
        console.log(`${palette.id}\t${mode}\t${pair.name}\t${ratio.toFixed(2)}`);
      }
    }
  }
}

describe('mobile control boundaries', () => {
  for (const palette of palettes) {
    for (const mode of ['light', 'dark'] as const) {
      for (const [surface, name] of SURFACES) {
        it(`${palette.id} ${mode}: the control border reaches ${MINIMUM_BOUNDARY}:1 on ${name}`, () => {
          const ratio = contrastRatio(rgbOf(palette[mode], '--au-color-control-border'), rgbOf(palette[mode], surface));
          assert.ok(ratio >= MINIMUM_BOUNDARY, `${ratio.toFixed(2)}:1 on ${surface}`);
        });
      }
    }
  }
});

describe('mobile palette contrast', () => {
  it('ships palettes in both modes', () => {
    assert.ok(palettes.length > 0);
    for (const palette of palettes) assert.ok(palette.dark.size > 0, `${palette.id} has no dark block`);
  });

  for (const palette of palettes) {
    for (const mode of ['light', 'dark'] as const) {
      for (const pair of PAIRS) {
        it(`${palette.id} ${mode}: ${pair.name} reaches ${MINIMUM}:1`, () => {
          const ratio = contrastRatio(rgbOf(palette[mode], pair.text), rgbOf(palette[mode], pair.background));
          assert.ok(ratio >= MINIMUM, `${ratio.toFixed(2)}:1 (${pair.text} on ${pair.background})`);
        });
      }
    }
  }
});
