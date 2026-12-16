import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { STYLE_IDS } from '../../mobile/src/themes/styles.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const MOBILE = join(ROOT, 'mobile');
const SOURCE = join(MOBILE, 'src');
const THEMES = join(SOURCE, 'themes');
const STYLES = join(THEMES, 'styles');

const TOKENS = ['--au-radius-control', '--au-radius-card', '--au-control-height', '--au-border-width', '--au-shadow-card'];

const filesUnder = (directory: string): string[] =>
  readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });

const sourceFiles = filesUnder(SOURCE).filter((file) => /\.(css|html|ts)$/.test(file) && !/\.spec\.ts$/.test(file));

describe('mobile styles', () => {
  it('declares at least the two example styles', () => {
    assert.ok(STYLE_IDS.includes('soft') && STYLE_IDS.includes('sharp'));
  });

  for (const style of STYLE_IDS) {
    describe(`style ${style}`, () => {
      const file = join(STYLES, `${style}.css`);
      const css = existsSync(file) ? readFileSync(file, 'utf8') : '';

      it('has a stylesheet scoped to its attribute', () => {
        assert.match(css, new RegExp(`\\[data-style='${style}'\\]\\s*\\{`), `${file} must define [data-style='${style}']`);
      });

      for (const token of TOKENS) {
        it(`defines ${token}`, () => {
          assert.match(css, new RegExp(`${token}:\\s*[^;]+;`));
        });
      }

      it('keeps controls at 44 points or more', () => {
        const height = /--au-control-height:\s*(\d+(?:\.\d+)?)px/.exec(css);
        assert.ok(height, '--au-control-height must be a px value');
        assert.ok(Number(height[1]) >= 44, `${height[1]}px is below the 44 point target`);
      });
    });
  }

  it('has no stylesheet for a style that is not declared', () => {
    const declared = new Set(STYLE_IDS.map((id) => `${id}.css`));
    for (const file of readdirSync(STYLES)) assert.ok(declared.has(file), `${file} is not in STYLE_IDS`);
  });
});

// Ionic has no global radius variable, so each component is mapped once, in `components.css`.
describe('component mapping', () => {
  const mapping = readFileSync(join(THEMES, 'components.css'), 'utf8');
  const MAPPED = [
    'ion-button',
    'ion-input',
    'ion-select',
    'ion-textarea',
    'ion-card',
    'ion-alert',
    'ion-modal',
    'ion-action-sheet',
    'ion-item',
    'ion-back-button',
  ];

  for (const component of MAPPED) {
    it(`maps ${component} to the style tokens`, () => {
      const rule = new RegExp(`(^|[\\s,])${component}[^{]*\\{[^}]*var\\(--au-`, 'm');
      assert.match(mapping, rule);
    });
  }

  it('uses each style token', () => {
    for (const token of TOKENS) assert.ok(mapping.includes(`var(${token})`), `${token} is not used by any component`);
  });
});

// Ionic paints text with the brand colours in the parts below. Each one must read the readable text
// form (`--au-color-*-text`), never the fill (`--ion-color-primary` / `--ion-color-danger`).
describe('brand text mapping', () => {
  const css = readFileSync(join(THEMES, 'components.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selector: selector!.trim(),
    body: body!,
  }));
  const TEXT = {
    primary: 'var(--au-color-primary-text)',
    danger: 'var(--au-color-danger-text)',
  };

  const PARTS: { part: string; selector: RegExp; property: string; color: keyof typeof TEXT }[] = [
    { part: 'alert buttons', selector: /ion-alert[^,{]*\.alert-button/, property: 'color', color: 'primary' },
    { part: 'outline and clear buttons', selector: /ion-button\.button-outline/, property: '--color', color: 'primary' },
    { part: 'outline and clear buttons', selector: /ion-button\.button-clear/, property: '--color', color: 'primary' },
    { part: 'outline border', selector: /ion-button\.button-outline/, property: '--border-color', color: 'primary' },
    { part: 'primary outline buttons', selector: /ion-button\.ion-color-primary\.button-outline::part\(native\)/, property: 'color', color: 'primary' },
    { part: 'primary clear buttons', selector: /ion-button\.ion-color-primary\.button-clear::part\(native\)/, property: 'color', color: 'primary' },
    { part: 'primary outline border', selector: /ion-button\.ion-color-primary\.button-outline::part\(native\)/, property: 'border-color', color: 'primary' },
    { part: 'danger outline buttons', selector: /ion-button\.ion-color-danger\.button-outline::part\(native\)/, property: 'color', color: 'danger' },
    { part: 'danger clear buttons', selector: /ion-button\.ion-color-danger\.button-clear::part\(native\)/, property: 'color', color: 'danger' },
    { part: 'danger outline border', selector: /ion-button\.ion-color-danger\.button-outline::part\(native\)/, property: 'border-color', color: 'danger' },
    { part: 'date and time button', selector: /ion-datetime-button/, property: '--ion-color-primary', color: 'primary' },
    { part: 'focused label of an item', selector: /ion-item\.item-has-focus[^,{]*ion-label/, property: 'color', color: 'primary' },
    { part: 'input focus highlight', selector: /ion-input/, property: '--highlight-color-focused', color: 'primary' },
    { part: 'input error text', selector: /ion-input/, property: '--highlight-color-invalid', color: 'danger' },
    { part: 'textarea focus highlight', selector: /ion-textarea/, property: '--highlight-color-focused', color: 'primary' },
    { part: 'textarea error text', selector: /ion-textarea/, property: '--highlight-color-invalid', color: 'danger' },
    { part: 'select focus highlight', selector: /ion-select(?![-\w])/, property: '--highlight-color-focused', color: 'primary' },
    { part: 'select error text', selector: /ion-select(?![-\w])/, property: '--highlight-color-invalid', color: 'danger' },
    { part: 'checkbox error text', selector: /ion-checkbox/, property: '--ion-color-danger', color: 'danger' },
    { part: 'toggle error text', selector: /ion-toggle/, property: '--ion-color-danger', color: 'danger' },
    { part: 'radio group error text', selector: /ion-radio-group/, property: '--ion-color-danger', color: 'danger' },
    { part: 'select popover options', selector: /ion-select-popover/, property: '--ion-color-primary', color: 'primary' },
    { part: 'select modal options', selector: /ion-select-modal/, property: '--ion-color-primary', color: 'primary' },
  ];

  for (const { part, selector, property, color } of PARTS) {
    it(`${part} (${property}) read the ${color} text form`, () => {
      const hit = rules.some(
        (rule) => selector.test(rule.selector) && new RegExp(`${property}:\\s*${TEXT[color].replace(/[()]/g, '\\$&')}`).test(rule.body),
      );
      assert.ok(hit, `no rule of components.css sets ${property} to ${TEXT[color]} for ${selector}`);
    });
  }

  it('toast buttons read the inverted toast surface, not the page text form', () => {
    assert.ok(rules.some((rule) => /ion-toast/.test(rule.selector) && /--button-color:\s*var\(--ion-color-step-100\)/.test(rule.body)));
  });

  it('never paints text with the raw fill variables', () => {
    const offenders = rules.filter((rule) => /(^|[;\s])(color|--color|--button-color):\s*var\(--ion-color-(primary|danger)\)/.test(rule.body));
    assert.deepEqual(offenders.map((rule) => rule.selector), []);
  });
});

describe('alert focus', () => {
  const css = readFileSync(join(THEMES, 'components.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector!.trim(), body: body! }));

  it('the dialog container, which Ionic focuses from code, draws no focus ring', () => {
    assert.ok(rules.some((rule) => /ion-alert[^,{]*\.alert-wrapper:focus/.test(rule.selector) && /outline:\s*none/.test(rule.body)));
  });

  it('the controls inside keep their focus indication', () => {
    const offenders = rules.filter((rule) => /\.alert-button|\.alert-input|\.alert-radio|\.alert-checkbox/.test(rule.selector) && /outline:\s*(none|0)/.test(rule.body));
    assert.deepEqual(offenders.map((rule) => rule.selector), []);
  });
});

const SHAPE_PROPERTY =
  /(?<![\w-])(--border-radius|--border-width|--box-shadow|--min-height|--inner-border-width|border-radius|border-width|box-shadow|min-height|border)\s*:\s*([^;}"'`]+)/g;

/** A shape value is `0`, a keyword, or built from a style token. Anything else is a fixed value. */
const isTokenOrNeutral = (value: string): boolean =>
  /var\(--au-/.test(value) || /^(0|none|inherit|initial|unset|transparent)(\s*!important)?$/.test(value.trim());

// Where a shape value is allowed to be a literal: the stylesheets that define the styles.
const isStyleDefinition = (file: string): boolean => relative(STYLES, file).split('/')[0] !== '..';

describe('components hold no fixed shape values', () => {
  for (const file of sourceFiles) {
    if (isStyleDefinition(file) || file.endsWith('.generated.css')) continue;
    it(relative(MOBILE, file), () => {
      // A comment may quote the value it overrides
      const content = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      const offenders = [...content.matchAll(SHAPE_PROPERTY)]
        .filter(([, , value]) => !isTokenOrNeutral(value!))
        .map(([, property, value]) => `${property}: ${value!.trim()}`);
      assert.deepEqual(offenders, [], 'use a style token (var(--au-*)) instead of a fixed value');
      assert.doesNotMatch(content, /\[style\.(border-radius|box-shadow|border-width|min-height)/);
    });
  }
});

describe('fonts', () => {
  const fonts = readFileSync(join(THEMES, 'fonts.css'), 'utf8');
  const FONTS_DIRECTORY = join(MOBILE, 'public/fonts');

  it('loads every font from a file of the package', () => {
    const urls = [...fonts.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map(([, url]) => url!);
    assert.ok(urls.length > 0, 'no @font-face source found');
    for (const url of urls) {
      assert.ok(url.startsWith('/fonts/'), `${url} must point into public/fonts`);
      assert.ok(existsSync(join(MOBILE, 'public', url)), `${url} does not exist in the package`);
    }
  });

  it('never reaches the network for a font or a stylesheet', () => {
    for (const file of sourceFiles) {
      assert.doesNotMatch(readFileSync(file, 'utf8'), /fonts\.(googleapis|gstatic)\.com|@import\s+url\(\s*['"]?https?:/, file);
    }
  });

  it('keeps the licence next to the fonts', () => {
    assert.ok(existsSync(join(FONTS_DIRECTORY, 'OFL.txt')), 'public/fonts/OFL.txt is missing');
    assert.match(readFileSync(join(FONTS_DIRECTORY, 'OFL.txt'), 'utf8'), /SIL OPEN FONT LICENSE Version 1\.1/);
  });
});
