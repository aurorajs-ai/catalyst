import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { contrastRatio, oklchToSrgb, parseOklch, shadeOf, tintOf, toHex, type Srgb } from './color.ts';
import {
  ionicVariables,
  parseWebPalettes,
  renderPaletteIdsTs,
  renderPalettesCss,
  type Tokens,
} from './mobile-palettes.ts';

const FIXTURE = `
:root {
  --success: oklch(0.52 0.17 149);
  --warning: oklch(0.55 0.16 75);
}

:root.dark {
  --success: oklch(0.78 0.16 149);
  --warning: oklch(0.8 0.16 75);
}

:root .theme-sample {
  color-scheme: light;
  --font-sans: 'Inter', sans-serif;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(0.98 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.4494 0.1401 254.4622);
  --primary-foreground: oklch(1 0 0);
  --secondary: oklch(0.97 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.5 0 0);
  --accent: oklch(0.95 0.05 118);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.9 0 0);
}

:root.dark .theme-sample {
  color-scheme: dark;
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.205 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.8 0.1 254);
  --secondary: oklch(0.27 0 0);
  --muted: oklch(0.27 0 0);
  --muted-foreground: oklch(0.7 0 0);
  --accent: oklch(0.3 0.03 118);
  --destructive: oklch(0.7 0.19 22);
  --border: oklch(0.3 0 0);
}
`;

const rgbOf = (variables: Map<string, string>, name: string): Srgb => {
  const value = Number.parseInt(variables.get(name)!.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const variablesOf = (tokens: Tokens): Map<string, string> => new Map(ionicVariables(tokens));

describe('derived colour forms', () => {
  it('shade mixes 12% of black, tint mixes 10% of white (the Ionic colour generator)', () => {
    assert.deepEqual(shadeOf([121, 63, 32]), [106, 55, 28]);
    assert.deepEqual(tintOf([121, 63, 32]), [134, 82, 54]);
  });
});

describe('parseWebPalettes', () => {
  const [sample, ...others] = parseWebPalettes(FIXTURE);

  it('finds one palette per `.theme-*` pair and ignores the base blocks', () => {
    assert.equal(sample?.id, 'sample');
    assert.equal(others.length, 0);
  });

  it('inherits what a palette does not declare from the base blocks, per mode', () => {
    assert.equal(sample?.light['success'], 'oklch(0.52 0.17 149)');
    assert.equal(sample?.dark['success'], 'oklch(0.78 0.16 149)');
  });

  it('lets the dark block of a palette override its light block and keeps the rest of it', () => {
    assert.equal(sample?.light['primary'], 'oklch(0.4494 0.1401 254.4622)');
    assert.equal(sample?.dark['primary'], 'oklch(0.8 0.1 254)');
    assert.equal(sample?.dark['primary-foreground'], 'oklch(1 0 0)');
    assert.equal(sample?.dark['font-sans'], "'Inter', sans-serif");
  });

  it('fails and names the palette when its dark block is missing', () => {
    const withoutDark = FIXTURE.replace(/:root\.dark \.theme-sample \{[^}]*\}/, '');
    assert.throws(() => parseWebPalettes(withoutDark), /sample/);
  });
});

describe('ionicVariables', () => {
  const [sample] = parseWebPalettes(FIXTURE);
  const light = variablesOf(sample!.light);
  const dark = variablesOf(sample!.dark);

  it('writes every form of an Ionic colour', () => {
    assert.equal(light.get('--ion-color-primary'), '#0854a0');
    assert.equal(light.get('--ion-color-primary-rgb'), '8, 84, 160');
    assert.equal(light.get('--ion-color-primary-contrast'), '#ffffff');
    assert.equal(light.get('--ion-color-primary-contrast-rgb'), '255, 255, 255');
    assert.equal(light.get('--ion-color-primary-shade'), '#074a8d');
    assert.equal(light.get('--ion-color-primary-tint'), '#2165aa');
  });

  it('maps the web tokens to the Ionic colours', () => {
    // Every web token gets its own colour, so a pair swapped in the mapping changes the output
    const distinct: Tokens = {
      ...sample!.light,
      primary: 'oklch(0.45 0.14 254)',
      secondary: 'oklch(0.7 0.1 300)',
      accent: 'oklch(0.6 0.15 150)',
      success: 'oklch(0.52 0.17 149)',
      warning: 'oklch(0.55 0.16 75)',
      destructive: 'oklch(0.577 0.245 27)',
      muted: 'oklch(0.93 0.02 90)',
      // Dark enough on the white background to need no adjustment for contrast
      'muted-foreground': 'oklch(0.45 0 0)',
      foreground: 'oklch(0.145 0 0)',
    };
    const variables = variablesOf(distinct);
    const expected: Record<string, string> = {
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
    const hexes = new Set<string>();
    for (const [ionic, web] of Object.entries(expected)) {
      const hex = toHex(oklchToSrgb(parseOklch(distinct[web]!)));
      hexes.add(hex);
      assert.equal(variables.get(`--ion-color-${ionic}`), hex, `--ion-color-${ionic} is not ${web}`);
    }
    assert.equal(hexes.size, Object.keys(expected).length, 'the fixture must give each token its own colour');
    assert.equal(light.get('--ion-color-danger'), '#e7000b');
  });

  it('picks black or white for the contrast colour, whichever reads better', () => {
    assert.equal(light.get('--ion-color-secondary-contrast'), '#000000');
    assert.equal(dark.get('--ion-color-primary-contrast'), '#000000');
  });

  it('writes the surface, text and border variables', () => {
    assert.equal(light.get('--ion-background-color'), '#ffffff');
    assert.equal(light.get('--ion-background-color-rgb'), '255, 255, 255');
    assert.equal(light.get('--ion-text-color'), '#0a0a0a');
    assert.equal(light.get('--ion-item-background'), '#f8f8f8');
    assert.equal(light.get('--ion-card-background'), '#f8f8f8');
    assert.equal(light.get('--ion-border-color'), '#dedede');
    assert.equal(dark.get('--ion-background-color'), '#0a0a0a');
    assert.equal(dark.get('--ion-text-color'), '#fafafa');
  });

  it('writes the step ramp from the background to the text colour', () => {
    assert.equal(light.get('--ion-color-step-50'), '#f3f3f3');
    assert.equal(light.get('--ion-color-step-950'), '#161616');
    assert.equal(dark.get('--ion-color-step-50'), '#161616');
  });

  it('keeps the steps that Ionic uses for text (550 and above) readable on every surface', () => {
    for (const variables of [light, dark]) {
      const surfaces = ['--ion-background-color', '--ion-item-background', '--ion-overlay-background-color'];
      for (const step of [550, 600, 700, 850]) {
        for (const surface of surfaces) {
          const ratio = contrastRatio(rgbOf(variables, `--ion-color-step-${step}`), rgbOf(variables, surface));
          assert.ok(ratio >= 4.5, `step-${step} on ${surface} is ${ratio.toFixed(2)}:1`);
        }
      }
    }
  });

  it('writes the font stack of the palette', () => {
    assert.equal(light.get('--ion-font-family'), "'Inter', sans-serif");
  });
});

describe('readable text forms', () => {
  const [sample] = parseWebPalettes(FIXTURE);
  const light = variablesOf(sample!.light);
  const pale = variablesOf({ ...sample!.light, destructive: 'oklch(0.7 0.19 22)' });
  const surfaces = ['--ion-background-color', '--ion-item-background', '--ion-overlay-background-color'];

  it('keeps a brand colour that already reads, so the text form equals the fill', () => {
    assert.equal(light.get('--au-color-primary-text'), light.get('--ion-color-primary'));
  });

  it('moves a brand colour that does not read toward the text colour, leaving the fill as the web value', () => {
    const fill = rgbOf(pale, '--ion-color-danger');
    const text = rgbOf(pale, '--au-color-danger-text');
    assert.ok(contrastRatio(fill, rgbOf(pale, '--ion-background-color')) < 4.5, 'the fixture must start below 4.5');
    for (const surface of surfaces) assert.ok(contrastRatio(text, rgbOf(pale, surface)) >= 4.5);
    assert.notEqual(pale.get('--au-color-danger-text'), pale.get('--ion-color-danger'));
  });

  it('moves only as far as needed: one step less would not read', () => {
    const fill = rgbOf(pale, '--ion-color-danger');
    const text = rgbOf(pale, '--au-color-danger-text');
    const back = fill.map((channel, index) => Math.round(channel + (text[index]! - channel) * 0.9)) as Srgb;
    const reads = [rgbOf(pale, '--ion-background-color'), rgbOf(pale, '--ion-item-background')].every((s) => contrastRatio(back, s) >= 4.5);
    assert.equal(reads, false, 'a point 10% nearer to the brand colour must not read');
  });

  it('derives the placeholder, the tab label and medium from one readable muted colour', () => {
    const dark = variablesOf(sample!.dark);
    for (const mode of [light, dark]) {
      assert.equal(mode.get('--ion-placeholder-color'), mode.get('--ion-color-medium'));
      assert.equal(mode.get('--ion-tab-bar-color'), mode.get('--ion-color-medium'));
    }
  });
});

describe('renderPalettesCss', () => {
  const css = renderPalettesCss(parseWebPalettes(FIXTURE));

  it('says it is generated and gives the command', () => {
    assert.match(css, /Generated by scripts\/theme\/mobile-palettes\.ts/);
    assert.match(css, /pnpm theme:mobile/);
  });

  it('scopes the light variables to the palette and the dark ones to the system dark mode', () => {
    assert.match(css, /\[data-palette='sample'\] \{\n  color-scheme: light;/);
    assert.match(
      css,
      /@media \(prefers-color-scheme: dark\) \{\n  \[data-palette='sample'\] \{\n    color-scheme: dark;/,
    );
  });

  it('is deterministic', () => {
    assert.equal(renderPalettesCss(parseWebPalettes(FIXTURE)), css);
  });
});

describe('renderPaletteIdsTs', () => {
  it('exports the ids as a union the environment type can use', () => {
    const source = renderPaletteIdsTs(parseWebPalettes(FIXTURE));
    assert.match(source, /export const PALETTE_IDS = \['sample'\] as const;/);
    assert.match(source, /export type PaletteId = \(typeof PALETTE_IDS\)\[number\];/);
    assert.match(source, /pnpm theme:mobile/);
  });
});
