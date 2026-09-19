import { isStructuredHandlerError } from '../shared/type-handler.types.js';
import { ArrayTypeHandler } from './array.type-handler.js';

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

    // reject-null-elements-in-array-columns: pins the READ direction as untouched. This change
    // closes the WRITE door only — a row already persisted with a null element must keep reading
    // exactly as it does today, and defining no `format` is what guarantees that (design.md
    // scenario "La dirección de LECTURA queda intacta").
    it('defines no format method — the READ direction stays untouched', () => {
      expect(ArrayTypeHandler.format).toBeUndefined();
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
        expect((error as { translation: string }).translation).toBe('iam.error.userRolesRequired');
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

  // reject-null-elements-in-array-columns: `nullable` describes the COLUMN (whether the
  // property can be absent), never the ELEMENT — the emitted schema carries no per-element
  // signal (design.md D3), so a null/undefined element is rejected unconditionally, even on a
  // nullable column. Split into two describes on purpose (design.md D8): mixing the two axes
  // in one test would not catch a regression that gates the rejection on `nullable`.
  describe('validate — null/undefined array elements are rejected (reject-null-elements-in-array-columns)', () => {
    it('rejects a null element on a NON-nullable column, naming its index', () => {
      expect(() =>
        ArrayTypeHandler.validate!(['a', null, 'b'], { fieldName: 'dTenants', nullable: false }),
      ).toThrow(/dTenants\[1\]/);
    });

    it('rejects a null element on a NULLABLE column too — nullable governs the column, not the element', () => {
      // This is the test that would catch gating the rejection on `options.nullable`.
      expect(() =>
        ArrayTypeHandler.validate!(['a', null], { fieldName: 'tags', nullable: true }),
      ).toThrow(/tags\[1\]/);
    });

    it('treats an undefined element the same as a null one', () => {
      expect(() => ArrayTypeHandler.validate!(['a', undefined], { fieldName: 'scopes' })).toThrow(
        /scopes\[1\]/,
      );
    });

    it('throws a STRUCTURED error carrying the translationKey, unchanged, when the schema declares one', () => {
      expect.assertions(2);
      try {
        ArrayTypeHandler.validate!(['a', null], {
          fieldName: 'processIds',
          rules: { translationKey: 'production-planning.error.equipmentProcessesRequired' },
        });
      } catch (error) {
        expect(isStructuredHandlerError(error)).toBe(true);
        expect((error as { translation: string }).translation).toBe(
          'production-planning.error.equipmentProcessesRequired',
        );
      }
    });

    it('throws a PLAIN Error when the schema declares no translationKey', () => {
      expect.assertions(2);
      try {
        ArrayTypeHandler.validate!(['a', null], { fieldName: 'dTenants' });
      } catch (error) {
        expect(isStructuredHandlerError(error)).toBe(false);
        expect(error).toBeInstanceOf(Error);
      }
    });

    it('rejects a null element even when minLength is already satisfied by length (BR-PROD-EQUIPMENT-001 hole this change closes)', () => {
      // Before this change, [null] with minLength: 1 passed: length 1 satisfies the
      // requirement, and validate never looked inside the array.
      expect(() =>
        ArrayTypeHandler.validate!([null], { fieldName: 'processIds', rules: { minLength: 1 } }),
      ).toThrow(/processIds\[0\]/);
    });

    it('does not reject falsy-but-present elements — the check is PRESENCE, not truthiness', () => {
      // An `if (!element)` implementation would wrongly reject 0, false and ''.
      expect(() => ArrayTypeHandler.validate!(['a', 'b'])).not.toThrow();
      expect(() => ArrayTypeHandler.validate!([])).not.toThrow();
      expect(() => ArrayTypeHandler.validate!([0, false, ''])).not.toThrow();
    });

    // design.md D7: validate can only throw once per field, so it must report the FIRST
    // offending index. Every other fixture in this file has exactly one null, which leaves
    // findIndex's "first match" behaviour unpinned — a regression to e.g. lastIndexOf-like
    // logic would still pass them.
    it('throws on the FIRST null element when the array contains more than one (design.md D7)', () => {
      expect(() =>
        ArrayTypeHandler.validate!(['a', null, null], { fieldName: 'dTenants' }),
      ).toThrow(/dTenants\[1\]/);
    });

    // F7: `Array.prototype.findIndex` visits holes in a sparse array (unlike `forEach`/
    // `filter`, which skip them), treating an unassigned index as `undefined`. That is the
    // CORRECT behaviour here — it is the same sparse-array data-loss shape HR-PERSISTENCE-001
    // exists to prevent — so this pins it against a later refactor to `some()`/`filter` that
    // would silently start skipping holes.
    it('rejects a sparse-array hole, not just an explicit null/undefined (F7)', () => {
      const sparseArray: unknown[] = [];
      sparseArray[1] = 'a'; // index 0 is a hole, never assigned
      expect(() => ArrayTypeHandler.validate!(sparseArray, { fieldName: 'dTenants' })).toThrow(
        /dTenants\[0\]/,
      );
    });
  });

  // Guards for the OTHER axis: the column-level `nullable` passthrough and the rest of the
  // baseline must keep working exactly as before. A regression here means the new element walk
  // has crept in front of an earlier check (design.md D6).
  describe('validate — regression guards for the column axis (reject-null-elements-in-array-columns)', () => {
    it('still passes null/undefined through when the COLUMN is nullable and the value itself is absent', () => {
      expect(() => ArrayTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => ArrayTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });

    it('keeps the exact minLength message when minLength is violated by length, unaffected by the element check (design.md D6)', () => {
      expect(() =>
        ArrayTypeHandler.validate!([], {
          fieldName: 'processIds',
          rules: { minLength: 1, translationKey: 'k' },
        }),
      ).toThrow('processIds: expected at least 1 element(s), got 0');
    });

    // F1: every other minLength test above uses an empty array, or an array that already
    // satisfies minLength — the element walk is a no-op in both cases, so those tests pass
    // regardless of which check runs first. This is the only fixture that VIOLATES minLength
    // AND contains a null element, which is what actually discriminates the ordering: it must
    // reach the minLength branch and stop there, never the element branch.
    it('keeps the exact minLength message when the array both violates minLength AND contains a null element (design.md D6) — discriminates check ordering', () => {
      expect(() =>
        ArrayTypeHandler.validate!([null], {
          fieldName: 'processIds',
          rules: { minLength: 2 },
        }),
      ).toThrow('processIds: expected at least 2 element(s), got 1');
    });
  });
});
