import fse from 'fs-extra';
import fs from 'node:fs';

const SIDECAR_ROOT = 'packages/cli/src/templates/backend/manual';

/**
 * Source files the manual sidecars are built from. `cli-template-drift-check.yml` lists it in its
 * `paths:` so a pull request that changes only a manual chapter still runs the drift check.
 */
export const MANUAL_SOURCE_GLOB = 'cliter/*/manual/**';

/**
 * Write the manual sidecar of one bounded context: `<sourceRoot>/<bc>/manual/` copied verbatim
 * (every `<lang>/*.md`) into `<outRoot>/<bc>/`. `catalyst add` copies it into the project.
 *
 * The folder is removed first because `copyToCLI` only cleans each package's own tree: a chapter
 * deleted from `cliter/` would otherwise stay in the committed mirror. A bounded context without a
 * manual directory gets no folder.
 */
export function writeManualSidecar({
  boundedContext,
  sourceRoot = 'cliter',
  outRoot = SIDECAR_ROOT,
}) {
  const outDir = `${outRoot}/${boundedContext}`;
  const sourceDir = `${sourceRoot}/${boundedContext}/manual`;
  fse.removeSync(outDir);
  if (!fs.existsSync(sourceDir)) return;

  fse.copySync(sourceDir, outDir);
  console.log(`✓ Wrote manual sidecar → ${outDir}`);
}
