/**
 * TDD spec for `adaptTweakcnExport(css, name)`.
 *
 * Golden fixtures: the two real TweakCN exports in scratchpad.
 * Runner: `node --import tsx --test scripts/theme/adapt-tweakcn.test.ts`
 * (same pattern as scripts/harness-rules/*.test.ts)
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { adaptTweakcnExport, detectFontHref, registerPaletteInEnvSource } from './adapt-tweakcn.js';

// ── Minimal synthetic export (used for structural assertions) ─────────────────

const SYNTHETIC_LIGHT_ONLY = `
@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

@layer base {
  :root {
    --background: oklch(1 0 0);
    --foreground: oklch(0.145 0 0);
  }
}

@theme inline {
  --color-background: var(--background);
}
`;

const SYNTHETIC_WITH_DARK = `
@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --chart-1: oklch(0.81 0.10 252);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --chart-1: oklch(0.62 0.19 260);
}
`;

// ── Neutral export fixture (from scratchpad) ──────────────────────────────────
// We inline the key structural elements to test without filesystem access.
const NEUTRAL_TWEAKCN = `
@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.1450 0 0);
  --chart-1: oklch(0.8100 0.1000 252);
  --chart-2: oklch(0.6200 0.1900 260);
  --chart-3: oklch(0.5500 0.2200 263);
  --chart-4: oklch(0.4900 0.2200 264);
  --chart-5: oklch(0.4200 0.1800 266);
}

.dark {
  --background: oklch(0.1450 0 0);
  --foreground: oklch(0.9850 0 0);
  --chart-1: oklch(0.8100 0.1000 252);
}
`;

// ── Amber export fixture ──────────────────────────────────────────────────────
const AMBER_TWEAKCN = `
:root {
  --background: oklch(1.0000 0 0);
  --primary: oklch(0.7686 0.1647 70.0804);
  --chart-1: oklch(0.7686 0.1647 70.0804);
  --font-sans: Inter, sans-serif;
}

.dark {
  --background: oklch(0.2046 0 0);
  --primary: oklch(0.7686 0.1647 70.0804);
  --chart-1: oklch(0.8369 0.1644 84.4286);
}
`;

// ─────────────────────────────────────────────────────────────────────────────

describe('adaptTweakcnExport', () => {
  // ── Light block output ──────────────────────────────────────────────────────

  describe('light block (:root .theme-<name>)', () => {
    it('produces a :root .theme-<name> selector (not :root alone)', () => {
      const result = adaptTweakcnExport(SYNTHETIC_WITH_DARK, 'theme-neutral');
      assert.ok(
        result.css.includes(':root .theme-neutral'),
        `Expected ':root .theme-neutral' in output. Got:\n${result.css}`,
      );
    });

    it('preserves token values from the :root block', () => {
      const result = adaptTweakcnExport(NEUTRAL_TWEAKCN, 'theme-neutral');
      assert.ok(
        result.css.includes('--chart-1: oklch(0.8100 0.1000 252)'),
        `Expected --chart-1 value from :root block. Got:\n${result.css}`,
      );
    });

    it('injects color-scheme: light in the light block', () => {
      const result = adaptTweakcnExport(SYNTHETIC_WITH_DARK, 'theme-test');
      const lightBlock = extractBlock(result.css, ':root .theme-test');
      assert.ok(
        lightBlock?.includes('color-scheme: light'),
        `Expected 'color-scheme: light' in light block. Got:\n${lightBlock}`,
      );
    });
  });

  // ── Dark block output ───────────────────────────────────────────────────────

  describe('dark block (:root.dark .theme-<name>)', () => {
    it('produces a :root.dark .theme-<name> selector', () => {
      const result = adaptTweakcnExport(SYNTHETIC_WITH_DARK, 'theme-neutral');
      assert.ok(
        result.css.includes(':root.dark .theme-neutral'),
        `Expected ':root.dark .theme-neutral'. Got:\n${result.css}`,
      );
    });

    it('preserves token values from the .dark block', () => {
      const result = adaptTweakcnExport(NEUTRAL_TWEAKCN, 'theme-neutral');
      assert.ok(
        result.css.includes('--background: oklch(0.1450 0 0)'),
        `Expected dark --background value. Got:\n${result.css}`,
      );
    });

    it('injects color-scheme: dark in the dark block', () => {
      const result = adaptTweakcnExport(SYNTHETIC_WITH_DARK, 'theme-test');
      const darkBlock = extractBlock(result.css, ':root.dark .theme-test');
      assert.ok(
        darkBlock?.includes('color-scheme: dark'),
        `Expected 'color-scheme: dark' in dark block. Got:\n${darkBlock}`,
      );
    });
  });

  // ── Stripping of boilerplate ────────────────────────────────────────────────

  describe('stripping of TweakCN boilerplate', () => {
    it('strips @import declarations', () => {
      const result = adaptTweakcnExport(NEUTRAL_TWEAKCN, 'theme-neutral');
      assert.ok(
        !result.css.includes('@import'),
        `Expected no @import in output. Got:\n${result.css}`,
      );
    });

    it('strips @custom-variant declarations', () => {
      const result = adaptTweakcnExport(NEUTRAL_TWEAKCN, 'theme-neutral');
      assert.ok(
        !result.css.includes('@custom-variant'),
        `Expected no @custom-variant in output. Got:\n${result.css}`,
      );
    });

    it('strips @layer base wrappers', () => {
      const result = adaptTweakcnExport(SYNTHETIC_LIGHT_ONLY, 'theme-test');
      assert.ok(
        !result.css.includes('@layer base'),
        `Expected no @layer base in output. Got:\n${result.css}`,
      );
    });

    it('strips @theme inline blocks', () => {
      const result = adaptTweakcnExport(SYNTHETIC_LIGHT_ONLY, 'theme-test');
      assert.ok(
        !result.css.includes('@theme inline'),
        `Expected no @theme inline in output. Got:\n${result.css}`,
      );
    });

    it('does not emit the bare .dark selector in output', () => {
      const result = adaptTweakcnExport(SYNTHETIC_WITH_DARK, 'theme-test');
      // The output must not contain a bare `.dark {` — only `:root.dark .theme-test`
      assert.ok(
        !result.css.match(/^\s*\.dark\s*\{/m),
        `Expected no bare '.dark {' in output. Got:\n${result.css}`,
      );
    });
  });

  // ── Theme name variations ───────────────────────────────────────────────────

  describe('theme name propagation', () => {
    it('uses the provided theme name in both selectors', () => {
      const result = adaptTweakcnExport(SYNTHETIC_WITH_DARK, 'theme-amber-minimal');
      assert.ok(result.css.includes(':root .theme-amber-minimal'));
      assert.ok(result.css.includes(':root.dark .theme-amber-minimal'));
    });

    it('works with the amber export producing amber tokens', () => {
      const result = adaptTweakcnExport(AMBER_TWEAKCN, 'theme-amber-minimal');
      assert.ok(
        result.css.includes('--primary: oklch(0.7686 0.1647 70.0804)'),
        `Expected amber primary token. Got:\n${result.css}`,
      );
    });
  });

  // ── Edge case: missing dark block ───────────────────────────────────────────

  describe('edge case: export without .dark block', () => {
    it('emits only the light scoped block when no .dark block is present', () => {
      const result = adaptTweakcnExport(SYNTHETIC_LIGHT_ONLY, 'theme-test');
      assert.ok(
        result.css.includes(':root .theme-test'),
        'Expected light block even without dark block',
      );
      assert.ok(
        !result.css.includes(':root.dark .theme-test'),
        'Expected NO dark block when export has no .dark',
      );
    });

    it('reports that no dark variant was found', () => {
      const result = adaptTweakcnExport(SYNTHETIC_LIGHT_ONLY, 'theme-test');
      assert.equal(
        result.darkFound,
        false,
        'Expected darkFound: false when no .dark block in export',
      );
    });

    it('reports darkFound: true when a .dark block is present', () => {
      const result = adaptTweakcnExport(SYNTHETIC_WITH_DARK, 'theme-test');
      assert.equal(result.darkFound, true, 'Expected darkFound: true');
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────

// ── Fixtures for new tests ────────────────────────────────────────────────────

const CSS_WITH_WEB_FONT = `
:root {
  --font-sans: Inter, sans-serif;
  --background: oklch(1 0 0);
}
`;

const CSS_WITH_SYSTEM_FONTS_ONLY = `
:root {
  --font-sans: ui-sans-serif, system-ui, -apple-system, sans-serif;
  --background: oklch(1 0 0);
}
`;

const CSS_WITH_NO_FONT_VARS = `
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
}
`;

const CSS_WITH_MULTIPLE_WEB_FONTS = `
:root {
  --font-sans: Inter, sans-serif;
  --font-serif: Playfair Display, Georgia, serif;
  --background: oklch(1 0 0);
}
`;

const ENV_SOURCE_EMPTY_ARRAY = `
export const environment = {
  appearance: {
    palettes: [],
  },
};
`;

const ENV_SOURCE_SINGLE_ENTRY = `
export const environment = {
  appearance: {
    palettes: [
      { id: 'theme-neutral', label: 'Neutral' },
    ],
  },
};
`;

const ENV_SOURCE_MULTILINE = `
export const environment = {
  appearance: {
    palettes: [
      { id: 'theme-neutral', label: 'Neutral' },
      { id: 'theme-amber-minimal', label: 'Amber', fontHref: 'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap' },
    ],
  },
};
`;

// ─────────────────────────────────────────────────────────────────────────────

describe('detectFontHref', () => {
  it('returns a Google Fonts URL for CSS with --font-sans: Inter, sans-serif', () => {
    const result = detectFontHref(CSS_WITH_WEB_FONT);
    assert.ok(result !== undefined, 'Expected a fontHref to be detected');
    assert.ok(
      result.startsWith('https://fonts.googleapis.com/css2?'),
      `Expected Google Fonts URL, got: ${result}`,
    );
    assert.ok(
      result.includes('family=Inter'),
      `Expected Inter family in URL, got: ${result}`,
    );
    assert.ok(
      result.includes('display=swap'),
      `Expected display=swap in URL, got: ${result}`,
    );
  });

  it('returns undefined for CSS using only system fonts', () => {
    const result = detectFontHref(CSS_WITH_SYSTEM_FONTS_ONLY);
    assert.equal(result, undefined, 'Expected undefined for system-only fonts');
  });

  it('returns undefined for CSS with no font variables', () => {
    const result = detectFontHref(CSS_WITH_NO_FONT_VARS);
    assert.equal(result, undefined, 'Expected undefined when no font vars present');
  });

  it('builds a multi-family URL when --font-sans and --font-serif both have web fonts', () => {
    const result = detectFontHref(CSS_WITH_MULTIPLE_WEB_FONTS);
    assert.ok(result !== undefined, 'Expected a fontHref for multiple web fonts');
    assert.ok(result.includes('Inter'), `Expected Inter in URL, got: ${result}`);
    assert.ok(result.includes('Playfair+Display'), `Expected Playfair+Display in URL, got: ${result}`);
  });

  it('replaces spaces in family names with + in the URL', () => {
    const cssWithSpaces = `:root { --font-serif: Playfair Display, serif; }`;
    const result = detectFontHref(cssWithSpaces);
    assert.ok(result?.includes('Playfair+Display'), `Expected + instead of space, got: ${result}`);
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe('registerPaletteInEnvSource', () => {
  it('inserts a new entry into an empty palettes array', () => {
    const entry = { id: 'theme-teal', label: 'Teal' };
    const result = registerPaletteInEnvSource(ENV_SOURCE_EMPTY_ARRAY, entry);
    assert.ok(result.includes("id: 'theme-teal'"), `Expected id in result, got:\n${result}`);
    assert.ok(result.includes("label: 'Teal'"), `Expected label in result, got:\n${result}`);
  });

  it('inserts a new entry when the array already has one entry', () => {
    const entry = { id: 'theme-amber-minimal', label: 'Amber' };
    const result = registerPaletteInEnvSource(ENV_SOURCE_SINGLE_ENTRY, entry);
    assert.ok(
      result.includes("id: 'theme-amber-minimal'"),
      `Expected new entry id in result, got:\n${result}`,
    );
    assert.ok(
      result.includes("id: 'theme-neutral'"),
      `Expected existing entry to be preserved, got:\n${result}`,
    );
  });

  it('is idempotent: second call with same id returns source unchanged', () => {
    const entry = { id: 'theme-neutral', label: 'Neutral' };
    const firstResult = registerPaletteInEnvSource(ENV_SOURCE_SINGLE_ENTRY, entry);
    const secondResult = registerPaletteInEnvSource(firstResult, entry);
    assert.equal(firstResult, secondResult, 'Expected idempotent: second call must not change source');
  });

  it('preserves existing entries when adding a new one', () => {
    const entry = { id: 'theme-teal', label: 'Teal' };
    const result = registerPaletteInEnvSource(ENV_SOURCE_MULTILINE, entry);
    assert.ok(result.includes("id: 'theme-neutral'"), 'Expected theme-neutral preserved');
    assert.ok(result.includes("id: 'theme-amber-minimal'"), 'Expected theme-amber-minimal preserved');
    assert.ok(result.includes("id: 'theme-teal'"), 'Expected new theme-teal added');
  });

  it('does not introduce a blank line between entries (multi-line array)', () => {
    const entry = { id: 'theme-teal', label: 'Teal' };
    const result = registerPaletteInEnvSource(ENV_SOURCE_MULTILINE, entry);
    // The buggy version left "},\n    \n      {" (a whitespace-only line) before
    // the inserted entry. Assert no comma is followed by a blank line + entry.
    assert.ok(
      !/,\n[ \t]*\n[ \t]*\{/.test(result),
      `Expected no blank line between palette entries, got:\n${result}`,
    );
  });

  it('includes fontHref in the emitted entry when provided', () => {
    const fontHref = 'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap';
    const entry = { id: 'theme-test', label: 'Test', fontHref };
    const result = registerPaletteInEnvSource(ENV_SOURCE_EMPTY_ARRAY, entry);
    assert.ok(
      result.includes('fontHref'),
      `Expected fontHref in emitted entry, got:\n${result}`,
    );
  });

  it('does not include fontHref when not provided', () => {
    const entry = { id: 'theme-teal', label: 'Teal' };
    const result = registerPaletteInEnvSource(ENV_SOURCE_EMPTY_ARRAY, entry);
    assert.ok(
      !result.includes('fontHref'),
      `Expected no fontHref when not provided, got:\n${result}`,
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe('label derivation from id', () => {
  // These tests exercise the deriveLabelFromId function indirectly via the CLI,
  // but we test it directly by importing it.
  it('derives "Amber Minimal" from "theme-amber-minimal"', async () => {
    const { deriveLabelFromId } = await import('./adapt-tweakcn.js');
    assert.equal(deriveLabelFromId('theme-amber-minimal'), 'Amber Minimal');
  });

  it('derives "Teal" from "theme-teal"', async () => {
    const { deriveLabelFromId } = await import('./adapt-tweakcn.js');
    assert.equal(deriveLabelFromId('theme-teal'), 'Teal');
  });

  it('derives "Modern Minimal" from "theme-modern-minimal"', async () => {
    const { deriveLabelFromId } = await import('./adapt-tweakcn.js');
    assert.equal(deriveLabelFromId('theme-modern-minimal'), 'Modern Minimal');
  });

  it('title-cases an id without the theme- prefix', async () => {
    const { deriveLabelFromId } = await import('./adapt-tweakcn.js');
    assert.equal(deriveLabelFromId('some-palette'), 'Some Palette');
  });
});

// ── Helper ────────────────────────────────────────────────────────────────────

/**
 * Extracts the content of the first CSS block that starts with the given selector.
 * Returns undefined if the selector is not found.
 */
function extractBlock(css: string, selector: string): string | undefined {
  const idx = css.indexOf(selector);
  if (idx === -1) return undefined;

  let depth = 0;
  let start = -1;
  for (let i = idx; i < css.length; i++) {
    if (css[i] === '{') {
      if (start === -1) start = i;
      depth++;
    } else if (css[i] === '}') {
      depth--;
      if (depth === 0) {
        return css.slice(start, i + 1);
      }
    }
  }
  return undefined;
}
