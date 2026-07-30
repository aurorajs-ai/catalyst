/**
 * One CLI wrapper for every catalog leaf script. Replaces the six
 * near-identical `main().catch(...)` tails and gives the previously-uncaught
 * sync `check.ts` `main()` the same top-level guard (fix #13 altitude).
 *
 * `fn` may be sync or async. Any throw — synchronous or rejected promise — is
 * caught, printed as `✗ <label> falló:` + message, and the process exits 1.
 * Scripts that need a non-1 exit code (e.g. validators returning 2 for
 * warnings-only) call `process.exit` themselves before returning.
 */
export function runCatalogMain(fn: () => void | Promise<void>, label: string): void {
  const fail = (err: unknown): void => {
    console.error(`✗ ${label} falló:`);
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  };

  try {
    const result = fn();
    if (result instanceof Promise) {
      result.catch(fail);
    }
  } catch (err) {
    fail(err);
  }
}
