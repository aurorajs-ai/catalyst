import fse from 'fs-extra';

/**
 * Copy `src` → `dest` only when `src` exists.
 *
 * Optional per-bounded-context artifacts (acceptance tests, postman collections) are not
 * present for every BC, so a missing source is a SKIP (logged), not a crash. Use this for
 * those optional copies; keep a strict `fse.copy` for mandatory sources (e.g. `src/@api/<bc>`)
 * so a genuinely missing code directory still fails loudly.
 */
export async function copyIfExists(src, dest) {
  if (!(await fse.pathExists(src))) {
    console.log(`• Skipped ${src} (not present)`);
    return;
  }

  await fse.copy(src, dest);
  console.log(`✓ Copied ${src}`);
}
