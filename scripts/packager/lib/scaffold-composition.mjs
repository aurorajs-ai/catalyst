import fse from 'fs-extra';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tsImport } from 'tsx/esm/api';

// The scaffold's composition files are what the CLI generators render for an empty package set, so
// the packager asks the generators instead of restating their output: one source of truth, the
// same `tsImport` route `package-pipeline.mjs` uses for the manifest validator.
const DOMAIN = path.resolve(import.meta.dirname, '../../../packages/cli/src/generator/domain');

/**
 * The composition files of a project with no package installed, keyed by path relative to
 * `backend/` and `frontend/`, and, under `project`, the empty developer-owned
 * `project.composition.ts` of each stack (never a copy of the monorepo's own, which registers the
 * monorepo's project bounded contexts).
 *
 * @returns {Promise<{
 *   backend: Record<string, string>,
 *   frontend: Record<string, string>,
 *   project: { backend: Record<string, string>, frontend: Record<string, string> },
 * }>}
 */
export async function loadScaffoldComposition() {
  const [
    { generateBackendComposition },
    { generateFrontendComposition },
    { EMPTY_PROJECT_COMPOSITION },
  ] = await Promise.all([
    tsImport(pathToFileURL(path.join(DOMAIN, 'backend-composition.ts')).href, import.meta.url),
    tsImport(pathToFileURL(path.join(DOMAIN, 'frontend-composition.ts')).href, import.meta.url),
    tsImport(pathToFileURL(path.join(DOMAIN, 'project-composition.ts')).href, import.meta.url),
  ]);
  return {
    backend: generateBackendComposition([]),
    frontend: generateFrontendComposition([]),
    project: EMPTY_PROJECT_COMPOSITION,
  };
}

/**
 * Write the generated files of one stack into the publish tree, replacing whatever the copy put
 * there.
 *
 * @param {Record<string, string>} files - Content keyed by path relative to the stack root.
 * @param {string} publishDir - The stack's publish directory.
 */
export async function writeScaffoldComposition(files, publishDir) {
  for (const [relative, content] of Object.entries(files)) {
    await fse.outputFile(path.join(publishDir, relative), content);
  }
}
