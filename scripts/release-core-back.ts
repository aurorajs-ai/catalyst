/**
 * release-core-back.ts — publica `@aurorajs.dev/core-back` en npm.
 *
 * Usage:
 *   pnpm release:core-back               # pregunta el tipo de bump y publica
 *
 * Entry point fino sobre `releasePackage` (`scripts/release-helpers.ts`, design.md D3): resuelve
 * su `packageDir` y delega toda la secuencia (build → test → bump → commit → tag → `pnpm publish`
 * → push) al helper compartido con `release-core-front.ts`. El nombre del fichero sigue diciendo
 * qué publica — eso no cambia — solo la lógica que había duplicada se generalizó al llegar el
 * segundo caso real.
 */

import path from 'node:path';
import { releasePackage, run, askBumpType } from './release-helpers.js';

async function main(): Promise<void> {
  const repoRoot = path.resolve(import.meta.dirname, '..');
  const slug = 'core-back';
  const packageDir = path.join(repoRoot, 'packages', slug);

  await releasePackage({ repoRoot, slug, packageDir, run, askBumpType });
}

// Guarda de entry-point: el fichero se importa desde su spec, que no debe publicar nada.
if (process.argv[1] === new URL(import.meta.url).pathname) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
