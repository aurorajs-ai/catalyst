/**
 * TDD spec for HubAppCardComponent.
 * Tests the PURE logic layer of the card: icon fallback, color fallback, name/description.
 * This spec tests the pure helpers extracted from the component logic.
 */
import { buildCardAccentStyle, buildIconFallback, resolveAppIcon } from './hub-app-card.helpers';

describe('resolveAppIcon', () => {
  it('returns the icon URL when icon is provided', () => {
    const result = resolveAppIcon('https://example.com/logo.svg');
    expect(result).toBe('https://example.com/logo.svg');
  });

  it('returns null when icon is null — triggers fallback in template', () => {
    const result = resolveAppIcon(null);
    expect(result).toBeNull();
  });

  it('returns null when icon is undefined', () => {
    const result = resolveAppIcon(undefined);
    expect(result).toBeNull();
  });

  it('returns null for a whitespace-only string — falls back to the letter avatar', () => {
    // A whitespace-only icon is not a valid URL; the letter avatar must be shown.
    // This test FAILS if resolveAppIcon returns the string as-is (the old behavior).
    const result = resolveAppIcon('   ');
    expect(result).toBeNull();
  });
});

describe('buildIconFallback', () => {
  it('returns the first letter of the app name, uppercase', () => {
    const result = buildIconFallback('Facturación');
    expect(result).toBe('F');
  });

  it('returns empty string when name is empty', () => {
    const result = buildIconFallback('');
    expect(result).toBe('');
  });

  it('returns uppercase even when name starts lowercase', () => {
    const result = buildIconFallback('inventario');
    expect(result).toBe('I');
  });
});

describe('buildCardAccentStyle', () => {
  it('returns the provided hex color as CSS border-top style', () => {
    const result = buildCardAccentStyle('#3B82F6');
    expect(result).toEqual({ borderTopColor: '#3B82F6' });
  });

  it('returns empty object when color is null — falls back to platform primary via CSS', () => {
    const result = buildCardAccentStyle(null);
    expect(result).toEqual({});
  });

  it('returns empty object when color is undefined', () => {
    const result = buildCardAccentStyle(undefined);
    expect(result).toEqual({});
  });
});
