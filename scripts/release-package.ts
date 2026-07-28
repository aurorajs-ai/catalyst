/**
 * release-package.ts — publica un paquete del workspace en npm.
 *
 * Usage:
 *   pnpm release:core-back               # pregunta el tipo de bump y publica
 *
 * El script es genérico: toma el slug del paquete bajo `packages/` como argumento. Cada paquete
 * publicable declara su propio script en la raíz (`release:core-back`, y `release:core-front`
 * cuando llegue la fase 2), para que el nombre diga qué se publica en vez de esconderlo en un
 * argumento que hay que recordar.
 *
 * Sustituye a `make publish` (`packages/core-back/scripts/deployments/publish.sh`), que se escribió
 * cuando core-back era un repo propio y en un workspace hace daño: opera sobre el git del MONOREPO
 * (`git switch main`, `git pull`, `git push origin main`), hace `git add` de un `pnpm-lock.yaml` del
 * paquete que ya no existe — y con `set -euo pipefail` aborta ahí, DESPUÉS de haber subido la
 * versión y antes de commitear — y taggea `vX.Y.Z`, que es el namespace de la versión del PRODUCTO
 * (`bump-version.ts`).
 *
 * Este script mantiene el flujo que ya conocías —pregunta el tipo de cambio, sube, publica y
 * empuja— corrigiendo esas cuatro cosas:
 *
 *   1. Nunca cambia de rama ni hace pull: publica lo que tienes delante.
 *   2. Solo toca el `package.json` del paquete.
 *   3. Taggea `<paquete>-vX.Y.Z`, sin colisionar con la línea del producto.
 *   4. Se niega a publicar un paquete `private` — el producto no se publica jamás.
 *
 * El orden importa: construir y pasar los tests ANTES de publicar, porque publicar es lo único
 * de todo esto que no se puede deshacer.
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { execFileSync } from 'node:child_process';
import { computeVersion, writeVersions } from './bump-version.js';

// ── Types ─────────────────────────────────────────────────────────────────────

const BUMP_KEYWORDS = ['patch', 'minor', 'major'] as const;
type BumpKeyword = (typeof BUMP_KEYWORDS)[number];

export type BumpSelection = BumpKeyword | 'cancel';

interface PackageJson {
  name?: string;
  version?: string;
  private?: boolean;
  [key: string]: unknown;
}

/** El menú, en el mismo orden que el `select` del script de bash al que sustituye. */
const MENU: readonly BumpSelection[] = ['patch', 'minor', 'major', 'cancel'];

// ── Núcleo puro (testeable, sin efectos) ──────────────────────────────────────

/**
 * Traduce lo que el usuario tecleó a una opción del menú.
 *
 * Acepta el número (1-4) o la palabra. Devuelve `null` para cualquier otra cosa, y quien llama
 * vuelve a preguntar: ante una respuesta ambigua, preguntar de nuevo es gratis y adivinar publica
 * una versión equivocada.
 *
 * NO acepta un `x.y.z` explícito a propósito, aunque `computeVersion` sí lo entienda: un dedazo
 * como "2.0.0" sobre un paquete que va por la 3.x publicaría una versión que retrocede.
 */
export function parseBumpSelection(input: string): BumpSelection | null {
  const answer = input.trim().toLowerCase();

  if (answer === '') {
    return null;
  }

  const byNumber = MENU[Number(answer) - 1];
  if (/^\d+$/.test(answer)) {
    return byNumber ?? null;
  }

  return MENU.includes(answer as BumpSelection) ? (answer as BumpSelection) : null;
}

/**
 * Se niega a seguir si el paquete no es publicable.
 *
 * El discriminante es el mismo que usa la guarda de `bump-version.ts`, invertido: allí la lista de
 * paquetes del producto DEBE ser `private: true`; aquí el paquete a publicar NO puede serlo. Las
 * dos líneas de versión se protegen desde los dos lados.
 */
export function assertPublishablePackage(packageJsonPath: string): void {
  const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as PackageJson;

  if (parsed.private === true) {
    throw new Error(
      `Refusing to publish "${parsed.name ?? packageJsonPath}": it is a private package.\n` +
        `Root, backend and frontend carry the PRODUCT version line — bumped in lockstep, tagged ` +
        `vX.Y.Z, never published. Only a package with its own library semver belongs here.`,
    );
  }

  if (typeof parsed.version !== 'string') {
    throw new Error(`"${packageJsonPath}" has no version field to bump.`);
  }
}

/**
 * Construye el nombre del tag: `core-back-v3.0.0`.
 *
 * Deliberadamente NO `vX.Y.Z`: ese namespace es de la línea del producto, que `bump-version.ts`
 * taggea así. Dos flujos de release compartiendo namespace de tags colisionan, y el bash anterior
 * lo hacía.
 */
export function tagNameFor(packageName: string, version: string): string {
  const unscoped = packageName.replace(/^@[^/]+\//, '');

  return `${unscoped}-v${version}`;
}

// ── Helpers con efectos ───────────────────────────────────────────────────────

/** Ejecuta un comando heredando stdio, para que los prompts (el OTP de npm) funcionen. */
function run(command: string, args: string[], cwd: string): void {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

/** Aborta si hay cambios sin commitear: publicamos lo que está en la rama, no lo que hay a medias. */
function assertCleanWorkingTree(repoRoot: string): void {
  const output = execFileSync('git', ['status', '--porcelain'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  const dirty = output.split('\n').filter((line) => line.trim().length > 0);

  if (dirty.length > 0) {
    throw new Error(
      `Aborting release: the working tree has uncommitted changes:\n` +
        `${dirty.map((line) => `  ${line}`).join('\n')}\n\n` +
        `Commit or stash them first — a release must be reproducible from what is committed.`,
    );
  }
}

/** Pregunta el tipo de bump hasta obtener una respuesta válida, igual que el `select` de bash. */
async function askBumpType(currentVersion: string): Promise<BumpSelection> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    for (;;) {
      console.log(`\nVersión actual: ${currentVersion}`);
      console.log('Selecciona el tipo de incremento:');
      MENU.forEach((option, index) => console.log(`  ${index + 1}) ${option}`));

      const selection = parseBumpSelection(await rl.question('> '));

      if (selection !== null) {
        return selection;
      }

      console.log('Opción no válida. Escribe 1-4 o la palabra (patch, minor, major, cancel).');
    }
  } finally {
    rl.close();
  }
}

// ── Entry point ───────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const repoRoot = path.resolve(import.meta.dirname, '..');
  const slug = process.argv[2] ?? 'core-back';
  const packageDir = path.join(repoRoot, 'packages', slug);
  const packageJsonPath = path.join(packageDir, 'package.json');

  if (!fs.existsSync(packageJsonPath)) {
    throw new Error(`No existe "packages/${slug}/package.json".`);
  }

  assertPublishablePackage(packageJsonPath);
  assertCleanWorkingTree(repoRoot);

  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as PackageJson;
  const packageName = pkg.name as string;
  const currentVersion = pkg.version as string;

  const selection = await askBumpType(currentVersion);

  if (selection === 'cancel') {
    console.log('Cancelado. No se ha tocado nada.');
    return;
  }

  const newVersion = computeVersion(currentVersion, selection);
  const tag = tagNameFor(packageName, newVersion);

  // Construir y testear ANTES de escribir la versión: si algo falla, el árbol queda intacto.
  console.log(`\n→ Construyendo ${packageName}…`);
  run('pnpm', ['--filter', packageName, 'build'], repoRoot);

  console.log(`→ Ejecutando su suite…`);
  run('pnpm', ['--filter', packageName, 'test'], repoRoot);

  console.log(`\n→ Versión: ${currentVersion} → ${newVersion}`);
  writeVersions([packageJsonPath], newVersion);

  run('git', ['add', packageJsonPath], repoRoot);
  run('git', ['commit', '-m', `chore(${slug}): release v${newVersion}`], repoRoot);
  run('git', ['tag', tag], repoRoot);

  // npm, no pnpm: es el que pide el OTP por stdin, y `stdio: 'inherit'` deja que lo veas.
  console.log(`\n→ Publicando en npm (te pedirá el OTP)…`);
  run('npm', ['publish'], packageDir);

  // El push va al final: hasta aquí todo es local y reversible con un reset.
  console.log(`\n→ Empujando rama y tag ${tag}…`);
  run('git', ['push'], repoRoot);
  run('git', ['push', 'origin', tag], repoRoot);

  console.log(`\n✓ ${packageName}@${newVersion} publicado y etiquetado como ${tag}.`);
}

// Guarda de entry-point: el fichero se importa desde su spec, que no debe publicar nada.
if (process.argv[1] === new URL(import.meta.url).pathname) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
