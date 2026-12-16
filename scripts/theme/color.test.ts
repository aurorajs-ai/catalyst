import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { contrastRatio, mixSrgb, oklchToSrgb, parseOklch, toHex, type Srgb } from './color.ts';

// Reference values come from colorjs.io 0.7.1 (`toGamut({ space: 'srgb', method: 'css' })`), the
// implementation of the CSS Color 4 gamut mapping, run once outside the repository.
const REFERENCE: [string, Srgb][] = [
  ['oklch(1 0 0)', [255, 255, 255]],
  ['oklch(0 0 0)', [0, 0, 0]],
  ['oklch(0.145 0 0)', [10, 10, 10]],
  ['oklch(0.205 0 0)', [23, 23, 23]],
  ['oklch(0.4494 0.1401 254.4622)', [8, 84, 160]],
  ['oklch(0.4974 0.2041 29.2339)', [187, 0, 0]],
  ['oklch(0.78 0.16 149)', [99, 211, 125]],
  // Outside sRGB: the chroma is reduced, the hue and lightness are kept.
  ['oklch(0.577 0.245 27.325)', [231, 0, 11]],
  ['oklch(0.52 0.17 149)', [0, 130, 40]],
  ['oklch(0.9 0.3 140)', [98, 255, 48]],
  ['oklch(0.6 0.3 330)', [214, 0, 208]],
  ['oklch(0.8 0.2 200)', [0, 218, 229]],
];

describe('parseOklch', () => {
  it('reads lightness, chroma and hue', () => {
    assert.deepEqual(parseOklch('oklch(0.4494 0.1401 254.4622)'), { l: 0.4494, c: 0.1401, h: 254.4622 });
  });

  it('accepts the shorthand of an achromatic colour', () => {
    assert.deepEqual(parseOklch('oklch(1 0 0)'), { l: 1, c: 0, h: 0 });
  });

  it('rejects any other colour syntax and names the value', () => {
    assert.throws(() => parseOklch('#ff0000'), /#ff0000/);
    assert.throws(() => parseOklch('hsl(0 0% 0%)'), /hsl\(0 0% 0%\)/);
  });
});

describe('oklchToSrgb', () => {
  for (const [css, expected] of REFERENCE) {
    it(`converts ${css}`, () => {
      assert.deepEqual(oklchToSrgb(parseOklch(css)), expected);
    });
  }

  it('never returns a channel outside 0..255', () => {
    for (let l = 0; l <= 1; l += 0.1) {
      for (let c = 0; c <= 0.4; c += 0.05) {
        for (let h = 0; h < 360; h += 30) {
          for (const channel of oklchToSrgb({ l, c, h })) {
            assert.ok(channel >= 0 && channel <= 255 && Number.isInteger(channel));
          }
        }
      }
    }
  });
});

describe('toHex', () => {
  it('writes lower-case six digit hex', () => {
    assert.equal(toHex([231, 0, 11]), '#e7000b');
    assert.equal(toHex([0, 0, 0]), '#000000');
  });
});

describe('mixSrgb', () => {
  it('mixes by the share of the second colour', () => {
    assert.deepEqual(mixSrgb([0, 0, 0], [255, 255, 255], 0.5), [128, 128, 128]);
    assert.deepEqual(mixSrgb([10, 20, 30], [255, 255, 255], 0), [10, 20, 30]);
  });
});

describe('contrastRatio', () => {
  it('is 21 for black on white, in either order', () => {
    assert.equal(contrastRatio([0, 0, 0], [255, 255, 255]), 21);
    assert.equal(contrastRatio([255, 255, 255], [0, 0, 0]), 21);
  });

  it('is 1 for the same colour', () => {
    assert.equal(contrastRatio([12, 34, 56], [12, 34, 56]), 1);
  });

  it('matches the WCAG 2.1 value of a known pair', () => {
    // #767676 on white is the classic 4.54:1 pair
    assert.ok(Math.abs(contrastRatio([0x76, 0x76, 0x76], [255, 255, 255]) - 4.54) < 0.01);
  });
});
