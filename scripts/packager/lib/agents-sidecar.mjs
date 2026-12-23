import fse from 'fs-extra';
import fs from 'node:fs';

const SIDECAR_ROOT = 'packages/cli/src/templates/backend/agents';

/**
 * Source files the sidecar is built from. `cli-template-drift-check.yml` lists it in its `paths:`
 * so a pull request that changes only an agent definition still runs the drift check.
 */
export const AGENTS_SOURCE_GLOB = 'blueprint/*/agents/*.agent';

/**
 * Write the agents sidecar of one bounded context: the `.agent` files of `<sourceRoot>/<bc>/agents/`,
 * byte-identical, into `<outRoot>/<bc>/`. `catalyst add` copies them into `blueprint/<bc>/agents/` of
 * the project, so the code the package ships can be generated again from its definition.
 *
 * The folder is removed first so that a file deleted from `blueprint/` does not stay in the committed
 * mirror. A bounded context without agents gets no folder.
 */
export function writeAgentsSidecar({
  boundedContext,
  sourceRoot = 'blueprint',
  outRoot = SIDECAR_ROOT,
}) {
  const outDir = `${outRoot}/${boundedContext}`;
  const sourceDir = `${sourceRoot}/${boundedContext}/agents`;
  fse.removeSync(outDir);
  if (!fs.existsSync(sourceDir)) return;

  const agents = fs
    .readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.agent'))
    .map((entry) => entry.name);
  if (agents.length === 0) return;

  fse.ensureDirSync(outDir);
  for (const agent of agents) {
    fs.copyFileSync(`${sourceDir}/${agent}`, `${outDir}/${agent}`);
  }
  console.log(`✓ Wrote agents sidecar — ${agents.length} files → ${outDir}`);
}
