/**
 * Contrato de `parseGitStatus`, la única pieza con lógica propia del hook: traduce la
 * salida de `git status --porcelain` en las dos listas que el veredicto necesita.
 *
 * Runner: `tsx --test`. Se lanza con `pnpm test:hooks`.
 *
 * Por qué se prueba justo esto: el hook se apoya en UNA llamada a git para responder dos
 * preguntas a la vez (qué `.origin` hay pendientes y qué ficheros de alcance del BC
 * cambiaron). Si el parseo falla, el hook no revienta: se queda callado y aprueba todo.
 * Es un FALSO NEGATIVO, el modo de fallo peligroso, porque parece que no hay nada que
 * revisar. Los casos de abajo fijan los formatos que git usa de verdad: untracked `??`,
 * columnas de staged y unstaged, y renombrados con flecha.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseGitStatus, pickRepoRoot } from './catalyst-regen-review.ts';

const BC_FILES = [
  'backend/src/@app/production-planning/production-planning.seed.ts',
  'frontend/src/app/domains/admin/apps/production-planning/production-planning.navigation.ts',
  'frontend/src/app/domains/admin/apps/production-planning/production-planning-icons.providers.ts',
];

describe('parseGitStatus', () => {
  it('recoge los .origin como untracked', () => {
    const porcelain = [
      '?? backend/src/@app/iam/account/index.origin.ts',
      '?? backend/src/@api/iam/account/graphql/iam-account.origin.graphql',
    ].join('\n');
    const { pendingOrigins } = parseGitStatus(porcelain, BC_FILES);
    assert.deepEqual(pendingOrigins, [
      'backend/src/@app/iam/account/index.origin.ts',
      'backend/src/@api/iam/account/graphql/iam-account.origin.graphql',
    ]);
  });

  it('no confunde un fichero llamado origin con un .origin de conciliación', () => {
    const porcelain = '?? backend/src/@app/iam/origin.ts\n M backend/src/origins.ts';
    assert.deepEqual(parseGitStatus(porcelain, BC_FILES).pendingOrigins, []);
  });

  it('detecta un fichero de alcance del BC modificado sin stagear', () => {
    const porcelain =
      ' M frontend/src/app/domains/admin/apps/production-planning/production-planning.navigation.ts';
    const { changedBcScopeFiles } = parseGitStatus(porcelain, BC_FILES);
    assert.deepEqual(changedBcScopeFiles, [
      'frontend/src/app/domains/admin/apps/production-planning/production-planning.navigation.ts',
    ]);
  });

  it('detecta un fichero de alcance del BC ya stageado', () => {
    // Primera columna ocupada, segunda vacía: el formateador del harness stagea solo.
    const porcelain = 'M  backend/src/@app/production-planning/production-planning.seed.ts';
    assert.deepEqual(parseGitStatus(porcelain, BC_FILES).changedBcScopeFiles, [
      'backend/src/@app/production-planning/production-planning.seed.ts',
    ]);
  });

  it('resuelve un renombrado quedándose con el destino', () => {
    const porcelain =
      'R  frontend/src/old.ts -> frontend/src/app/domains/admin/apps/production-planning/production-planning-icons.providers.ts';
    assert.deepEqual(parseGitStatus(porcelain, BC_FILES).changedBcScopeFiles, [
      'frontend/src/app/domains/admin/apps/production-planning/production-planning-icons.providers.ts',
    ]);
  });

  it('ignora los ficheros que no son de alcance del BC', () => {
    const porcelain = [
      ' M backend/src/@app/production-planning/production-order-position/index.ts',
      ' M frontend/src/app/aurora.types.ts',
    ].join('\n');
    const parsed = parseGitStatus(porcelain, BC_FILES);
    assert.deepEqual(parsed.changedBcScopeFiles, []);
    assert.deepEqual(parsed.pendingOrigins, []);
  });

  it('devuelve listas vacías con un árbol limpio', () => {
    const parsed = parseGitStatus('', BC_FILES);
    assert.deepEqual(parsed.pendingOrigins, []);
    assert.deepEqual(parsed.changedBcScopeFiles, []);
  });

  it('tolera líneas en blanco y espacios sobrantes', () => {
    const porcelain = '\n?? backend/src/a.origin.ts\n\n';
    assert.deepEqual(parseGitStatus(porcelain, BC_FILES).pendingOrigins, [
      'backend/src/a.origin.ts',
    ]);
  });
});

describe('pickRepoRoot', () => {
  it('prefiere la raíz que reporta git sobre la variable de entorno', () => {
    // Dentro de un worktree, CLAUDE_PROJECT_DIR apunta al checkout donde arrancó la
    // sesión, no al worktree. Leer el git status de ese otro checkout da un FALSO
    // NEGATIVO: el hook no ve nada y aprueba en silencio.
    assert.equal(
      pickRepoRoot('/repos/worktrees/mi-rama', '/repos/principal', '/repos/worktrees/mi-rama/backend'),
      '/repos/worktrees/mi-rama',
    );
  });

  it('cae a la variable de entorno cuando git no responde', () => {
    assert.equal(pickRepoRoot('', '/repos/principal', '/tmp'), '/repos/principal');
  });

  it('cae al cwd cuando no hay nada más', () => {
    assert.equal(pickRepoRoot('', undefined, '/tmp/algun-sitio'), '/tmp/algun-sitio');
  });

  it('ignora el espacio en blanco de la salida de git', () => {
    assert.equal(pickRepoRoot('  /repos/x\n', '/repos/principal', '/tmp'), '/repos/x');
  });
});
