/**
 * TDD spec for `parseStudyDelta` / `parseReportAppendix` — the ONLY sanctioned way to read
 * `study.fullReport.delta_vs_previous` / `study.fullReport.appendix` (an opaque GraphQL `JSON`
 * scalar, typed `any` by codegen) into typed shapes (HR-ACL-001, no `as unknown as`).
 *
 * Every case must FAIL if the corresponding guard is removed: a malformed/absent payload must NEVER
 * throw and must NEVER be coerced into a "close enough" object — callers rely on `null` to render
 * the honest no-data/empty state instead of silently rendering garbage (design.md "honestidad de
 * datos").
 */
import '@angular/compiler';
import { parseReportAppendix, parseStudyDelta } from './report.mapper';

function validDelta() {
  return {
    hasPrevious: true,
    deltaScore: 4.2,
    deltaUpsideBasePct: 3.1,
    deltaVerdict: { previous: 'OVERVALUED', current: 'FAIRLY_VALUED' },
    attribution: 'price',
    comparable: true,
  };
}

function validAppendix() {
  return { engine_version: '1.3.0', generated_at: '2026-07-01T10:00:00.000Z' };
}

describe('parseStudyDelta', () => {
  it('parses a valid delta_vs_previous into the typed StudyDeltaView', () => {
    const result = parseStudyDelta({ delta_vs_previous: validDelta() });

    expect(result).not.toBeNull();
    expect(result?.hasPrevious).toBe(true);
    expect(result?.deltaScore).toBe(4.2);
    expect(result?.attribution).toBe('price');
    expect(result?.deltaVerdict).toEqual({ previous: 'OVERVALUED', current: 'FAIRLY_VALUED' });
  });

  it('returns null when fullReport is null', () => {
    expect(parseStudyDelta(null)).toBeNull();
  });

  it('returns null when fullReport is undefined', () => {
    expect(parseStudyDelta(undefined)).toBeNull();
  });

  it('returns null when fullReport has no delta_vs_previous key', () => {
    expect(parseStudyDelta({ appendix: validAppendix() })).toBeNull();
  });

  it('returns null when fullReport is a primitive (string), not an object', () => {
    expect(parseStudyDelta('not-an-object')).toBeNull();
  });

  it('parses hasPrevious:false without requiring deltaScore/attribution (first-study shape)', () => {
    const result = parseStudyDelta({
      delta_vs_previous: { hasPrevious: false, reason: 'no-previous-study', comparable: false },
    });

    expect(result).not.toBeNull();
    expect(result?.hasPrevious).toBe(false);
    expect(result?.deltaScore).toBeNull();
    expect(result?.attribution).toBeNull();
  });

  it('returns null (never throws) when hasPrevious is missing', () => {
    const broken = validDelta() as Record<string, unknown>;
    delete (broken as { hasPrevious?: boolean }).hasPrevious;
    expect(() => parseStudyDelta({ delta_vs_previous: broken })).not.toThrow();
    expect(parseStudyDelta({ delta_vs_previous: broken })).toBeNull();
  });

  it('returns null when comparable is missing (required boolean)', () => {
    const broken = validDelta() as Record<string, unknown>;
    delete (broken as { comparable?: boolean }).comparable;
    expect(parseStudyDelta({ delta_vs_previous: broken })).toBeNull();
  });

  it('returns null when attribution is an unrecognized string', () => {
    const broken = { ...validDelta(), attribution: 'not-a-real-attribution' };
    expect(parseStudyDelta({ delta_vs_previous: broken })).toBeNull();
  });

  it('returns null when deltaVerdict has an invalid verdict value', () => {
    const broken = {
      ...validDelta(),
      deltaVerdict: { previous: 'NOT_A_VERDICT', current: 'FAIRLY_VALUED' },
    };
    expect(parseStudyDelta({ delta_vs_previous: broken })).toBeNull();
  });

  it('accepts a null attribution (composition_changed with no attribution yet)', () => {
    const withNullAttribution = { ...validDelta(), attribution: null };
    const result = parseStudyDelta({ delta_vs_previous: withNullAttribution });
    expect(result?.attribution).toBeNull();
  });
});

describe('parseReportAppendix', () => {
  it('parses a valid appendix into the typed StudyReportAppendix', () => {
    const result = parseReportAppendix({ appendix: validAppendix() });

    expect(result).toEqual({ engineVersion: '1.3.0', generatedAt: '2026-07-01T10:00:00.000Z' });
  });

  it('returns null when fullReport is null', () => {
    expect(parseReportAppendix(null)).toBeNull();
  });

  it('returns null when fullReport is undefined', () => {
    expect(parseReportAppendix(undefined)).toBeNull();
  });

  it('returns null when fullReport has no appendix key', () => {
    expect(parseReportAppendix({ delta_vs_previous: validDelta() })).toBeNull();
  });

  it('falls back to null (not a crash) fields when engine_version/generated_at are missing', () => {
    const result = parseReportAppendix({ appendix: {} });
    expect(result).toEqual({ engineVersion: null, generatedAt: null });
  });

  it('returns null (never throws) when appendix is a primitive, not an object', () => {
    expect(() => parseReportAppendix({ appendix: 'oops' })).not.toThrow();
    expect(parseReportAppendix({ appendix: 'oops' })).toBeNull();
  });
});
