/**
 * release-core-front.ts — publica `@aurorajs.dev/core-front` en npm.
 *
 * Usage:
 *   pnpm release:core-front               # pregunta el tipo de bump y publica
 *
 * Segundo entry point fino sobre `releasePackage` (`scripts/release-helpers.ts`, design.md D3),
 * el mismo que usa `release-core-back.ts`. `publishConfig.directory: "dist"` en
 * `packages/core-front/package.json` redirige `pnpm publish` a empaquetar solo el `dist/` que
 * genera `ng-packagr` — ver design.md D1/D2 para por qué esto exige `pnpm publish` y no `npm`.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { releasePackage, run, askBumpType, probeRegistryAuth } from './release-helpers.js';

async function main(): Promise<void> {
  const repoRoot = path.resolve(import.meta.dirname, '..');
  const slug = 'core-front';
  const packageDir = path.join(repoRoot, 'packages', slug);

  await releasePackage({ repoRoot, slug, packageDir, run, askBumpType, probeAuth: probeRegistryAuth });
}

// Guarda de entry-point: el fichero se importa desde su spec, que no debe publicar nada.
// fileURLToPath, no `new URL(...).pathname`: el `.pathname` percent-codifica (p.ej. un espacio en
// la ruta del checkout se vuelve `%20`), así que la comparación nunca sería igual y `main()` no
// correría nunca — fallo silencioso, `pnpm release:core-front` saldría 0 sin publicar.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
