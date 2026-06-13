import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { SignalValidationMessagePipe } from './signal-validation-message.pipe';

/**
 * Mock that echoes the resolved key and params so tests can assert both the
 * transloco key chosen and the interpolation params passed to it.
 * Also tracks how many times translate() is called, so memoization can be verified.
 */
class TranslocoServiceMock {
  lang = 'en';
  translateCallCount = 0;

  getActiveLang(): string {
    return this.lang;
  }
  translate(key: string, params: Record<string, unknown> = {}): string {
    this.translateCallCount++;
    return `${key}|${JSON.stringify(params)}`;
  }
}

describe('SignalValidationMessagePipe', () => {
  let pipe: SignalValidationMessagePipe;
  let translocoMock: TranslocoServiceMock;

  beforeEach(() => {
    translocoMock = new TranslocoServiceMock();
    TestBed.configureTestingModule({
      providers: [
        SignalValidationMessagePipe,
        { provide: TranslocoService, useValue: translocoMock },
      ],
    });
    pipe = TestBed.runInInjectionContext(() => new SignalValidationMessagePipe());
  });

  // ─── Null / empty guard ───────────────────────────────────────────────────

  it('returns empty string for null error', () => {
    expect(pipe.transform(null)).toBe('');
  });

  it('returns empty string for undefined error', () => {
    expect(pipe.transform(undefined)).toBe('');
  });

  // ─── Validator kinds emitted by the generator ─────────────────────────────

  it('maps "required" kind to Validations.Required with no params', () => {
    expect(pipe.transform({ kind: 'required' })).toBe('Validations.Required|{}');
  });

  it('maps "minLength" kind to Validations.MinLength with min param', () => {
    expect(pipe.transform({ kind: 'minLength', minLength: 8 })).toBe(
      'Validations.MinLength|{"min":8}',
    );
  });

  it('maps "maxLength" kind to Validations.MaxLength with max param', () => {
    expect(pipe.transform({ kind: 'maxLength', maxLength: 64 })).toBe(
      'Validations.MaxLength|{"max":64}',
    );
  });

  it('maps "min" kind to Validations.Min with min param', () => {
    expect(pipe.transform({ kind: 'min', min: 5 })).toBe('Validations.Min|{"min":5}');
  });

  it('maps "max" kind to Validations.Max with max param', () => {
    expect(pipe.transform({ kind: 'max', max: 99 })).toBe('Validations.Max|{"max":99}');
  });

  it('maps "email" kind to Validations.Email with no params', () => {
    expect(pipe.transform({ kind: 'email' })).toBe('Validations.Email|{}');
  });

  it('maps "pattern" kind to Validations.Pattern with no params', () => {
    expect(pipe.transform({ kind: 'pattern' })).toBe('Validations.Pattern|{}');
  });

  // ─── Fallback path ────────────────────────────────────────────────────────

  it('falls back to error.message when kind is unknown and message is present', () => {
    expect(pipe.transform({ kind: 'somethingWeird', message: 'Custom error' })).toBe(
      'Custom error',
    );
  });

  it('falls back to Validations.Default when kind is unknown and no message', () => {
    expect(pipe.transform({ kind: 'somethingWeird' })).toBe('Validations.Default|{}');
  });

  // ─── Memoization — same error ref + same lang = no re-translate ───────────

  it('returns cached result when called twice with the same error reference and same lang', () => {
    const error = { kind: 'required' };

    pipe.transform(error);
    const callsAfterFirst = translocoMock.translateCallCount;

    pipe.transform(error);
    // translate() must NOT have been called again — cache hit.
    expect(translocoMock.translateCallCount).toBe(callsAfterFirst);
  });

  // ─── Memoization — lang change invalidates cache ──────────────────────────

  it('re-resolves when the active language changes', () => {
    const error = { kind: 'required' };

    pipe.transform(error); // fills cache, lang='en'

    translocoMock.lang = 'es';
    const result = pipe.transform(error); // must call translate again

    // The mock just echoes the key, so the output format is the same.
    // What matters is that the pipe DID call translate() again (lang changed).
    expect(result).toBe('Validations.Required|{}');
    // translate() must have been called at least twice total.
    expect(translocoMock.translateCallCount).toBeGreaterThanOrEqual(2);
  });

  // ─── Memoization — different error object (new ref) re-resolves ───────────

  it('re-resolves when a new error object reference is passed even with same kind', () => {
    pipe.transform({ kind: 'required' });
    const callsAfterFirst = translocoMock.translateCallCount;

    // Different object reference — must NOT use the cache.
    pipe.transform({ kind: 'required' });
    expect(translocoMock.translateCallCount).toBeGreaterThan(callsAfterFirst);
  });

  // ─── Fix D: cache key must fold in params so mutated same-ref re-resolves ──

  it('re-resolves when the same error object reference has a mutated payload', () => {
    // Construct a mutable error object and mutate it in place.
    // This simulates a reactive form where the validator reuses the same object
    // but updates the params (e.g. dynamically changing maxLength).
    const error: { kind: string; maxLength: number } = { kind: 'maxLength', maxLength: 64 };

    const firstResult = pipe.transform(error);
    expect(firstResult).toBe('Validations.MaxLength|{"max":64}');

    const callsAfterFirst = translocoMock.translateCallCount;

    // Mutate the payload in place — SAME object reference, DIFFERENT params.
    error.maxLength = 128;

    const secondResult = pipe.transform(error);
    // Must have called translate() again because the payload changed.
    expect(translocoMock.translateCallCount).toBeGreaterThan(callsAfterFirst);
    // And must produce a message reflecting the NEW max value.
    expect(secondResult).toBe('Validations.MaxLength|{"max":128}');
  });

  // ─── Fix D: lastLang reset in null-error branch ──────────────────────────

  it('resets cached state when a null error clears the cache, so the next call re-translates', () => {
    const error = { kind: 'required' };
    pipe.transform(error); // fills cache
    pipe.transform(null); // clears

    const callsAfterClear = translocoMock.translateCallCount;
    // Call again with the SAME reference — should re-translate because cache was cleared.
    pipe.transform(error);
    expect(translocoMock.translateCallCount).toBeGreaterThan(callsAfterClear);
  });

  // ─── Fix E: throwing params() must not crash transform ───────────────────
  // A custom validator registered via provideValidationMessages may supply a
  // params() function that throws (BigInt, circular reference, etc.).
  // JSON.stringify(rule.params(error)) in the cache-key path would propagate
  // the throw into change detection.  After the fix, transform() must be safe.

  it('does not throw when the matched rule params() function throws, and returns a translated message', () => {
    // Register a rule whose params() always throws.
    // Access the rules registry directly and inject a throwing rule for testing.
    const throwingRule = {
      key: 'Validations.Custom',
      params: (_error: unknown): Record<string, unknown> => {
        throw new Error('Cannot serialize BigInt');
      },
    };
    // Inject the rule directly into the pipe's rules map (test-only access).
    // biome-ignore lint/suspicious/noExplicitAny: test-only internal access
    (pipe as unknown as Record<string, unknown>)['rules'] = {
      throwingKind: throwingRule,
    };

    const error = { kind: 'throwingKind' };

    // Before fix: JSON.stringify(rule.params(error)) throws → propagates.
    // After fix: the throw is caught; transform() returns a valid string.
    expect(() => pipe.transform(error)).not.toThrow();
    const result = pipe.transform(error);
    expect(typeof result).toBe('string');
  });
});
