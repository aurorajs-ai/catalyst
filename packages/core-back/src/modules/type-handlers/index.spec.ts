import { SANITIZE_OPERATION, SanitizeOperation, sanitizeRecord } from './index.js';

// `SanitizeOperation`/`SANITIZE_OPERATION` are defined in
// `sanitize-record.function.ts` and MUST stay re-exported from this package barrel: a developer
// hand-writing an `update-and-increment` handler (TYPE-HANDLERS.md's documented, unavoidable case
// — see "Known limitation — operation: 'update' is set by the generator ONLY on the two handlers
// it emits itself") needs to import the const/type this codebase's own Const Types Pattern
// convention expects them to use, rather than fall back to a bare string literal.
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
