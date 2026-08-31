/**
 * Contrato de la revisión obligatoria tras un `catalyst generate`.
 *
 * Runner: `node --import tsx --test` (patrón de scripts/theme y scripts/harness-rules).
 * Lanzar con `pnpm test:catalyst-regen`.
 *
 * Por qué existe: el 2026-08-24 un `catalyst generate --force` de UN módulo causó cuatro
 * daños. Tres fueron invisibles a `catalyst origin list`, porque el generador reescribe
 * ficheros de alcance del bounded context SIN dejar `.origin`. El cuarto llegó como
 * `.origin` y se adoptó con un `accept` masivo sobre un directorio, que importó deriva no
 * pedida y rompió la inyección de dependencias de NestJS al arrancar.
 *
 * Cada test de aquí abajo fija uno de esos cuatro agujeros.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  bcScopeFiles,
  computeDecision,
  findDuplicatePermissions,
  isBulkAccept,
  parseCatalystCommand,
} from './regen-review.ts';

describe('parseCatalystCommand', () => {
  it('reconoce un generate con --force y extrae bounded context y módulo', () => {
    const parsed = parseCatalystCommand(
      'catalyst generate back module --name=production-planning/production-order-position --force',
    );
    assert.deepEqual(parsed, {
      kind: 'generate',
      scope: 'back',
      boundedContext: 'production-planning',
      module: 'production-order-position',
      force: true,
    });
  });

  it('reconoce un generate sin --force', () => {
    const parsed = parseCatalystCommand('catalyst generate front module --name=iam/account');
    assert.equal(parsed?.kind, 'generate');
    assert.equal(parsed && 'force' in parsed && parsed.force, false);
  });

  it('acepta --name con espacio en vez de igual', () => {
    const parsed = parseCatalystCommand('catalyst generate back module --name iam/role --force');
    assert.equal(parsed?.kind, 'generate');
    assert.equal(parsed && 'boundedContext' in parsed && parsed.boundedContext, 'iam');
  });

  it('reconoce un origin accept y conserva el pathspec', () => {
    assert.deepEqual(parseCatalystCommand('catalyst origin accept backend/'), {
      kind: 'origin-accept',
      pathspec: 'backend/',
    });
  });

  it('reconoce un origin accept sin pathspec', () => {
    assert.deepEqual(parseCatalystCommand('catalyst origin accept'), {
      kind: 'origin-accept',
      pathspec: undefined,
    });
  });

  it('ignora los verbos de origin que no adoptan la propuesta', () => {
    assert.equal(parseCatalystCommand('catalyst origin reject backend/'), null);
    assert.equal(parseCatalystCommand('catalyst origin list'), null);
    assert.equal(parseCatalystCommand('catalyst origin diff backend/foo.ts'), null);
  });

  it('ignora cualquier otro comando', () => {
    assert.equal(parseCatalystCommand('pnpm cli:build'), null);
    assert.equal(parseCatalystCommand('git status'), null);
    // "generate" sin ser de catalyst no debe disparar nada.
    assert.equal(parseCatalystCommand('pnpm db:generate --name x'), null);
  });

  it('reconoce el comando aunque venga encadenado con && o dentro de un pipe', () => {
    const parsed = parseCatalystCommand(
      'pnpm cli:build && catalyst generate back module --name=iam/account --force > /tmp/log 2>&1',
    );
    assert.equal(parsed?.kind, 'generate');
    assert.equal(parsed && 'force' in parsed && parsed.force, true);
  });

  it('exige posición de comando: no dispara con el texto dentro de una cadena entrecomillada', () => {
    // Falso positivo real: al probar el hook a mano, el payload JSON lleva el comando
    // dentro de comillas. Sin esta regla el hook se bloquea a sí mismo.
    assert.equal(
      parseCatalystCommand(
        `echo '{"tool_input":{"command":"catalyst origin accept backend/"}}' | npx tsx hook.ts`,
      ),
      null,
    );
    assert.equal(
      parseCatalystCommand('grep -rn "catalyst generate back module" docs/'),
      null,
    );
  });

  it('reconoce el comando lanzado a través de npx o pnpm exec', () => {
    assert.equal(parseCatalystCommand('npx catalyst origin accept backend/')?.kind, 'origin-accept');
    assert.equal(
      parseCatalystCommand('pnpm exec catalyst generate back module --name=iam/role')?.kind,
      'generate',
    );
  });

  it('ignora el cuerpo de un heredoc: es dato, no comando', () => {
    // Falso positivo real: documentar el propio comando dentro de un heredoc disparaba
    // el bloqueo. El cuerpo de un heredoc no se ejecuta como comando.
    const conHeredoc = [
      "python3 - <<'PY'",
      "s = 'texto'",
      '# ejemplo documentado:',
      '     catalyst origin accept <path>',
      'PY',
    ].join('\n');
    assert.equal(parseCatalystCommand(conHeredoc), null);
  });

  it('sigue viendo el comando real que precede a un heredoc', () => {
    const mixto = ["catalyst origin accept backend/ && cat <<'EOF'", 'texto', 'EOF'].join('\n');
    assert.equal(parseCatalystCommand(mixto)?.kind, 'origin-accept');
  });

  it('no rompe --name entrecomillado', () => {
    const parsed = parseCatalystCommand('catalyst generate back module --name="iam/role" --force');
    assert.equal(parsed?.kind, 'generate');
    assert.equal(parsed && 'module' in parsed && parsed.module, 'role');
  });
});

describe('isBulkAccept', () => {
  it('trata la ausencia de pathspec como masiva', () => {
    assert.equal(isBulkAccept(undefined), true);
  });

  it('trata un directorio como masivo', () => {
    assert.equal(isBulkAccept('backend/'), true);
    assert.equal(isBulkAccept('backend/src/@app/production-planning'), true);
    assert.equal(isBulkAccept('.'), true);
  });

  it('un placeholder de documentacion no es una ruta', () => {
    // `<path>` y `<file>` aparecen en los bloques de codigo de la skill. En una shell
    // real los angulos serian redireccion, nunca parte de una ruta.
    assert.equal(isBulkAccept('<path>'), false);
    assert.equal(isBulkAccept('<file>'), false);
  });

  it('acepta un fichero concreto', () => {
    assert.equal(isBulkAccept('backend/src/@app/iam/account/index.ts'), false);
    assert.equal(isBulkAccept('frontend/src/app/x.component.origin.ts'), false);
    assert.equal(isBulkAccept('backend/src/@api/x.graphql'), false);
  });
});

describe('findDuplicatePermissions', () => {
  const seedWithDuplicateName = `
export const permissions = [
  {
    id: '5f1b6361-9331-469c-9e8f-0f36dfaa6902',
    name: 'productionPlanning.accountProductionOrderPosition.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'b558e2e4-0f3c-5d96-b8d3-fbdabfa468cd',
    name: 'productionPlanning.accountProductionOrderPosition.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
];
`;

  it('detecta el nombre repetido con identificadores distintos', () => {
    const dups = findDuplicatePermissions([
      { file: 'production-planning.seed.ts', content: seedWithDuplicateName },
    ]);
    assert.equal(dups.length, 1);
    assert.equal(dups[0].kind, 'name');
    assert.equal(dups[0].value, 'productionPlanning.accountProductionOrderPosition.create');
    assert.equal(dups[0].occurrences.length, 2);
  });

  it('detecta un identificador repetido entre ficheros distintos', () => {
    const a = `
export const permissions = [
  { id: 'aaaaaaaa-0000-4000-8000-000000000001', name: 'iam.account.get', roleIds: [] },
];
`;
    const b = `
export const permissions = [
  { id: 'aaaaaaaa-0000-4000-8000-000000000001', name: 'tools.keyValue.get', roleIds: [] },
];
`;
    const dups = findDuplicatePermissions([
      { file: 'iam.seed.ts', content: a },
      { file: 'tools.seed.ts', content: b },
    ]);
    assert.equal(dups.length, 1);
    assert.equal(dups[0].kind, 'id');
  });

  it('NO mira fuera del array permissions: los nombres repetidos de otras tablas son legítimos', () => {
    // Trampa real: common.seed.ts tiene cientos de nombres de países y regiones
    // repetidos. Un grep de `name:` sobre todo el fichero da cientos de falsos positivos.
    const seed = `
export const permissions = [
  { id: 'bbbbbbbb-0000-4000-8000-000000000001', name: 'common.country.get', roleIds: [] },
];

export const countries = [
  { id: 'cc000001-0000-4000-8000-000000000001', name: 'Northern' },
  { id: 'cc000002-0000-4000-8000-000000000002', name: 'Northern' },
  { id: 'cc000003-0000-4000-8000-000000000003', name: 'Southern' },
];
`;
    assert.deepEqual(findDuplicatePermissions([{ file: 'common.seed.ts', content: seed }]), []);
  });

  it('no reporta nada cuando el catálogo está sano', () => {
    const seed = `
export const permissions = [
  { id: 'dddddddd-0000-4000-8000-000000000001', name: 'iam.account.get', roleIds: [] },
  { id: 'dddddddd-0000-4000-8000-000000000002', name: 'iam.account.create', roleIds: [] },
];
`;
    assert.deepEqual(findDuplicatePermissions([{ file: 'iam.seed.ts', content: seed }]), []);
  });

  it('tolera un fichero sin array permissions', () => {
    assert.deepEqual(findDuplicatePermissions([{ file: 'x.seed.ts', content: 'export const x = [];' }]), []);
  });
});

describe('bcScopeFiles', () => {
  it('devuelve los tres ficheros que el generador reescribe sin dejar .origin', () => {
    assert.deepEqual(bcScopeFiles('production-planning'), [
      'backend/src/@app/production-planning/production-planning.seed.ts',
      'frontend/src/app/domains/admin/apps/production-planning/production-planning.navigation.ts',
      'frontend/src/app/domains/admin/apps/production-planning/production-planning-icons.providers.ts',
    ]);
  });
});

describe('computeDecision', () => {
  const duplicate = {
    kind: 'name' as const,
    value: 'x.y.create',
    occurrences: [
      { file: 'a.seed.ts', id: '1', name: 'x.y.create' },
      { file: 'a.seed.ts', id: '2', name: 'x.y.create' },
    ],
  };

  it('bloquea un accept masivo: impide adoptar deriva no pedida', () => {
    const d = computeDecision({ bulkAccept: true, duplicates: [], pendingOrigins: [], changedBcScopeFiles: [] });
    assert.equal(d.verdict, 'block');
    assert.match(d.reason, /trozo a trozo/i);
  });

  it('bloquea un permiso duplicado: rompe el arranque, no admite criterio', () => {
    const d = computeDecision({ bulkAccept: false, duplicates: [duplicate], pendingOrigins: [], changedBcScopeFiles: [] });
    assert.equal(d.verdict, 'block');
    assert.match(d.reason, /x\.y\.create/);
  });

  it('informa, sin bloquear, de los .origin pendientes tras un generate', () => {
    // Tras un generate los .origin son ESPERADOS. Bloquear aquí sonaría siempre
    // y dejaría de avisar de nada.
    const d = computeDecision({
      bulkAccept: false,
      duplicates: [],
      pendingOrigins: ['backend/src/a.origin.ts'],
      changedBcScopeFiles: [],
    });
    assert.equal(d.verdict, 'info');
    assert.match(d.reason, /a\.origin\.ts/);
  });

  it('informa de los ficheros de alcance del BC que cambiaron, con la regla de revertir', () => {
    const d = computeDecision({
      bulkAccept: false,
      duplicates: [],
      pendingOrigins: [],
      changedBcScopeFiles: ['frontend/src/app/domains/admin/apps/x/x.navigation.ts'],
    });
    assert.equal(d.verdict, 'info');
    assert.match(d.reason, /x\.navigation\.ts/);
    assert.match(d.reason, /revertir/i);
  });

  it('el bloqueo gana al aviso cuando coinciden', () => {
    const d = computeDecision({
      bulkAccept: false,
      duplicates: [duplicate],
      pendingOrigins: ['backend/src/a.origin.ts'],
      changedBcScopeFiles: ['x/x.seed.ts'],
    });
    assert.equal(d.verdict, 'block');
    // Sigue nombrando todo lo que hay que revisar, no solo la causa del bloqueo.
    assert.match(d.reason, /a\.origin\.ts/);
    assert.match(d.reason, /x\.seed\.ts/);
  });

  it('calla cuando no hay nada que revisar', () => {
    const d = computeDecision({ bulkAccept: false, duplicates: [], pendingOrigins: [], changedBcScopeFiles: [] });
    assert.equal(d.verdict, 'none');
  });
});
