/**
 * release-cli.ts — publica `@aurorajs.dev/catalyst-cli` en npm.
 *
 * Usage:
 *   pnpm release:cli               # pregunta el tipo de bump y publica
 *
 * Entry point fino sobre `releasePackage` (`scripts/release-helpers.ts`, design.md D3), igual que
 * `release-core-back.ts`/`release-core-front.ts`: resuelve su `packageDir` y delega toda la
 * secuencia (build → test → bump → commit → tag → `pnpm publish` → push) al helper compartido.
 *
 * Coste asumido y documentado (design.md D3): el CLI tenía DOS vías de publicación propias —
 * manual (`make publish` → `scripts/deployments/publish.sh`, retirado) y CI (`onPushToMain.yml` →
 * `onRelease.yml`, retirados, publicaban con `JS-DevTools/npm-publish` sin prompt interactivo). El
 * enfoque de CI del propio CLI era discutiblemente MEJOR ingeniería que este patrón local (sin
 * humano en el bucle, publica con un token) — pero tener tres mecanismos de publicación distintos
 * en un mismo repo es peor que consolidar en uno, aunque ese uno sea el menos automatizado de los
 * tres. Generalizar el enfoque de CI a los tres paquetes publicables queda anotado como change
 * futuro independiente (design.md, Open Questions), no decidido aquí.
 *
 * El tag resultante es `catalyst-cli-vX.Y.Z` (vía `tagNameFor`), nunca `vX.Y.Z` — ese namespace es
 * de la línea de versión del PRODUCTO (`bump-version.ts`). El `publish.sh` retirado taggeaba
 * `v$VERSION`, el mismo choque que ya se corrigió para `core-back` en la fase 1.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPackageManifests } from '../packages/cli/src/generator/domain/package-manifest-loader.js';
import { releasePackage, run, askBumpType, probeRegistryAuth } from './release-helpers.js';
import type { FrameworkSolutionRelease } from './release-helpers.js';

/** One release entry per `framework-solution` manifest (design.md D5). */
function frameworkSolutionsOf(repoRoot: string): FrameworkSolutionRelease[] {
  return loadPackageManifests(path.join(repoRoot, 'cliter', 'packages'))
    .filter((manifest) => manifest.kind === 'framework-solution')
    .map((manifest) => ({
      name: manifest.name,
      repository: manifest.repository as string,
      // Dynamic import: the packager uses top-level await, which tsx cannot load through a static
      // import from this CommonJS-compiled entry point.
      publish: async (solutionRoot: string) => {
        const { publishPackage } = await import('./packager/lib/index.mjs');
        await publishPackage({ name: manifest.name, root: repoRoot, solutionRoot });
      },
    }));
}

async function main(): Promise<void> {
  const repoRoot = path.resolve(import.meta.dirname, '..');
  const slug = 'cli';
  const packageDir = path.join(repoRoot, 'packages', slug);

  await releasePackage({
    repoRoot,
    slug,
    packageDir,
    run,
    askBumpType,
    probeAuth: probeRegistryAuth,
    frameworkSolutions: frameworkSolutionsOf(repoRoot),
  });
}

// Guarda de entry-point: el fichero se importa desde su spec, que no debe publicar nada.
// fileURLToPath, no `new URL(...).pathname` — el `.pathname` de una URL percent-codifica
// caracteres como el espacio (`%20`), así que en un checkout con espacio en la ruta la comparación
// nunca sería igual y `main()` no correría nunca (fallo silencioso: `pnpm release:cli` saldría 0
// sin publicar). `fileURLToPath` decodifica, igual que ya hace `scripts/packager/publish.mjs`.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
