/**
 * TDD spec for `deriveMarginOfSafety` (design.md Decision 3, "Margen de seguridad" row).
 * Formatting itself (es-ES digits) is delegated to `NullableValue`/`formatEsNumber`, same
 * convention as `SpreadMicrobars` — this derivation only classifies the SIGN so the component can
 * color it, and passes the raw value through untouched (never rounds/mutates it).
 */
import '@angular/compiler';
import { deriveMarginOfSafety } from './margin-of-safety.derive';

describe('deriveMarginOfSafety', () => {
  it('classifies a positive upsideBasePct as "positive" and passes the value through', () => {
    const view = deriveMarginOfSafety(12.5);

    expect(view.sign).toBe('positive');
    expect(view.value).toBe(12.5);
  });

  it('classifies a negative upsideBasePct as "negative"', () => {
    const view = deriveMarginOfSafety(-8.2);

    expect(view.sign).toBe('negative');
    expect(view.value).toBe(-8.2);
  });

  it('classifies exactly zero as "neutral" (not positive, not negative)', () => {
    const view = deriveMarginOfSafety(0);

    expect(view.sign).toBe('neutral');
    expect(view.value).toBe(0);
  });

  it('returns "neutral" with a null value when upsideBasePct is null (never a fabricated 0)', () => {
    const view = deriveMarginOfSafety(null);

    expect(view.sign).toBe('neutral');
    expect(view.value).toBeNull();
  });
});
