import { SANITIZE_OPERATION, SanitizeOperation, sanitizeRecord } from './index';

// judgment-day T-27 round 5, finding 7: `SanitizeOperation`/`SANITIZE_OPERATION` were defined in
// `sanitize-record.function.ts` but never re-exported from the package barrel, so a developer
// hand-writing an `update-and-increment` handler (TYPE-HANDLERS.md's documented, unavoidable case
// — see "Known limitation — operation: 'update' is set by the generator ONLY on the two handlers
// it emits itself") had no way to import the const/type this codebase's own Const Types Pattern
// convention expects them to use, and was pushed toward a bare string literal instead.
describe('type-handlers barrel (index.ts)', () => {
  it('re-exports SANITIZE_OPERATION and SanitizeOperation alongside sanitizeRecord', () => {
    expect(SANITIZE_OPERATION.UPDATE).toBe('update');
    expect(SANITIZE_OPERATION.CREATE).toBe('create');
    expect(typeof sanitizeRecord).toBe('function');

    // Compile-time proof the TYPE is re-exported too: this assignment only
    // type-checks if `SanitizeOperation` resolves through the barrel.
    const operation: SanitizeOperation = SANITIZE_OPERATION.UPDATE;
    expect(operation).toBe('update');
  });
});
