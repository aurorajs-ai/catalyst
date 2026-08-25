#!/usr/bin/env tsx
/**
 * Revisión obligatoria tras un `catalyst generate`.
 *
 * Lógica pura, sin acceso a disco ni a git: el hook
 * `.claude/hooks/catalyst-regen-review.ts` recoge los datos y llama aquí. Ese reparto
 * mantiene esta parte comprobable con un test unitario, igual que
 * `scripts/harness-rules/lint-barrels.ts`.
 *
 * Qué vigila y por qué, tras el incidente del 2026-08-24:
 *
 * 1. `catalyst origin accept` sobre un directorio. Un `.origin` no es una decisión
 *    binaria: es una fusión a tres bandas (generador, desarrollador, sesión en curso).
 *    Hay que aplicar SOLO las líneas del cambio en curso. Un accept masivo lo impide, y
 *    fue lo que importó un cambio de imports al barrel que rompió la DI de NestJS.
 *
 * 2. Permisos duplicados en los seeds. Todos los permisos entran en UNA orden SQL con
 *    `ON CONFLICT` sobre el nombre; dos filas con el mismo nombre en la misma orden
 *    revientan el arranque con Postgres 21000. No admite criterio, así que bloquea.
 *
 * 3. Ficheros de alcance del bounded context. El registro de integridad del generador es
 *    POR MÓDULO, así que estos tres no están protegidos: se reescriben sin dejar
 *    `.origin` y sin avisar. Detectarlo es mecánico; decidir si el cambio es legítimo
 *    no lo es, así que solo informa.
 *
 * 4. `.origin` pendientes. Esperados tras un generate, así que solo informan. Bloquear
 *    aquí sonaría siempre y dejaría de avisar de nada.
 */

// ---------------------------------------------------------------------------
// Comando
// ---------------------------------------------------------------------------

export type CatalystCommand =
  | {
      kind: 'generate';
      scope: string;
      boundedContext: string;
      module: string;
      force: boolean;
    }
  | { kind: 'origin-accept'; pathspec: string | undefined };

/**
 * Prefijo de posición de comando: inicio de línea o tras un separador de shell, con el
 * lanzador opcional. Sin esto, cualquier comando que solo MENCIONE la orden dentro de una
 * cadena entrecomillada la dispararía — un `echo` de un payload de prueba, un `grep` en la
 * documentación. El hook llegaba a bloquearse a sí mismo.
 *
 * Se comprueba la posición en vez de borrar las comillas porque borrarlas rompe
 * `--name="<bc>/<módulo>"`.
 */
const COMMAND_POSITION = String.raw`(?:^\s*|[\n;&|]\s*)(?:npx\s+|pnpm\s+exec\s+|bunx\s+)?`;

const GENERATE_RE = new RegExp(
  COMMAND_POSITION + String.raw`catalyst\s+generate\s+(back|front)\s+module\b([^&|;]*)`,
);
const NAME_RE = /--name[=\s]+["']?([\w.-]+)\/([\w.-]+)["']?/;
const ORIGIN_ACCEPT_RE = new RegExp(
  COMMAND_POSITION + String.raw`catalyst\s+origin\s+accept\b([^&|;>]*)`,
);

/**
 * Recorta el cuerpo de un heredoc: lo que va dentro es DATO, no comandos.
 *
 * Sin este recorte, documentar la propia orden dentro de un `<<'EOF'` la dispara — pasó al
 * escribir los bloques de ejemplo de la skill `catalyst-cli`. Se analiza solo lo que
 * precede al operador, que es donde vive el comando real (`python3 - <<'PY'`).
 */
function stripHeredocBody(command: string): string {
  const operator = command.search(/<<-?\s*['"]?\w/);
  return operator === -1 ? command : command.slice(0, operator);
}

/**
 * Reconoce los dos comandos que exigen revisión. Devuelve `null` para todo lo demás,
 * incluidos los verbos de `origin` que NO adoptan la propuesta (`reject`, `list`,
 * `diff`, `ignore`) y comandos ajenos como `pnpm db:generate`.
 */
export function parseCatalystCommand(rawCommand: string): CatalystCommand | null {
  const command = stripHeredocBody(rawCommand);
  const generate = GENERATE_RE.exec(command);
  if (generate) {
    const tail = generate[2] ?? '';
    const name = NAME_RE.exec(tail);
    if (name) {
      return {
        kind: 'generate',
        scope: generate[1],
        boundedContext: name[1],
        module: name[2],
        force: /--force\b/.test(tail),
      };
    }
  }

  const accept = ORIGIN_ACCEPT_RE.exec(command);
  if (accept) {
    const token = (accept[1] ?? '')
      .split(/\s+/)
      .map((t) => t.trim())
      .find((t) => t.length > 0 && !t.startsWith('-'));
    return { kind: 'origin-accept', pathspec: token };
  }

  return null;
}

/**
 * Un pathspec es masivo cuando abarca más de un fichero: ausente, `.`, con barra final,
 * o sin extensión en el último segmento. Solo un fichero concreto permite decidir trozo
 * a trozo.
 */
export function isBulkAccept(pathspec: string | undefined): boolean {
  if (!pathspec) return true;
  // `<path>` / `<file>`: placeholder de documentación. En una shell real los ángulos
  // serían redirección, nunca parte de una ruta, así que no es un accept masivo.
  if (pathspec.includes('<') || pathspec.includes('>')) return false;
  if (pathspec === '.' || pathspec.endsWith('/')) return true;
  const basename = pathspec.split('/').pop() ?? '';
  return !basename.includes('.');
}

// ---------------------------------------------------------------------------
// Permisos duplicados
// ---------------------------------------------------------------------------

export interface PermissionOccurrence {
  file: string;
  id: string;
  name: string;
}

export interface PermissionDuplicate {
  kind: 'name' | 'id';
  value: string;
  occurrences: PermissionOccurrence[];
}

export interface SeedSource {
  file: string;
  content: string;
}

const PERMISSIONS_BLOCK_RE = /export const permissions\s*(?::[^=]*)?=\s*\[([\s\S]*?)\n\];/;
// Entradas del array. `[^{}]*` basta porque un permiso solo anida `roleIds: []`.
const PERMISSION_ENTRY_RE = /\{([^{}]*)\}/g;

/**
 * Busca nombres e identificadores repetidos, acotado al array `permissions`.
 *
 * El acotado es la parte importante: `common.seed.ts` tiene cientos de nombres de países
 * y regiones legítimamente repetidos en OTRAS tablas. Un grep de `name:` sobre el fichero
 * completo produce cientos de falsos positivos.
 */
export function findDuplicatePermissions(sources: SeedSource[]): PermissionDuplicate[] {
  const byName = new Map<string, PermissionOccurrence[]>();
  const byId = new Map<string, PermissionOccurrence[]>();

  for (const source of sources) {
    const block = PERMISSIONS_BLOCK_RE.exec(source.content);
    if (!block) continue;

    PERMISSION_ENTRY_RE.lastIndex = 0;
    let entry: RegExpExecArray | null;
    while ((entry = PERMISSION_ENTRY_RE.exec(block[1])) !== null) {
      const body = entry[1];
      const id = /\bid:\s*'([^']+)'/.exec(body)?.[1];
      const name = /\bname:\s*'([^']+)'/.exec(body)?.[1];
      if (!id || !name) continue;

      const occurrence: PermissionOccurrence = { file: source.file, id, name };
      byName.set(name, [...(byName.get(name) ?? []), occurrence]);
      byId.set(id, [...(byId.get(id) ?? []), occurrence]);
    }
  }

  const duplicates: PermissionDuplicate[] = [];
  for (const [value, occurrences] of byName) {
    if (occurrences.length > 1) duplicates.push({ kind: 'name', value, occurrences });
  }
  for (const [value, occurrences] of byId) {
    if (occurrences.length > 1) duplicates.push({ kind: 'id', value, occurrences });
  }
  return duplicates;
}

// ---------------------------------------------------------------------------
// Ficheros de alcance del bounded context
// ---------------------------------------------------------------------------

/**
 * Los tres ficheros que pertenecen a TODO el bounded context y que el generador
 * reescribe desde la vista parcial de un solo módulo, sin dejar `.origin`.
 */
export function bcScopeFiles(boundedContext: string): string[] {
  const front = `frontend/src/app/domains/admin/apps/${boundedContext}`;
  return [
    `backend/src/@app/${boundedContext}/${boundedContext}.seed.ts`,
    `${front}/${boundedContext}.navigation.ts`,
    `${front}/${boundedContext}-icons.providers.ts`,
  ];
}

// ---------------------------------------------------------------------------
// Veredicto
// ---------------------------------------------------------------------------

export interface ReviewInput {
  bulkAccept: boolean;
  duplicates: PermissionDuplicate[];
  pendingOrigins: string[];
  changedBcScopeFiles: string[];
}

export interface ReviewDecision {
  verdict: 'block' | 'info' | 'none';
  reason: string;
}

/**
 * El bloqueo gana al aviso, pero el mensaje nombra SIEMPRE todo lo que hay que revisar:
 * quien recibe un bloqueo por permisos duplicados también necesita saber qué `.origin`
 * quedan pendientes.
 */
export function computeDecision(input: ReviewInput): ReviewDecision {
  const { bulkAccept, duplicates, pendingOrigins, changedBcScopeFiles } = input;
  const sections: string[] = [];

  if (bulkAccept) {
    sections.push(
      [
        'BLOQUEO — `catalyst origin accept` sobre un directorio.',
        'Un .origin no se acepta ni se rechaza en bloque: es una fusión a tres bandas.',
        'Evalúa el diff trozo a trozo y aplica SOLO las líneas del cambio en curso,',
        'respetando las customizaciones anteriores.',
        'Ve fichero a fichero con `catalyst origin diff <path>`. Si la propuesta mezcla',
        'lo que buscas con deriva del generador, recházala y aplica las líneas a mano.',
      ].join('\n'),
    );
  }

  if (duplicates.length > 0) {
    const lines = duplicates.map(
      (d) =>
        `  ${d.kind === 'name' ? 'nombre' : 'id'} repetido: ${d.value}\n` +
        d.occurrences.map((o) => `    ${o.file}  (id ${o.id})`).join('\n'),
    );
    sections.push(
      [
        'BLOQUEO — permisos duplicados en los seeds.',
        'Los permisos entran en UNA orden SQL con ON CONFLICT sobre el nombre. Dos filas',
        'con la misma clave en la misma orden rompen el arranque (Postgres 21000).',
        ...lines,
      ].join('\n'),
    );
  }

  if (changedBcScopeFiles.length > 0) {
    sections.push(
      [
        'REVISAR — ficheros de alcance del bounded context modificados.',
        'El generador los reescribe desde la vista de un solo módulo y NO deja .origin,',
        'así que no salen en `catalyst origin list`. Regla: revertir salvo prueba en',
        'contra; comprueba el historial (`git log -S`) antes de aceptar una entrada nueva.',
        ...changedBcScopeFiles.map((f) => `  ${f}`),
      ].join('\n'),
    );
  }

  if (pendingOrigins.length > 0) {
    sections.push(
      [
        `REVISAR — ${pendingOrigins.length} fichero(s) .origin pendientes.`,
        'Evalúalos trozo a trozo. No uses accept sobre un directorio.',
        ...pendingOrigins.map((f) => `  ${f}`),
      ].join('\n'),
    );
  }

  if (sections.length === 0) return { verdict: 'none', reason: '' };

  return {
    verdict: bulkAccept || duplicates.length > 0 ? 'block' : 'info',
    reason: sections.join('\n\n'),
  };
}
