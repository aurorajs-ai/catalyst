/**
 * Runs the REAL backend and frontend module generators (`generateBackModule`,
 * `generateFrontModule`) against a throwaway project root and returns every
 * emitted file — rendered files, in-place patches (barrels, routes) and the
 * module lock entries — as a path → content map.
 *
 * `blueprint/<bc>/<module>.module.yaml` is left out on purpose: the generator
 * re-saves the raw YAML declaration there, and two spellings of the same
 * exclusion legitimately serialize differently.
 *
 * The CodeWriter patches files that exist in a real project (the developer-owned
 * `project.composition.ts` of each stack, the BC routes file). The sandbox seeds
 * them from the scaffold: a missing one aborts the backend run, and
 * `front.handler.ts` swallows the frontend failure (`safeCodeWriterRun`), which
 * would drop the patch from the capture.
 */

import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { GenerationContext, ModuleDefinitionSchema, Scope } from '../../src/generator/domain/model.ts';

import { generateBackModule } from '../../src/generator/handlers/back.handler.ts';
import { generateFrontModule } from '../../src/generator/handlers/front.handler.ts';
import { toKebabCase } from '../../src/generator/utils/string-utils.ts';

const SCAFFOLD_TEMPLATES = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'src',
  'templates',
);

export type EmittedFiles = Record<string, string>;

function buildCtx(schema: ModuleDefinitionSchema, scope: Scope): GenerationContext {
  return { baseDir: '', flags: {}, lockFiles: [], overwrittenFiles: [], packageOwnedBoundedContexts: new Map(), schema, scope };
}

function seedProject(root: string, boundedContextName: string): void {
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { module: 'ESNext', moduleResolution: 'NodeNext', target: 'ES2022' },
    }),
    'utf8',
  );

  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.mkdirSync(path.join(root, 'src', 'app'), { recursive: true });
  fs.copyFileSync(
    path.join(SCAFFOLD_TEMPLATES, 'backend', 'application', 'src', 'project.composition.ts'),
    path.join(root, 'src', 'project.composition.ts'),
  );
  fs.copyFileSync(
    path.join(SCAFFOLD_TEMPLATES, 'frontend', 'application', 'src', 'app', 'project.composition.ts'),
    path.join(root, 'src', 'app', 'project.composition.ts'),
  );

  const bcKebab = toKebabCase(boundedContextName);
  const routesDir = path.join(root, 'src', 'app', 'domains', 'admin', 'apps', bcKebab);
  fs.mkdirSync(routesDir, { recursive: true });
  fs.writeFileSync(
    path.join(routesDir, `${bcKebab}.routes.ts`),
    `import type { Routes } from '@angular/router';\n\nexport const ${boundedContextName}Routes: Routes = [];\n`,
    'utf8',
  );
}

function collectFiles(root: string, current: string, into: EmittedFiles): void {
  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    const absolute = path.join(current, entry.name);
    const relative = path.relative(root, absolute).split(path.sep).join('/');

    if (entry.isDirectory()) {
      collectFiles(root, absolute, into);
    } else if (relative !== 'tsconfig.json' && !relative.endsWith('.module.yaml')) {
      into[relative] = fs.readFileSync(absolute, 'utf8');
    }
  }
}

/** Emits `schema` through both generators; the result keys are sorted POSIX paths relative to the project root. */
export async function emitModule(schema: ModuleDefinitionSchema): Promise<EmittedFiles> {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'aurora-module-emission-'));
  const previousCwd = process.cwd();
  seedProject(root, schema.boundedContextName);
  process.chdir(root);

  try {
    await generateBackModule(buildCtx(schema, 'back'));
    await generateFrontModule(buildCtx(schema, 'front'));

    const collected: EmittedFiles = {};
    collectFiles(root, root, collected);

    return Object.fromEntries(Object.entries(collected).sort(([a], [b]) => a.localeCompare(b)));
  } finally {
    process.chdir(previousCwd);
    fs.rmSync(root, { force: true, recursive: true });
  }
}
