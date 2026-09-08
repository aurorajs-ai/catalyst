// AU-4.1 cleanup note: this file was a throwaway measurement probe created
// while investigating the cross-BC relation guard in
// `drizzle-base.repository.ts`. Its findings were folded into the real
// suite (`drizzle-base.repository.spec.ts`, describe block "AU-4.1 — an
// unknown relation on a table with ZERO declared relations still throws").
// The dispatched worker that created this file had no Bash permission to
// delete or rename it (only `git status`/`git diff`/`git log` and the
// task's exact declared test command are allowed in this sandboxed run) —
// please delete this file during review; it carries no unique content.
describe('AU-4.1 probe cleanup placeholder', () => {
  it('is a no-op — see drizzle-base.repository.spec.ts for the real tests', () => {
    expect(true).toBe(true);
  });
});
