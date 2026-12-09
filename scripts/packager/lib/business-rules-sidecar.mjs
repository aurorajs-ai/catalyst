import fse from 'fs-extra';
import fs from 'node:fs';

const SIDECAR_ROOT = 'packages/cli/src/templates/backend/business-rules';

/**
 * Source files the sidecars are built from. `cli-template-drift-check.yml` lists it in its `paths:`
 * so a pull request that changes only a rule file still runs the drift check.
 */
export const BUSINESS_RULES_SOURCE_GLOB = 'blueprint/*/business-rules/*.md';

/**
 * Remove every `### Implementa` section (from that heading up to the next `## ` or `### ` heading, or
 * the end of the file). Its evidence paths (migrations, `blueprint/` schemas, `packages/core-back/`)
 * resolve only in aurora-catalyst, so in a consumer project `br:validate` would warn on each one; the
 * code keeps its `@rule` citations. Everything else stays byte-identical.
 */
export function stripImplementaSections(content) {
  const lines = content.split(/(?<=\n)/);
  const kept = [];
  let skipping = false;
  for (const line of lines) {
    if (line === '### Implementa\n' || line === '### Implementa') {
      skipping = true;
      continue;
    }
    if (skipping && /^#{2,3} /.test(line)) skipping = false;
    if (!skipping) kept.push(line);
  }
  // A section that ran to the end of the file leaves the blank line that preceded it.
  if (skipping) while (kept.length > 0 && kept[kept.length - 1].trim() === '') kept.pop();
  return kept.join('');
}

/**
 * Write the business-rules sidecar of one bounded context: the `*.md` files of
 * `<sourceRoot>/<bc>/business-rules/`, without their `### Implementa` sections, into `<outRoot>/<bc>/`. `catalyst add` copies them
 * into the project, which generates its own index from them.
 *
 * Selection is by directory, never by the frontmatter of a rule. The folder is removed first because
 * `copyToCLI` only cleans each package's own tree: a rule deleted from `blueprint/` would otherwise stay
 * in the committed mirror, invisible to the drift gate. A bounded context without a rules directory
 * gets no folder.
 */
export function writeBusinessRulesSidecar({
  boundedContext,
  sourceRoot = 'blueprint',
  outRoot = SIDECAR_ROOT,
}) {
  const outDir = `${outRoot}/${boundedContext}`;
  const sourceDir = `${sourceRoot}/${boundedContext}/business-rules`;
  fse.removeSync(outDir);
  if (!fs.existsSync(sourceDir)) return;

  const rules = fs.readdirSync(sourceDir).filter((name) => name.endsWith('.md'));
  fse.ensureDirSync(outDir);
  for (const rule of rules) {
    const source = fs.readFileSync(`${sourceDir}/${rule}`, 'utf8');
    fs.writeFileSync(`${outDir}/${rule}`, stripImplementaSections(source));
  }
  console.log(`✓ Wrote business-rules sidecar — ${rules.length} files → ${outDir}`);
}
