import { isStructuredHandlerError } from '../shared/type-handler.types';
import { ArrayTypeHandler } from './array.type-handler';

describe('ArrayTypeHandler', () => {
  describe('validate — baseline (unchanged)', () => {
    it('accepts an array value', () => {
      expect(() => ArrayTypeHandler.validate!(['a', 'b'])).not.toThrow();
    });

    it('throws a plain Error when the value is not an array', () => {
      expect(() => ArrayTypeHandler.validate!('not-an-array')).toThrow(/expected array/);
    });

    it('passes null/undefined through when nullable', () => {
      expect(() => ArrayTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => ArrayTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });
  });

  describe('validate — rules.minLength (enforce-required-many-to-many-relationships, design.md D3)', () => {
    it('throws a STRUCTURED error carrying the translationKey when the array violates minLength', () => {
      expect.assertions(3);
      try {
        ArrayTypeHandler.validate!([], {
          fieldName: 'roleIds',
          rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
        });
      } catch (error) {
        expect(isStructuredHandlerError(error)).toBe(true);
        expect((error as { translation: string }).translation).toBe(
          'iam.error.userRolesRequired',
        );
        expect((error as { message: string }).message).toMatch(/roleIds/);
      }
    });

    it('passes when the array has at least minLength elements', () => {
      expect(() =>
        ArrayTypeHandler.validate!(['role-1'], {
          rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
        }),
      ).not.toThrow();
    });

    it('passes for null/undefined when nullable — minLength does not apply to an absent value', () => {
      expect(() =>
        ArrayTypeHandler.validate!(null, {
          nullable: true,
          rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
        }),
      ).not.toThrow();
      expect(() =>
        ArrayTypeHandler.validate!(undefined, {
          nullable: true,
          rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
        }),
      ).not.toThrow();
    });

    it('preserves the pre-existing isArray-only behaviour when rules.minLength is absent', () => {
      expect(() => ArrayTypeHandler.validate!([])).not.toThrow();
      expect(() => ArrayTypeHandler.validate!([], { rules: {} })).not.toThrow();
    });

    // F4b (Judgment Day round 1, hardening, user-approved): the structured-error shape is
    // reserved for the case a translation actually exists. Without a translationKey there is
    // nothing for the frontend to translate, so this falls back to a plain Error(string) —
    // identical to every other handler's failure mode — instead of a StructuredHandlerError
    // carrying an empty `translation: ''`.
    it('throws a PLAIN Error (not structured) when minLength is violated but translationKey is absent', () => {
      expect.assertions(3);
      try {
        ArrayTypeHandler.validate!([], {
          fieldName: 'roleIds',
          rules: { minLength: 1 },
        });
      } catch (error) {
        expect(isStructuredHandlerError(error)).toBe(false);
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toMatch(/roleIds/);
      }
    });
  });
});
