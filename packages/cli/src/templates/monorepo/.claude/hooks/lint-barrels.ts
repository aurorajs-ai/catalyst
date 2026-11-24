#!/usr/bin/env tsx
/**
 * PostToolUse hook — lint de imports según HR-BARRELS-005 y HR-BARRELS-002 sobre
 * el fichero que Claude acaba de escribir o editar.
 *
 * Por qué un hook y no solo el pre-commit: el pre-commit corre sobre staged
 * (batch, en commit time); este hook corre INMEDIATAMENTE tras cada edición
 * individual del agente, cerrando el ciclo de feedback antes de que el código
 * llegue al staging.
 *
 * Decisión import-vs-subproceso (D8 del design):
 *   Se importan las funciones puras exportadas del core (`lintFile`,
 *   `isGeneratedFile`, `computeExitCode`) en lugar de lanzar un subproceso tsx.
 *   Razones:
 *     1. Evita el overhead de arrancar un segundo proceso tsx (latencia ~500 ms).
 *     2. La API exportada es suficiente para el análisis por-fichero.
 *     3. Las dos funciones internas del orquestador (`loadRuleMeta`,
 *        `loadBackendPaths`) son triviales — leen JSON/tsconfig del disco — y se
 *        reimplementan inline aquí con la misma lógica.
 *     4. Parsear stdout de un subproceso sería frágil ante cambios de formato.
 *   La única función no exportada que necesitamos es `loadRuleMeta` y
 *   `loadBackendPaths`; ambas se implementan directamente abajo.
 *
 * Alcance: solo ficheros .ts bajo las raíces gobernadas por HR-BARRELS:
 *   - backend/src/@api|@app|@bridges|@aurora/
 *   - frontend/src/app/domains/admin/apps/
 *
 * Respuesta JSON al harness:
 *   - Violación blocking (HR-BARRELS-002 hoy) → { decision: "block", reason: "..." }
 *   - Solo informational (HR-BARRELS-005 hoy) → { hookSpecificOutput: { ... } }
 *   - Fichero generado, sin hallazgos, o cualquier error interno → exit 0 sin output
 *
 * Fail-open: el hook NUNCA revienta el flujo del agente por un fallo propio.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  computeExitCode,
  isGeneratedFile,
  lintFile,
  type TsconfigPaths,
} from '../../scripts/harness-rules/lint-barrels.js';

// ---------------------------------------------------------------------------
// Raíces gobernadas (mismas que el script principal)
// ---------------------------------------------------------------------------
const GOVERNED_BACKEND_RE =
  /\/backend\/src\/(@api|@app|@bridges|@aurora)\//;
const GOVERNED_FRONTEND_RE =
  /\/frontend\/src\/app\/domains\/admin\/apps\//;

function isGoverned(filePath: string): boolean {
  return GOVERNED_BACKEND_RE.test(filePath) || GOVERNED_FRONTEND_RE.test(filePath);
}

// ---------------------------------------------------------------------------
// Resolución de la raíz del repositorio
// ---------------------------------------------------------------------------
/** Marcador de raíz: lo lee `loadRuleMeta`, así que su ausencia ya rompería el hook. */
const ROOT_MARKER = path.join('blueprint', 'harness-rules-index.json');

/**
 * Deriva la raíz del checkout que REALMENTE contiene el fichero editado,
 * subiendo directorios hasta encontrar el marcador de raíz.
 *
 * Por qué no basta `CLAUDE_PROJECT_DIR`: apunta al checkout donde arrancó la
 * sesión. Dentro de un git worktree el fichero editado vive en otro árbol, y
 * `repoRoot` es el ancla de todo el análisis — `unitOf()` clasifica un fichero
 * comprobando que su ruta empiece por `<repoRoot>/backend/src`, y los alias
 * salen de `<repoRoot>/backend/tsconfig.json`.
 *
 * Con la raíz equivocada no casa nada, `unitOf()` devuelve `undefined` y el
 * hook no emite NINGÚN hallazgo. El fallo es un falso negativo, no un falso
 * positivo: la guarda calla y aprueba cualquier fichero. Medido sobre
 * `frontend/src/app/domains/admin/apps/tools/tools.routes.ts`, que da 30
 * hallazgos con la raíz correcta y 0 con la del checkout principal.
 *
 * @param filePath - Ruta del fichero que Claude acaba de escribir o editar.
 * @param fallback - Raíz a devolver si no hay marcador por encima del fichero.
 * @returns La raíz del checkout que contiene `filePath`, o `fallback`.
 */
export function resolveRepoRoot(filePath: string, fallback: string): string {
  // Una ruta relativa se resolvería contra el cwd del proceso del hook, que no
  // tiene por qué ser el checkout del fichero — justo el fallo que esta función
  // existe para evitar. Los payloads de Claude Code siempre traen ruta absoluta.
  if (!path.isAbsolute(filePath)) return fallback;
  let dir = path.dirname(filePath);
  for (;;) {
    if (fs.existsSync(path.join(dir, ROOT_MARKER))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return fallback;
    dir = parent;
  }
}

// ---------------------------------------------------------------------------
// Lectura del índice de reglas (equivalente a loadRuleMeta del script)
// ---------------------------------------------------------------------------
interface RuleMeta {
  severity: 'blocking' | 'informational';
  state: string;
}

interface RuleIndex {
  rule005: RuleMeta;
  rule002: RuleMeta;
  rule005Active: boolean;
  rule002Active: boolean;
}

function loadRuleMeta(repoRoot: string): RuleIndex {
  const indexPath = path.join(repoRoot, 'blueprint', 'harness-rules-index.json');
  const raw = fs.readFileSync(indexPath, 'utf-8');
  const index = JSON.parse(raw) as {
    byId: Record<string, { severity: string; state: string }>;
  };

  function toMeta(id: string): RuleMeta {
    const entry = index.byId[id];
    if (!entry) return { severity: 'informational', state: 'active' };
    return {
      severity: (entry.severity as RuleMeta['severity']) ?? 'informational',
      state: entry.state ?? 'active',
    };
  }

  // HR-BARRELS-001 was derogated and replaced by HR-BARRELS-003 (task 5.1/5.5), which was in
  // turn derogated and replaced by HR-BARRELS-004 (T-45: the dynamic-import exception had been
  // edited in place onto HR-BARRELS-003 instead of derogate+create — see
  // blueprint/harness-rules/barrels.md), itself replaced by HR-BARRELS-005 (T-235: intra-BC `@app`
  // exemption). The deep-path check is now governed by the new id,
  // matching the shared script's own `loadRuleMeta` (scripts/harness-rules/lint-barrels.ts).
  const rule005 = toMeta('HR-BARRELS-005');
  const rule002 = toMeta('HR-BARRELS-002');

  return {
    rule005,
    rule002,
    rule005Active: rule005.state === 'active',
    rule002Active: rule002.state === 'active',
  };
}

// ---------------------------------------------------------------------------
// Lectura de paths del tsconfig del backend (equivalente a loadBackendPaths)
// ---------------------------------------------------------------------------
function loadBackendPaths(repoRoot: string): TsconfigPaths {
  const tsconfig = path.join(repoRoot, 'backend', 'tsconfig.json');
  const raw = fs.readFileSync(tsconfig, 'utf-8');
  const parsed = JSON.parse(raw) as {
    compilerOptions?: { paths?: Record<string, string[]> };
  };
  const relativePaths = parsed.compilerOptions?.paths ?? {};

  const backendDir = path.join(repoRoot, 'backend');
  const result: TsconfigPaths = {};
  for (const [pattern, targets] of Object.entries(relativePaths)) {
    result[pattern] = targets.map((t) => path.join(backendDir, t));
  }
  return result;
}

// ---------------------------------------------------------------------------
// Lectura de stdin
// ---------------------------------------------------------------------------
function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => resolve(data));
    // Ejecutado a mano sin pipe: no colgar esperando stdin inexistente.
    if (process.stdin.isTTY) resolve('');
  });
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------
async function main(): Promise<void> {
  const raw = await readStdin();
  if (!raw.trim()) return;

  let payload: { tool_input?: { file_path?: string }; tool_response?: { filePath?: string } };
  try {
    payload = JSON.parse(raw);
  } catch {
    // Payload inválido → fail-open
    return;
  }

  const filePath = payload.tool_response?.filePath ?? payload.tool_input?.file_path;
  if (!filePath) return;

  // Solo ficheros .ts
  if (!filePath.endsWith('.ts')) return;

  // Solo raíces gobernadas
  if (!isGoverned(filePath)) return;

  try {
    const content = fs.readFileSync(filePath, 'utf-8');

    // Fichero generado → salida silenciosa (D7 del design)
    if (isGeneratedFile(content)) return;

    const repoRoot = resolveRepoRoot(
      filePath,
      process.env.CLAUDE_PROJECT_DIR ?? process.cwd(),
    );
    const { rule005, rule002, rule005Active, rule002Active } = loadRuleMeta(repoRoot);
    const tsconfigPaths = loadBackendPaths(repoRoot);

    const rawFindings = lintFile(filePath, content, tsconfigPaths, repoRoot);

    // Filtrar por reglas activas. El tag interno 'kind: 001' identifica la
    // FAMILIA de chequeo (deep-path) heredada de HR-BARRELS-001, no el id de
    // catálogo que la gobierna hoy — ese es HR-BARRELS-005 (T-235).
    const findings001 = rule005Active
      ? rawFindings.filter((f) => f.kind === '001')
      : [];
    const findings002 = rule002Active
      ? rawFindings.filter((f) => f.kind === '002')
      : [];

    const allFindings = [...findings001, ...findings002];

    if (allFindings.length === 0) return;

    // Calcular severidad predominante (D6 del design)
    const exitCode = computeExitCode(
      allFindings.map((f) => ({ kind: f.kind, isGenerated: false })),
      rule005.severity,
      rule002.severity,
      rule005Active,
      rule002Active,
    );

    if (exitCode === 1) {
      // Violación blocking → decision: block. Los hallazgos que bloquean son los de
      // CUALQUIER regla cuya severidad sea blocking (D6: si la 005 sube a blocking en
      // el catálogo, entra aquí sola, con su título y detalle correctos).
      const blockingFindings = allFindings.filter(
        (f) => (f.kind === '001' ? rule005.severity : rule002.severity) === 'blocking',
      );
      const ruleIds = [...new Set(blockingFindings.map((f) => `HR-BARRELS-${f.kind}`))].join(', ');
      const lines = blockingFindings.map((f) => {
        const lineStr = f.line > 0 ? `:${f.line}` : '';
        const where = `${path.relative(repoRoot, f.file)}${lineStr}`;
        if (f.kind === '001') {
          const barrel = f.suggestedBarrel ? ` → barrel sugerido: ${f.suggestedBarrel}` : '';
          return `  ${f.specifier}${barrel} (${where})`;
        }
        return `  ${f.message} (${where})`;
      });

      const reason = [
        `${ruleIds} (blocking): violación de barrel en ${path.relative(repoRoot, filePath)}.`,
        ...lines,
        '',
        `Cómo corregir: consulta los casos exhaustivos de ${ruleIds} en blueprint/harness-rules/barrels.md.`,
      ].join('\n');

      process.stdout.write(JSON.stringify({ decision: 'block', reason }));
      return;
    }

    if (exitCode === 2) {
      // Solo hallazgos informativos → hookSpecificOutput
      const infLines = findings001.map((f) => {
        if (f.kind === '001') {
          const barrel = f.suggestedBarrel ? ` → barrel sugerido: ${f.suggestedBarrel}` : '';
          return `${path.relative(repoRoot, f.file)}:${f.line}  ${f.specifier}${barrel}`;
        }
        return '';
      });

      const additionalContext = [
        `HR-BARRELS-005 (informational): deep-path imports detectados.`,
        ...infLines,
        'Importa por barrel en lugar de por fichero de implementación.',
      ].join('\n');

      process.stdout.write(
        JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PostToolUse',
            additionalContext,
          },
        }),
      );
      return;
    }
  } catch {
    // Cualquier error interno → fail-open (D8 del design)
    return;
  }
}

/**
 * Ejecuta main() SOLO cuando este fichero es el entrypoint del proceso (la
 * invocación real del hook), NO cuando se importa — p.ej. desde su test
 * unitario. Sin esta guarda, importar el módulo para probar `resolveRepoRoot`
 * ejecutaría main() y se quedaría colgado esperando un stdin que nunca llega.
 */
function isInvokedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    // Fallo al resolver → NO ejecutar main(). Coherente con el fail-open del
    // hook: nunca reventar el flujo del agente por un problema propio.
    return false;
  }
}

if (isInvokedDirectly()) void main();
