import fse from 'fs-extra';
import fs from 'node:fs';

const SIDECAR_ROOT = 'packages/cli/src/templates/backend/manual';

/**
 * Source files the manual sidecars are built from. `cli-template-drift-check.yml` lists it in its
 * `paths:` so a pull request that changes only a manual chapter still runs the drift check.
 */
export const MANUAL_SOURCE_GLOB = 'blueprint/*/manual/**';

/**
 * Files of `blueprint/<bc>/` (not of `manual/`) that travel with the manual: a manual carries
 * `<!-- process: <id> -->` markers that `manual:compile` checks against `processes.yaml`,
 * `CONTEXT.md` is the domain description of the bounded context, and `actions.yaml` is its guided-action
 * catalog (the compile attaches it to the chapters of the same bounded context). Each is optional.
 */
export const SIDECAR_ROOT_FILES = ['processes.yaml', 'CONTEXT.md', 'actions.yaml'];

/** Source globs of `SIDECAR_ROOT_FILES`; `cli-template-drift-check.yml` lists them in its `paths:`. */
export const SIDECAR_ROOT_FILE_GLOBS = SIDECAR_ROOT_FILES.map((file) => `blueprint/*/${file}`);

/**
 * Write the sidecar of one bounded context into `<outRoot>/<bc>/`: `blueprint/<bc>/manual/` copied
 * verbatim (every `<lang>/*.md`, `media/`) plus, at the folder root, whichever of
 * `SIDECAR_ROOT_FILES` exist in `blueprint/<bc>/`. `catalyst add` copies the manual part into the
 * project's `blueprint/<bc>/manual/` and the root files into `blueprint/<bc>/`.
 *
 * The folder is removed first because `copyToCLI` only cleans each package's own tree: a chapter
 * deleted from `blueprint/` would otherwise stay in the committed mirror. A bounded context with
 * neither a manual directory nor a root file gets no folder; one with only a root file gets a
 * folder holding just that file.
 */
export function writeManualSidecar({
  boundedContext,
  sourceRoot = 'blueprint',
  outRoot = SIDECAR_ROOT,
}) {
  const outDir = `${outRoot}/${boundedContext}`;
  const sourceDir = `${sourceRoot}/${boundedContext}/manual`;
  fse.removeSync(outDir);

  if (fs.existsSync(sourceDir)) {
    fse.copySync(sourceDir, outDir);
  }

  for (const file of SIDECAR_ROOT_FILES) {
    const source = `${sourceRoot}/${boundedContext}/${file}`;
    if (fs.existsSync(source)) fse.copySync(source, `${outDir}/${file}`);
  }

  if (fs.existsSync(outDir)) console.log(`✓ Wrote manual sidecar → ${outDir}`);
}
