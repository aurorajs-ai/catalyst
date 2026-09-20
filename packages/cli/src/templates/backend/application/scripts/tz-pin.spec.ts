// Captured at MODULE-EVALUATION time, not inside an `it()`: a `TZ` assignment made inside a
// test body never reaches V8's date cache in time, so this constant is the only way to prove
// the pin from `test/vitest-setup.ts` actually lands before a test file's own code runs.
const tzAtModuleEvaluation = process.env.TZ;

describe('vitest-setup TZ pin', () => {
  it('is already Europe/Madrid when this file is evaluated', () => {
    expect(tzAtModuleEvaluation).toBe('Europe/Madrid');
  });
});
