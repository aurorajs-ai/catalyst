import fse from 'fs-extra';
import fs from 'node:fs';

const SIDECARS_ROOT = 'packages/cli/src/templates/backend';

/**
 * The single files of a bounded context that travel with its package, each published verbatim to
 * `templates/backend/<folder>/<bc>/<file>` and installed by `catalyst add` at `cliter/<bc>/<file>`.
 * Adding a file here is the whole packager change; `render-project.ts` carries the install half.
 */
export const BC_FILE_SIDECARS = [
  { file: 'CONTEXT.md', folder: 'context' },
  { file: 'processes.yaml', folder: 'processes' },
];

/**
 * Source globs of the files above. `cli-template-drift-check.yml` lists them in its `paths:` so a
 * pull request that changes only one of them still runs the drift check.
 */
export const BC_FILE_SIDECAR_SOURCE_GLOBS = BC_FILE_SIDECARS.map(({ file }) => `cliter/*/${file}`);

/**
 * Write the single-file sidecars of one bounded context: each `<sourceRoot>/<bc>/<file>` of
 * `BC_FILE_SIDECARS` copied byte-identical into `<outRoot>/<folder>/<bc>/`.
 *
 * The folder is removed first because `copyToCLI` only cleans each package's own tree: a file
 * deleted from `cliter/` would otherwise stay in the committed mirror. A bounded context without
 * the file gets no folder.
 */
export function writeBcFileSidecars({
  boundedContext,
  sourceRoot = 'cliter',
  outRoot = SIDECARS_ROOT,
}) {
  for (const { file, folder } of BC_FILE_SIDECARS) {
    const outDir = `${outRoot}/${folder}/${boundedContext}`;
    const source = `${sourceRoot}/${boundedContext}/${file}`;
    fse.removeSync(outDir);
    if (!fs.existsSync(source)) continue;

    fse.ensureDirSync(outDir);
    fs.copyFileSync(source, `${outDir}/${file}`);
    console.log(`✓ Wrote ${file} sidecar → ${outDir}`);
  }
}
