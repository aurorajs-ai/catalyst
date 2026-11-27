import fse from 'fs-extra';
import fs from 'node:fs';

const SIDECAR_ROOT = 'packages/cli/src/templates/backend/module-definitions';

/**
 * Source files the sidecar is built from. `cli-template-drift-check.yml` lists it in its `paths:`
 * so a pull request that changes only a module definition still runs the drift check.
 */
export const MODULE_DEFINITIONS_SOURCE_GLOB = 'blueprint/*/*.module.yaml';

/**
 * Write the module-definitions sidecar of one bounded context: the top-level `*.module.yaml` files of
 * `<sourceRoot>/<bc>/`, byte-identical, into `<outRoot>/<bc>/`. `catalyst add` copies them into
 * `blueprint/<bc>/` of the project, because the generator reads the YAML of a relation target
 * (`displayField`, data-i18n strategy) even when that target belongs to an installed package.
 *
 * Subfolders are never read: `.locks/` belongs to the project that generates, not to the package.
 * The folder is removed first because `copyToCLI` only cleans each package's own tree: a YAML deleted
 * from `blueprint/` would otherwise stay in the committed mirror, invisible to the drift gate. A
 * bounded context without module definitions gets no folder.
 */
export function writeModuleDefinitionsSidecar({
  boundedContext,
  sourceRoot = 'blueprint',
  outRoot = SIDECAR_ROOT,
}) {
  const outDir = `${outRoot}/${boundedContext}`;
  const sourceDir = `${sourceRoot}/${boundedContext}`;
  fse.removeSync(outDir);
  if (!fs.existsSync(sourceDir)) return;

  const definitions = fs
    .readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.module.yaml'))
    .map((entry) => entry.name);
  if (definitions.length === 0) return;

  fse.ensureDirSync(outDir);
  for (const definition of definitions) {
    fs.copyFileSync(`${sourceDir}/${definition}`, `${outDir}/${definition}`);
  }
  console.log(`✓ Wrote module-definitions sidecar — ${definitions.length} files → ${outDir}`);
}
