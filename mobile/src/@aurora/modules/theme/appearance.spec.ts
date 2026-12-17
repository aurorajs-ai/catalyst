import { defineEnvironment } from 'environments/environment.type';
import { PALETTE_IDS } from '../../../themes/palettes.generated';
import { STYLE_IDS } from '../../../themes/styles';
import { applyAppearance } from './appearance';

const base = {
  production: false,
  api: { graphql: 'http://localhost:8080/graphql', rest: 'http://localhost:8080/api' },
  lang: { fallback: 'es', langs: ['es'] },
  oAuth: { applicationCode: 'aurora-mobile', returnAddress: 'http://localhost:8299/auth/callback' },
};

describe('environment.appearance', () => {
  it('accepts every palette with every style', () => {
    for (const palette of PALETTE_IDS) {
      for (const style of STYLE_IDS) {
        expect(defineEnvironment({ ...base, appearance: { palette, style } }).appearance).toEqual({
          palette,
          style,
        });
      }
    }
  });

  it('fails the build for a palette that does not exist, and names it', () => {
    defineEnvironment({
      ...base,
      // @ts-expect-error "no-such-palette" is not a palette: the compiler names the value
      appearance: { palette: 'no-such-palette', style: 'soft' },
    });
  });

  it('fails the build for a style that does not exist, and names it', () => {
    defineEnvironment({
      ...base,
      // @ts-expect-error "no-such-style" is not a style: the compiler names the value
      appearance: { palette: 'neutral', style: 'no-such-style' },
    });
  });
});

describe('applyAppearance', () => {
  const root = (): HTMLElement => document.documentElement;

  afterEach(() => {
    delete root().dataset['palette'];
    delete root().dataset['style'];
  });

  it('marks the root element with the palette and the style', () => {
    applyAppearance({ palette: 'sap', style: 'sharp' });

    expect(root().dataset['palette']).toBe('sap');
    expect(root().dataset['style']).toBe('sharp');
  });

  it('changes the palette without touching the style', () => {
    applyAppearance({ palette: 'sap', style: 'sharp' });
    applyAppearance({ palette: 'avvale', style: 'sharp' });

    expect(root().dataset['palette']).toBe('avvale');
    expect(root().dataset['style']).toBe('sharp');
  });

  it('changes the style without touching the palette', () => {
    applyAppearance({ palette: 'sap', style: 'sharp' });
    applyAppearance({ palette: 'sap', style: 'soft' });

    expect(root().dataset['palette']).toBe('sap');
    expect(root().dataset['style']).toBe('soft');
  });
});
