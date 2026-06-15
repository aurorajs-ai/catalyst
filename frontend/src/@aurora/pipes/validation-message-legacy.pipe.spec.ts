import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { ValidationMessageLegacyPipe } from './validation-message-legacy.pipe';

/**
 * Mock that echoes the resolved key and params so tests can assert both the
 * transloco key chosen and the interpolation params passed to it.
 */
class TranslocoServiceMock {
  getActiveLang(): string {
    return 'en';
  }
  translate(key: string, params: Record<string, unknown> = {}): string {
    return `${key}|${JSON.stringify(params)}`;
  }
}

describe('ValidationMessageLegacyPipe', () => {
  let pipe: ValidationMessageLegacyPipe;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ValidationMessageLegacyPipe,
        { provide: TranslocoService, useClass: TranslocoServiceMock },
      ],
    });
    pipe = TestBed.runInInjectionContext(() => new ValidationMessageLegacyPipe());
  });

  it('returns empty string for null/undefined errors', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('maps the classic reactive-forms "required" error', () => {
    expect(pipe.transform({ required: true })).toBe('Validations.Required|{}');
  });

  it('maps the classic reactive-forms "maxlength" error using requiredLength', () => {
    expect(pipe.transform({ maxlength: { requiredLength: 64, actualLength: 70 } })).toBe(
      'Validations.MaxLength|{"max":64}',
    );
  });

  it('maps the classic reactive-forms "minlength" error using requiredLength', () => {
    expect(pipe.transform({ minlength: { requiredLength: 8, actualLength: 3 } })).toBe(
      'Validations.MinLength|{"min":8}',
    );
  });

  // --- Signal Forms (@angular/forms/signals) error kinds ---

  it('maps the Signal Forms "required" kind (shared casing)', () => {
    expect(pipe.transform({ required: { kind: 'required' } })).toBe('Validations.Required|{}');
  });

  it('maps the Signal Forms "maxLength" kind using its maxLength payload', () => {
    expect(pipe.transform({ maxLength: { kind: 'maxLength', maxLength: 64 } })).toBe(
      'Validations.MaxLength|{"max":64}',
    );
  });

  it('maps the Signal Forms "minLength" kind using its minLength payload', () => {
    expect(pipe.transform({ minLength: { kind: 'minLength', minLength: 8 } })).toBe(
      'Validations.MinLength|{"min":8}',
    );
  });

  it('maps the Signal Forms "min" kind (number lives on .min, shared with classic)', () => {
    expect(pipe.transform({ min: { kind: 'min', min: 5 } })).toBe('Validations.Min|{"min":5}');
  });

  it('maps the Signal Forms "max" kind (number lives on .max, shared with classic)', () => {
    expect(pipe.transform({ max: { kind: 'max', max: 99 } })).toBe('Validations.Max|{"max":99}');
  });

  it('falls back to the default message for unknown error keys', () => {
    expect(pipe.transform({ somethingWeird: true })).toBe('Validations.Default|{}');
  });
});
