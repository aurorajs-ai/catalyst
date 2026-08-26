#!/usr/bin/env tsx
/**
 * PostToolUse hook — fuerza la revisión después de un `catalyst generate` y niega el
 * `catalyst origin accept` masivo.
 *
 * Por qué un hook y no solo la skill: el 2026-08-24 un `catalyst generate --force` de UN
 * módulo causó cuatro daños, y tres fueron INVISIBLES a `catalyst origin list`. El
 * generador reescribe ficheros de alcance del bounded context sin dejar `.origin`, así
 * que la revisión de `.origin` —que sí se hizo— no podía verlos. Uno de ellos rompió el
 * arranque. Una lista de comprobación escrita no basta: hace falta que alguien mire
 * `git status` por ti, cada vez.
 *
 * Reparto igual que `lint-barrels.ts`: la decisión vive en
 * `scripts/catalyst/regen-review.ts` (pura, con test unitario) y aquí queda solo la
 * recogida de datos.
 *
 * Una sola llamada a git responde las dos preguntas: qué `.origin` quedan pendientes y
 * qué ficheros de alcance del BC cambiaron.
 *
 * Respuesta al harness:
 *   - `block`  → { decision: "block", reason } — accept masivo o permisos duplicados
 *   - `info`   → { hookSpecificOutput: { ... } } — .origin pendientes o ficheros del BC
 *   - `none`   → exit 0 sin salida
 *
 * Fail-open: el hook NUNCA revienta el flujo del agente por un fallo propio.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  bcScopeFiles,
  computeDecision,
  findDuplicatePermissions,
  isBulkAccept,
  parseCatalystCommand,
  type SeedSource,
} from '../../scripts/catalyst/regen-review.js';

// ---------------------------------------------------------------------------
// Parseo de git status
// ---------------------------------------------------------------------------

export interface GitStatusFindings {
  pendingOrigins: string[];
  changedBcScopeFiles: string[];
}

/**
 * Traduce `git status --porcelain` en las dos listas del veredicto.
 *
 * Formato de cada línea: dos columnas de estado, un espacio, la ruta. Los untracked
 * llegan como `??`. Un renombrado llega como `R  origen -> destino`, y aquí interesa el
 * destino.
 *
 * El `.origin.` con punto a cada lado es deliberado: distingue el fichero de conciliación
 * `index.origin.ts` de un fichero de dominio llamado `origin.ts` u `origins.ts`.
 */
export function parseGitStatus(porcelain: string, bcFiles: string[]): GitStatusFindings {
  const bcSet = new Set(bcFiles);
  const pendingOrigins: string[] = [];
  const changedBcScopeFiles: string[] = [];

  for (const rawLine of porcelain.split('\n')) {
    if (rawLine.trim().length === 0) continue;

    // Las dos primeras columnas son el estado; la ruta empieza en la tercera.
    let file = rawLine.slice(2).trim();
    if (file.length === 0) continue;

    // Renombrado: quedarse con el destino.
    const arrow = file.indexOf(' -> ');
    if (arrow !== -1) file = file.slice(arrow + 4).trim();

    // git entrecomilla rutas con caracteres especiales.
    if (file.startsWith('"') && file.endsWith('"')) file = file.slice(1, -1);

    if (file.includes('.origin.')) pendingOrigins.push(file);
    if (bcSet.has(file)) changedBcScopeFiles.push(file);
  }

  return { pendingOrigins, changedBcScopeFiles };
}

// ---------------------------------------------------------------------------
// Recogida de datos
// ---------------------------------------------------------------------------

/**
 * Elige la raíz del repositorio, en orden: lo que reporta git, la variable de entorno, el
 * cwd.
 *
 * `CLAUDE_PROJECT_DIR` no sirve por sí sola: dentro de un worktree apunta al checkout
 * donde arrancó la sesión, no al worktree. El hook leería el `git status` de otro
 * checkout y no vería nada — un FALSO NEGATIVO que aprueba en silencio, el modo de fallo
 * peligroso. Es el mismo problema que documenta el test de `lint-barrels`.
 */
export function pickRepoRoot(
  gitTopLevel: string,
  envDir: string | undefined,
  cwd: string,
): string {
  const fromGit = gitTopLevel.trim();
  if (fromGit.length > 0) return fromGit;
  return envDir ?? cwd;
}

function readGitTopLevel(cwd: string): string {
  const result = spawnSync('git', ['rev-parse', '--show-toplevel'], {
    cwd,
    encoding: 'utf8',
    timeout: 10_000,
  });
  return result.status === 0 ? (result.stdout ?? '') : '';
}

function readGitStatus(repoRoot: string): string {
  const result = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 10_000,
  });
  return result.status === 0 ? (result.stdout ?? '') : '';
}

/** Lee los `<bc>.seed.ts` de todos los bounded contexts del backend. */
function readSeedSources(repoRoot: string): SeedSource[] {
  const appDir = path.join(repoRoot, 'backend', 'src', '@app');
  const sources: SeedSource[] = [];

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(appDir, { withFileTypes: true });
  } catch {
    return sources;
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const seed = path.join(appDir, entry.name, `${entry.name}.seed.ts`);
    try {
      sources.push({
        file: path.relative(repoRoot, seed),
        content: fs.readFileSync(seed, 'utf8'),
      });
    } catch {
      // El bounded context no tiene seed: normal, se salta.
    }
  }

  return sources;
}

// ---------------------------------------------------------------------------
// stdin
// ---------------------------------------------------------------------------

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => resolve(data));
    // Ejecutado a mano sin pipe: no colgar esperando un stdin inexistente.
    if (process.stdin.isTTY) resolve('');
  });
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const raw = await readStdin();
  if (!raw.trim()) return;

  let payload: { tool_input?: { command?: string } };
  try {
    payload = JSON.parse(raw);
  } catch {
    return;
  }

  const command = payload.tool_input?.command;
  if (!command) return;

  const parsed = parseCatalystCommand(command);
  if (!parsed) return;

  try {
    const cwd = process.cwd();
    const repoRoot = pickRepoRoot(
      readGitTopLevel(cwd),
      process.env.CLAUDE_PROJECT_DIR,
      cwd,
    );

    if (parsed.kind === 'origin-accept') {
      if (!isBulkAccept(parsed.pathspec)) return;
      const decision = computeDecision({
        bulkAccept: true,
        duplicates: [],
        pendingOrigins: [],
        changedBcScopeFiles: [],
      });
      process.stdout.write(JSON.stringify({ decision: 'block', reason: decision.reason }));
      return;
    }

    const { pendingOrigins, changedBcScopeFiles } = parseGitStatus(
      readGitStatus(repoRoot),
      bcScopeFiles(parsed.boundedContext),
    );
    const duplicates = findDuplicatePermissions(readSeedSources(repoRoot));

    const decision = computeDecision({
      bulkAccept: false,
      duplicates,
      pendingOrigins,
      changedBcScopeFiles,
    });

    if (decision.verdict === 'block') {
      process.stdout.write(JSON.stringify({ decision: 'block', reason: decision.reason }));
      return;
    }

    if (decision.verdict === 'info') {
      process.stdout.write(
        JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PostToolUse',
            additionalContext: decision.reason,
          },
        }),
      );
    }
  } catch {
    // Fail-open: nunca reventar el flujo del agente por un fallo del hook.
    return;
  }
}

/**
 * Ejecuta main() SOLO cuando este fichero es el entrypoint del proceso. Sin esta guarda,
 * importarlo desde su test ejecutaría main() y se quedaría colgado esperando un stdin que
 * nunca llega.
 */
function isInvokedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isInvokedDirectly()) void main();
