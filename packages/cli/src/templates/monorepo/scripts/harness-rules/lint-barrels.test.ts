/**
 * Suite TDD para `lint-barrels.ts` — los casos de la matriz de HR-BARRELS-001 y HR-BARRELS-002
 * son el contrato; cada test lleva el número de caso explícito.
 *
 * Runner: `node --import tsx --test scripts/harness-rules/lint-barrels.test.ts`
 * (ejecutado desde la raíz del repo; tsx es devDependency raíz).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  unitOf,
  resolveSpecifier,
  extractSpecifiers,
  classifyImport,
  checkBarrels002,
  lintFile,
  isGeneratedFile,
  computeExitCode,
  suggestBarrel,
} from './lint-barrels.js';

// ---------------------------------------------------------------------------
// Utilidades de test
// ---------------------------------------------------------------------------

/** Predicado `exists` inyectable que responde "sí existe" para los paths dados. */
function existsIn(...paths: string[]): (p: string) => boolean {
  const set = new Set(paths);
  return (p: string) => set.has(p);
}

/** Root absoluta del repo para construir paths de test reproducibles. */
const REPO = '/repo';
const BACKEND = `${REPO}/backend/src`;
const FRONTEND = `${REPO}/frontend/src/app/domains/admin/apps`;

// ---------------------------------------------------------------------------
// 1.1 — unitOf()
// ---------------------------------------------------------------------------

describe('unitOf()', () => {
  // Backend @api, @app, @bridges: "<alias>/<bc>/<module>"
  it('backend @app/<bc>/<module>/** → "<alias>/<bc>/<module>"', () => {
    const file = `${BACKEND}/@app/o-auth/flows/application/create-token.handler.ts`;
    assert.equal(unitOf(file, REPO), '@app/o-auth/flows');
  });

  it('backend @api/<bc>/<module>/** → "<alias>/<bc>/<module>"', () => {
    const file = `${BACKEND}/@api/o-auth/o-auth.module.ts`;
    // @api/<bc>/<module> — "o-auth" es el bc, "o-auth.module.ts" no es un módulo extra
    // pero en realidad @api/<bc>/ sólo tiene un nivel: @api/<bc>/<module>
    // El fichero o-auth.module.ts está directamente en @api/o-auth/ → sin unidad (raíz de BC)
    assert.equal(unitOf(file, REPO), undefined);
  });

  it('backend @api/<bc>/<module>/file.ts → "<alias>/<bc>/<module>"', () => {
    const file = `${BACKEND}/@api/iam/permission/permission.resolver.ts`;
    assert.equal(unitOf(file, REPO), '@api/iam/permission');
  });

  it('backend @bridges/<bc>/<module>/** → "<alias>/<bc>/<module>"', () => {
    const file = `${BACKEND}/@bridges/iam/permission/adapters/permission.adapter.ts`;
    assert.equal(unitOf(file, REPO), '@bridges/iam/permission');
  });

  it('backend @aurora/modules/<module>/** → "@aurora/modules/<module>"', () => {
    const file = `${BACKEND}/@aurora/modules/authentication/domain/ports/authentication.port.ts`;
    assert.equal(unitOf(file, REPO), '@aurora/modules/authentication');
  });

  it('backend @aurora/modules/<module>/index.ts → "@aurora/modules/<module>"', () => {
    const file = `${BACKEND}/@aurora/modules/authentication/index.ts`;
    assert.equal(unitOf(file, REPO), '@aurora/modules/authentication');
  });

  it('backend @aurora fuera de modules/* → undefined (sin unidad)', () => {
    const file = `${BACKEND}/@aurora/decorators/auth.decorator.ts`;
    assert.equal(unitOf(file, REPO), undefined);
  });

  it('frontend apps/<bc>/<module>/** → "<bc>/<module>"', () => {
    const file = `${FRONTEND}/o-auth/client/ui/client-list.component.ts`;
    assert.equal(unitOf(file, REPO), 'o-auth/client');
  });

  it('frontend apps/<bc>/<module>/index.ts → "<bc>/<module>"', () => {
    const file = `${FRONTEND}/iam/permission/index.ts`;
    assert.equal(unitOf(file, REPO), 'iam/permission');
  });

  it('frontend apps/<bc>/index.ts (raíz BC) → undefined (sin unidad)', () => {
    const file = `${FRONTEND}/iam/index.ts`;
    assert.equal(unitOf(file, REPO), undefined);
  });

  // Caso 7: ficheros sueltos de primer nivel de @aurora backend → sin unidad
  it('backend @aurora/shared.module → undefined (primer nivel sin barrel)', () => {
    const file = `${BACKEND}/@aurora/shared.module.ts`;
    assert.equal(unitOf(file, REPO), undefined);
  });

  it('backend @config/** → undefined (fuera de alcance)', () => {
    const file = `${BACKEND}/@config/mailer/mailer.module.ts`;
    assert.equal(unitOf(file, REPO), undefined);
  });

  // HR-BARRELS-004 (task 5.5): cada superficie declarada del @aurora frontend
  // (grupo o módulo, tabla D1 de reduce-frontend-eager-payload) cuenta como unidad gobernada.
  it('frontend @aurora/components/** (superficie de grupo) → "@aurora/components"', () => {
    const file = `${REPO}/frontend/src/@aurora/components/data-table/cells/boolean-cell.component.ts`;
    assert.equal(unitOf(file, REPO), '@aurora/components');
  });

  it('frontend @aurora/modules/health/** (superficie de módulo) → "@aurora/modules/health"', () => {
    const file = `${REPO}/frontend/src/@aurora/modules/health/health.service.ts`;
    assert.equal(unitOf(file, REPO), '@aurora/modules/health');
  });

  it('frontend @aurora/index.ts (barrel raíz) → undefined (no es una superficie declarada)', () => {
    const file = `${REPO}/frontend/src/@aurora/index.ts`;
    assert.equal(unitOf(file, REPO), undefined);
  });

  it('frontend @aurora/services/** (superficie NO declarada en la tabla D1) → undefined', () => {
    const file = `${REPO}/frontend/src/@aurora/services/bootstrap-gate.ts`;
    assert.equal(unitOf(file, REPO), undefined);
  });
});

// ---------------------------------------------------------------------------
// 1.1b — suggestBarrel()
// ---------------------------------------------------------------------------

describe('suggestBarrel()', () => {
  // Comportamiento existente (backend y frontend BC) — NO debe cambiar tras la extensión 5.8.
  it('backend @app/<bc>/<module>/** → "@app/<bc>/<module>"', () => {
    const file = `${BACKEND}/@app/o-auth/flows/application/create-token.handler.ts`;
    assert.equal(suggestBarrel(file, REPO), '@app/o-auth/flows');
  });

  it('backend @aurora/modules/<module>/** → "@aurora/modules/<module>"', () => {
    const file = `${BACKEND}/@aurora/modules/authentication/domain/ports/authentication.port.ts`;
    assert.equal(suggestBarrel(file, REPO), '@aurora/modules/authentication');
  });

  it('frontend apps/<bc>/<module>/** → "<bc>/<module>"', () => {
    const file = `${FRONTEND}/o-auth/client/ui/client-list.component.ts`;
    assert.equal(suggestBarrel(file, REPO), 'o-auth/client');
  });

  // HR-BARRELS-004 (task 5.8): frontend @aurora surfaces must suggest their declared alias too,
  // mirroring unitOf() (task 5.5) so the message names the barrel a developer should import from.
  it('frontend @aurora/components/** (superficie de grupo) → "@aurora/components"', () => {
    const file = `${REPO}/frontend/src/@aurora/components/data-table/cells/boolean-cell.component.ts`;
    assert.equal(suggestBarrel(file, REPO), '@aurora/components');
  });

  it('frontend @aurora/modules/health/** (superficie de módulo) → "@aurora/modules/health"', () => {
    const file = `${REPO}/frontend/src/@aurora/modules/health/health.service.ts`;
    assert.equal(suggestBarrel(file, REPO), '@aurora/modules/health');
  });

  it('frontend @aurora/services/** (superficie NO declarada en la tabla D1) → undefined (fail-open)', () => {
    const file = `${REPO}/frontend/src/@aurora/services/bootstrap-gate.ts`;
    assert.equal(suggestBarrel(file, REPO), undefined);
  });
});

// ---------------------------------------------------------------------------
// 1.1 — resolveSpecifier()
// ---------------------------------------------------------------------------

describe('resolveSpecifier()', () => {
  // Alias backend
  const backendPaths: Record<string, string[]> = {
    '@api/*': [`${BACKEND}/@api/*`],
    '@app/*': [`${BACKEND}/@app/*`],
    '@aurora/*': [`${BACKEND}/@aurora/*`],
    '@bridges/*': [`${BACKEND}/@bridges/*`],
    '@config/*': [`${BACKEND}/@config/*`],
  };

  it('resuelve alias @app/* a ruta absoluta', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const resolved = resolveSpecifier('@app/o-auth/access-token/index', importer, backendPaths, existsIn(
      `${BACKEND}/@app/o-auth/access-token/index.ts`,
    ));
    assert.equal(resolved, `${BACKEND}/@app/o-auth/access-token/index.ts`);
  });

  it('resuelve alias @app/* sin extensión (busca .ts)', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const resolved = resolveSpecifier(
      '@app/o-auth/access-token',
      importer,
      backendPaths,
      existsIn(`${BACKEND}/@app/o-auth/access-token/index.ts`),
    );
    // El specifier "@app/o-auth/access-token" puede resolverse como directorio con index.ts
    assert.equal(resolved, `${BACKEND}/@app/o-auth/access-token/index.ts`);
  });

  it('resuelve relativo desde fichero importador', () => {
    const importer = `${FRONTEND}/o-auth/client/ui/client-list.component.ts`;
    const resolved = resolveSpecifier(
      '../../application/data-access/application.list-config',
      importer,
      {},
      existsIn(`${FRONTEND}/o-auth/application/data-access/application.list-config.ts`),
    );
    assert.equal(resolved, `${FRONTEND}/o-auth/application/data-access/application.list-config.ts`);
  });

  it('retorna undefined si el fichero no existe en disco', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const resolved = resolveSpecifier('@app/o-auth/nonexistent', importer, backendPaths, () => false);
    assert.equal(resolved, undefined);
  });

  it('resuelve especificador @aurora/* a ruta absoluta', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/get-jwks.handler.ts`;
    const resolved = resolveSpecifier(
      '@aurora/modules/authentication/domain/ports',
      importer,
      backendPaths,
      existsIn(`${BACKEND}/@aurora/modules/authentication/domain/ports/index.ts`),
    );
    assert.equal(resolved, `${BACKEND}/@aurora/modules/authentication/domain/ports/index.ts`);
  });

  // GROUP 10 (10.1/10.2) — explicit ESM specifiers must resolve like their extensionless form.
  it('resuelve un specifier de FICHERO explícito (.js) a su .ts', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const resolved = resolveSpecifier(
      '@app/o-auth/access-token/application/create/o-auth-create-access-token.service.js',
      importer,
      backendPaths,
      existsIn(
        `${BACKEND}/@app/o-auth/access-token/application/create/o-auth-create-access-token.service.ts`,
      ),
    );
    assert.equal(
      resolved,
      `${BACKEND}/@app/o-auth/access-token/application/create/o-auth-create-access-token.service.ts`,
    );
  });

  it('resuelve un specifier de BARREL explícito (/index.js) a su index.ts', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const resolved = resolveSpecifier(
      '@app/iam/tag/index.js',
      importer,
      backendPaths,
      existsIn(`${BACKEND}/@app/iam/tag/index.ts`),
    );
    assert.equal(resolved, `${BACKEND}/@app/iam/tag/index.ts`);
  });

  it('resuelve un specifier relativo explícito (.js) a su .ts', () => {
    const importer = `${FRONTEND}/o-auth/client/ui/client-list.component.ts`;
    const resolved = resolveSpecifier(
      '../../application/data-access/application.list-config.js',
      importer,
      {},
      existsIn(`${FRONTEND}/o-auth/application/data-access/application.list-config.ts`),
    );
    assert.equal(resolved, `${FRONTEND}/o-auth/application/data-access/application.list-config.ts`);
  });

  it('un specifier explícito (.js) que no existe en disco sigue sin resolver (fail-open intacto)', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const resolved = resolveSpecifier(
      '@app/o-auth/nonexistent.js',
      importer,
      backendPaths,
      () => false,
    );
    assert.equal(resolved, undefined);
  });
});

// ---------------------------------------------------------------------------
// 5.5 — resolveSpecifier() con alias EXACTOS del frontend @aurora (D1, sin '/*')
// ---------------------------------------------------------------------------

describe('resolveSpecifier() — alias exacto frontend @aurora (HR-BARRELS-004)', () => {
  // frontend/tsconfig.json declara estos alias como entradas EXACTAS (sin comodín '/*'),
  // a diferencia de los alias de backend: "@aurora/components": ["./src/@aurora/components/index.ts"].
  const frontendAuroraPaths: Record<string, string[]> = {
    '@aurora': [`${REPO}/frontend/src/@aurora/index.ts`],
    '@aurora/components': [`${REPO}/frontend/src/@aurora/components/index.ts`],
  };

  it('resuelve alias exacto @aurora/components (sin comodín) a su index.ts', () => {
    const importer = `${FRONTEND}/iam/widgets/iam.widgets.ts`;
    const resolved = resolveSpecifier(
      '@aurora/components',
      importer,
      frontendAuroraPaths,
      existsIn(`${REPO}/frontend/src/@aurora/components/index.ts`),
    );
    assert.equal(resolved, `${REPO}/frontend/src/@aurora/components/index.ts`);
  });

  it('resuelve alias exacto @aurora (barrel raíz) a su index.ts', () => {
    const importer = `${FRONTEND}/iam/widgets/iam.widgets.ts`;
    const resolved = resolveSpecifier(
      '@aurora',
      importer,
      frontendAuroraPaths,
      existsIn(`${REPO}/frontend/src/@aurora/index.ts`),
    );
    assert.equal(resolved, `${REPO}/frontend/src/@aurora/index.ts`);
  });

  it('alias exacto que no existe en disco → undefined', () => {
    const importer = `${FRONTEND}/iam/widgets/iam.widgets.ts`;
    const resolved = resolveSpecifier('@aurora/components', importer, frontendAuroraPaths, () => false);
    assert.equal(resolved, undefined);
  });
});

// ---------------------------------------------------------------------------
// 1.3 — extractSpecifiers()
// ---------------------------------------------------------------------------

describe('extractSpecifiers()', () => {
  it('extrae import estático con from', () => {
    const source = `import { Foo } from '@app/o-auth/shared';\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 1);
    assert.equal(results[0].specifier, '@app/o-auth/shared');
    assert.equal(results[0].line, 1);
  });

  it('extrae export ... from (re-export)', () => {
    const source = `export { Bar } from '@bridges/iam/permission';\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 1);
    assert.equal(results[0].specifier, '@bridges/iam/permission');
    assert.equal(results[0].line, 1);
  });

  it('extrae export * from (re-export wildcard)', () => {
    const source = `export * from './adapters';\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 1);
    assert.equal(results[0].specifier, './adapters');
    assert.equal(results[0].line, 1);
  });

  it('extrae import() dinámico con literal', () => {
    const source = `const m = import('@app/o-auth/shared');\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 1);
    assert.equal(results[0].specifier, '@app/o-auth/shared');
    assert.equal(results[0].line, 1);
  });

  it('extrae jest.mock() con literal', () => {
    const source = `jest.mock('@app/o-auth/flows/application/session/o-auth-hub-session.service');\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 1);
    assert.equal(results[0].specifier, '@app/o-auth/flows/application/session/o-auth-hub-session.service');
    assert.equal(results[0].line, 1);
  });

  // GROUP 10 (10.5) — vi.mock() must be extracted identically to jest.mock().
  it('extrae vi.mock() con literal', () => {
    const source = `vi.mock('@app/o-auth/flows/application/session/o-auth-hub-session.service.js');\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 1);
    assert.equal(
      results[0].specifier,
      '@app/o-auth/flows/application/session/o-auth-hub-session.service.js',
    );
    assert.equal(results[0].line, 1);
    assert.equal(results[0].kind, 'static');
  });

  it('extrae vi.mock() de un barrel de módulo', () => {
    const source = `vi.mock('@app/hub/app/domain/index.js', () => ({ HubAppFieldSchema: [] }));\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 1);
    assert.equal(results[0].specifier, '@app/hub/app/domain/index.js');
  });

  it('ignora import() dinámico con variable (no literal)', () => {
    const source = `const m = import(somePath);\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 0);
  });

  it('reporta número de línea correcto en import multilínea', () => {
    const source = `// comentario\nimport {\n  Foo,\n  Bar,\n} from '@app/o-auth/shared';\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 1);
    assert.equal(results[0].specifier, '@app/o-auth/shared');
    // El "from" está en línea 5
    assert.equal(results[0].line, 5);
  });

  it('extrae múltiples specifiers del mismo fichero', () => {
    const source = [
      `import { A } from '@app/iam/user';`,
      `import { B } from '@bridges/iam/permission';`,
      `jest.mock('@app/iam/user/application/create.service');`,
    ].join('\n');
    const results = extractSpecifiers(source);
    assert.equal(results.length, 3);
  });

  it('extrae import type', () => {
    const source = `import type { Foo } from '@app/o-auth/shared';\n`;
    const results = extractSpecifiers(source);
    assert.equal(results.length, 1);
    assert.equal(results[0].specifier, '@app/o-auth/shared');
  });

  // T-45: cada specifier lleva su 'kind' de origen — es lo que permite a classifyImport()
  // eximir el import() dinámico sin tocar el resto del pipeline (extractSpecifiers no toca disco).
  it('etiqueta un import ... from estático con kind "static"', () => {
    const source = `import { Foo } from '@app/o-auth/shared';\n`;
    const results = extractSpecifiers(source);
    assert.equal(results[0].kind, 'static');
  });

  it('etiqueta un export ... from estático con kind "static"', () => {
    const source = `export { Bar } from '@bridges/iam/permission';\n`;
    const results = extractSpecifiers(source);
    assert.equal(results[0].kind, 'static');
  });

  it('etiqueta un jest.mock() con kind "static"', () => {
    const source = `jest.mock('@app/iam/user/application/create.service');\n`;
    const results = extractSpecifiers(source);
    assert.equal(results[0].kind, 'static');
  });

  it('etiqueta un import() dinámico con kind "dynamic"', () => {
    const source = `const m = import('./queue/features/queue-list.component');\n`;
    const results = extractSpecifiers(source);
    assert.equal(results[0].kind, 'dynamic');
  });
});

// ---------------------------------------------------------------------------
// 1.5 — classifyImport() — HR-BARRELS-001 casos 1–9
// ---------------------------------------------------------------------------

describe('classifyImport() — HR-BARRELS-001', () => {
  const backendPaths: Record<string, string[]> = {
    '@api/*': [`${BACKEND}/@api/*`],
    '@app/*': [`${BACKEND}/@app/*`],
    '@aurora/*': [`${BACKEND}/@aurora/*`],
    '@bridges/*': [`${BACKEND}/@bridges/*`],
    '@config/*': [`${BACKEND}/@config/*`],
  };

  // Caso 1: importar de otro módulo por su barrel → OK
  it('caso 1: importar del barrel de módulo → OK', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create-user.handler.ts`;
    const result = classifyImport(
      importer,
      '@app/o-auth/shared',
      backendPaths,
      existsIn(`${BACKEND}/@app/o-auth/shared/index.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  // Caso 2: importar de un sub-barrel público (carpeta con index.ts) → OK
  it('caso 2: importar de sub-barrel público (carpeta con index.ts) → OK', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/get-jwks.handler.ts`;
    const result = classifyImport(
      importer,
      '@aurora/modules/authentication/domain/ports',
      backendPaths,
      existsIn(`${BACKEND}/@aurora/modules/authentication/domain/ports/index.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  // Caso 3: deep-path a fichero de implementación cross-unit → VIOLACIÓN 001
  it('caso 3: deep-path a fichero de implementación cross-unit → violation', () => {
    // BC distinto: el deep-path intra-BC está exento (HR-BARRELS-005, T-235).
    const importer = `${BACKEND}/@app/iam/user/application/create.handler.ts`;
    const result = classifyImport(
      importer,
      '@app/o-auth/access-token/application/create/o-auth-create-access-token.service',
      backendPaths,
      existsIn(
        `${BACKEND}/@app/o-auth/access-token/application/create/o-auth-create-access-token.service.ts`,
      ),
      REPO,
    );
    assert.equal(result, 'violation');
  });

  // Caso 4: el activo no está expuesto por ningún barrel — el barrel existe
  // pero no expone el símbolo. El guard ve si el target es un fichero de implementación.
  // Aquí el specifier apunta directo al fichero → violation (misma que caso 3)
  it('caso 4: activo no expuesto; specifier al fichero interno → violation', () => {
    const importer = `${BACKEND}/@config/mailer/mailer-transport.module.ts`;
    const result = classifyImport(
      importer,
      '@aurora/modules/mailer/infrastructure/smtp/mailer-smtp-transport.service',
      backendPaths,
      existsIn(
        `${BACKEND}/@aurora/modules/mailer/infrastructure/smtp/mailer-smtp-transport.service.ts`,
      ),
      REPO,
    );
    assert.equal(result, 'violation');
  });

  // Caso 6: imports relativos DENTRO del mismo módulo → OK
  it('caso 6: import relativo interno al mismo módulo → OK', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const result = classifyImport(
      importer,
      './create-token.service',
      backendPaths,
      existsIn(`${BACKEND}/@app/o-auth/flows/application/create-token.service.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  // Caso 6 variante: relativo que vuelve al mismo módulo por ruta enrevesada → OK
  it('caso 6 variante: relativo que vuelve al mismo módulo → OK', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const result = classifyImport(
      importer,
      '../domain/token.entity',
      backendPaths,
      existsIn(`${BACKEND}/@app/o-auth/flows/domain/token.entity.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  // Caso 7: fichero suelto de primer nivel de @aurora → OK (sin unidad → target sin unidad)
  it('caso 7: import de fichero suelto primer nivel @aurora → OK', () => {
    const importer = `${BACKEND}/@app/iam/user/user.module.ts`;
    const result = classifyImport(
      importer,
      '@aurora/shared.module',
      backendPaths,
      existsIn(`${BACKEND}/@aurora/shared.module.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  // Caso 8 frontend: deep-path relativo a otro módulo BC → VIOLACIÓN 001
  it('caso 8: frontend deep-path relativo cross-módulo → violation', () => {
    const importer = `${FRONTEND}/o-auth/client/ui/client-list.component.ts`;
    const result = classifyImport(
      importer,
      '../../application/data-access/application.list-config',
      {},
      existsIn(`${FRONTEND}/o-auth/application/data-access/application.list-config.ts`),
      REPO,
    );
    assert.equal(result, 'violation');
  });

  // Caso 9 frontend: import de '@aurora' (barrel único) → OK
  it('caso 9: frontend import @aurora barrel único → OK', () => {
    const importer = `${FRONTEND}/iam/permission/ui/permission-list.component.ts`;
    // @aurora en frontend no sigue el patrón @alias/* → el target no tiene unidad → OK
    const result = classifyImport(
      importer,
      '@aurora',
      {},
      existsIn('/repo/frontend/src/@aurora/index.ts'),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  // Target sin unidad: @api/graphql → OK (no está en ninguna unidad gobernada)
  it('target sin unidad (@api/graphql) → OK', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create-user.handler.ts`;
    const result = classifyImport(
      importer,
      '@api/graphql',
      backendPaths,
      // @api/graphql → resuelve a un .ts pero no está en ninguna unidad (nivel 1 de @api)
      existsIn(`${BACKEND}/@api/graphql.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  // Target sin unidad: @api/<bc>/<module>.module.ts (nivel 2, es el módulo raíz del BC)
  it('target sin unidad (@api/iam/iam.module) → OK', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create-user.handler.ts`;
    const result = classifyImport(
      importer,
      '@api/iam/iam.module',
      backendPaths,
      existsIn(`${BACKEND}/@api/iam/iam.module.ts`),
      REPO,
    );
    // @api/iam/iam.module.ts → unitOf → undefined (sólo 2 segmentos: iam/iam.module)
    assert.equal(result, 'ok');
  });

  // jest.mock deep-path → violation (caso del spec)
  it('jest.mock deep-path cross-unit → violation', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/session/session.spec.ts`;
    const result = classifyImport(
      importer,
      '@app/o-auth/flows/application/session/o-auth-hub-session.service',
      backendPaths,
      existsIn(
        `${BACKEND}/@app/o-auth/flows/application/session/o-auth-hub-session.service.ts`,
      ),
      REPO,
    );
    // Mismo módulo (o-auth/flows) → OK
    assert.equal(result, 'ok');
  });

  it('jest.mock deep-path a otro módulo → violation', () => {
    const importer = `${BACKEND}/@app/iam/user/application/session/session.spec.ts`;
    const result = classifyImport(
      importer,
      '@app/o-auth/access-token/application/create/o-auth-create-access-token.service',
      backendPaths,
      existsIn(
        `${BACKEND}/@app/o-auth/access-token/application/create/o-auth-create-access-token.service.ts`,
      ),
      REPO,
    );
    assert.equal(result, 'violation');
  });
});

// ---------------------------------------------------------------------------
// GROUP 10 (10.1) — classifyImport() gives the explicit ESM form the SAME verdict
// as its extensionless form (barrels-lint-guard spec.md scenarios).
// ---------------------------------------------------------------------------

describe('classifyImport() — explicit ESM specifiers (GROUP 10)', () => {
  const backendPaths: Record<string, string[]> = {
    '@api/*': [`${BACKEND}/@api/*`],
    '@app/*': [`${BACKEND}/@app/*`],
    '@aurora/*': [`${BACKEND}/@aurora/*`],
    '@bridges/*': [`${BACKEND}/@bridges/*`],
    '@config/*': [`${BACKEND}/@config/*`],
  };

  it('cross-unit deep-path escrito con .js explícito → violation (HR-BARRELS-005)', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create.handler.ts`;
    const result = classifyImport(
      importer,
      '@app/o-auth/access-token/application/create/o-auth-create-access-token.service.js',
      backendPaths,
      existsIn(
        `${BACKEND}/@app/o-auth/access-token/application/create/o-auth-create-access-token.service.ts`,
      ),
      REPO,
    );
    assert.equal(result, 'violation');
  });

  it('barrel de módulo escrito como /index.js → OK', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const result = classifyImport(
      importer,
      '@app/iam/tag/index.js',
      backendPaths,
      existsIn(`${BACKEND}/@app/iam/tag/index.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  it('sub-barrel escrito como /index.js → OK', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/get-jwks.handler.ts`;
    const result = classifyImport(
      importer,
      '@aurora/modules/authentication/domain/ports/index.js',
      backendPaths,
      existsIn(`${BACKEND}/@aurora/modules/authentication/domain/ports/index.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  it('relativo cross-unit escrito con .js explícito → violation', () => {
    const importer = `${FRONTEND}/o-auth/client/ui/client-list.component.ts`;
    const result = classifyImport(
      importer,
      '../../application/data-access/application.list-config.js',
      {},
      existsIn(`${FRONTEND}/o-auth/application/data-access/application.list-config.ts`),
      REPO,
    );
    assert.equal(result, 'violation');
  });
});

// ---------------------------------------------------------------------------
// 5.5 — classifyImport() — HR-BARRELS-004 (frontend @aurora sub-barrel aliases)
// ---------------------------------------------------------------------------

describe('classifyImport() — HR-BARRELS-004 (frontend @aurora)', () => {
  // frontend/tsconfig.json declara estos alias como entradas EXACTAS (D1 del design de
  // reduce-frontend-eager-payload), nunca un comodín '@aurora/*'.
  const frontendAuroraPaths: Record<string, string[]> = {
    '@aurora': [`${REPO}/frontend/src/@aurora/index.ts`],
    '@aurora/components': [`${REPO}/frontend/src/@aurora/components/index.ts`],
    '@aurora/modules/health': [`${REPO}/frontend/src/@aurora/modules/health/index.ts`],
  };

  // Caso rojo (task 5.5): la tabla de alias no puede impedir que un specifier RELATIVO
  // escape a un fichero de implementación del @aurora frontend — el linter debe seguir
  // cazándolo, ahora atribuido a HR-BARRELS-004 en vez de a la derogada HR-BARRELS-001.
  it('relativo que escapa a un fichero de implementación de @aurora → violation', () => {
    const importer = `${FRONTEND}/iam/widgets/iam.widgets.ts`;
    const result = classifyImport(
      importer,
      '../../../../../../@aurora/components/data-table/cells/boolean-cell.component',
      {},
      existsIn(
        `${REPO}/frontend/src/@aurora/components/data-table/cells/boolean-cell.component.ts`,
      ),
      REPO,
    );
    assert.equal(result, 'violation');
  });

  it('@aurora (barrel raíz, alias exacto) → OK', () => {
    const importer = `${FRONTEND}/iam/widgets/iam.widgets.ts`;
    const result = classifyImport(
      importer,
      '@aurora',
      frontendAuroraPaths,
      existsIn(`${REPO}/frontend/src/@aurora/index.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  it('@aurora/components (superficie de grupo declarada) → OK', () => {
    const importer = `${FRONTEND}/iam/widgets/iam.widgets.ts`;
    const result = classifyImport(
      importer,
      '@aurora/components',
      frontendAuroraPaths,
      existsIn(`${REPO}/frontend/src/@aurora/components/index.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  it('@aurora/modules/health (superficie de módulo declarada) → OK', () => {
    const importer = `${FRONTEND}/iam/widgets/iam.widgets.ts`;
    const result = classifyImport(
      importer,
      '@aurora/modules/health',
      frontendAuroraPaths,
      existsIn(`${REPO}/frontend/src/@aurora/modules/health/index.ts`),
      REPO,
    );
    assert.equal(result, 'ok');
  });
});

// ---------------------------------------------------------------------------
// T-45 — classifyImport() — exención de FORMA para import() dinámico (HR-BARRELS-004)
// ---------------------------------------------------------------------------

describe('classifyImport() — exención de import() dinámico (HR-BARRELS-004, T-45)', () => {
  // Mismo shape que el caso real medido en queue-manager.routes.ts: el fichero de rutas vive
  // en la raíz del BC (sin unidad propia) y su loadComponent apunta a un fichero de
  // implementación de otro módulo — sin la exención, esto es 'violation' (caso 3 de la matriz).
  const importer = `${FRONTEND}/queue-manager/queue-manager.routes.ts`;
  const deepPathSpecifier = './queue/features/queue-list.component';
  const existsDeepFile = existsIn(`${FRONTEND}/queue-manager/queue/features/queue-list.component.ts`);

  it('deep-path dinámico sin exención (isDynamicImport omitido) → violation', () => {
    const result = classifyImport(importer, deepPathSpecifier, {}, existsDeepFile, REPO);
    assert.equal(result, 'violation');
  });

  it('el MISMO deep-path, marcado isDynamicImport=true → ok (chunk boundary deliberado)', () => {
    const result = classifyImport(importer, deepPathSpecifier, {}, existsDeepFile, REPO, true);
    assert.equal(result, 'ok');
  });
});

// ---------------------------------------------------------------------------
// T-235 — classifyImport() — exención intra-BC de @app (HR-BARRELS-005)
// ---------------------------------------------------------------------------

describe('classifyImport() — exención intra-BC de @app (HR-BARRELS-005, T-235)', () => {
  const backendPaths: Record<string, string[]> = {
    '@api/*': [`${BACKEND}/@api/*`],
    '@app/*': [`${BACKEND}/@app/*`],
    '@bridges/*': [`${BACKEND}/@bridges/*`],
  };
  const targetFile = `${BACKEND}/@app/iam/role/application/create/iam-create-role.service.ts`;
  const exists = existsIn(targetFile);
  const aliasSpecifier = '@app/iam/role/application/create/iam-create-role.service.js';

  it('@app/<bc>/modA → @app/<bc>/modB deep-path por alias → ok', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create/iam-create-user.handler.ts`;
    assert.equal(classifyImport(importer, aliasSpecifier, backendPaths, exists, REPO), 'ok');
  });

  it('@app/<bc>/modA → @app/<bc>/modB deep-path por specifier relativo → ok', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create/iam-create-user.handler.ts`;
    const relative = '../../../role/application/create/iam-create-role.service.js';
    assert.equal(classifyImport(importer, relative, backendPaths, exists, REPO), 'ok');
  });

  it('fichero spec del mismo BC → ok', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create/iam-create-user.handler.spec.ts`;
    assert.equal(classifyImport(importer, aliasSpecifier, backendPaths, exists, REPO), 'ok');
  });

  it('fichero de la raíz del BC (sin unidad) → deep-path de un módulo del mismo BC → ok', () => {
    const importer = `${BACKEND}/@app/iam/iam.module.ts`;
    assert.equal(classifyImport(importer, aliasSpecifier, backendPaths, exists, REPO), 'ok');
  });

  it('@app/bcA → @app/bcB deep-path (otro BC) → violation', () => {
    const importer = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    assert.equal(classifyImport(importer, aliasSpecifier, backendPaths, exists, REPO), 'violation');
  });

  it('@api/<bc> → @app/<bc> deep-path (mismo nombre de BC, otra capa) → violation', () => {
    const importer = `${BACKEND}/@api/iam/user/user.resolver.ts`;
    assert.equal(classifyImport(importer, aliasSpecifier, backendPaths, exists, REPO), 'violation');
  });

  it('@bridges/<bc> → @app/<bc> deep-path (mismo nombre de BC, otra capa) → violation', () => {
    const importer = `${BACKEND}/@bridges/iam/permission/adapters/iam-permission.adapter.ts`;
    assert.equal(classifyImport(importer, aliasSpecifier, backendPaths, exists, REPO), 'violation');
  });

  it('@app/<bc> → @bridges/<bc> deep-path (target fuera de @app) → violation', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create/iam-create-user.handler.ts`;
    const bridgeFile = `${BACKEND}/@bridges/iam/permission/adapters/iam-permission.adapter.ts`;
    assert.equal(
      classifyImport(
        importer,
        '@bridges/iam/permission/adapters/iam-permission.adapter.js',
        backendPaths,
        existsIn(bridgeFile),
        REPO,
      ),
      'violation',
    );
  });

  it('lintFile: deep-path intra-BC no genera finding; cross-BC en el mismo fichero sí', () => {
    const file = `${BACKEND}/@app/iam/user/application/create/iam-create-user.handler.ts`;
    const otherBcFile = `${BACKEND}/@app/o-auth/shared/services/token.service.ts`;
    const content = [
      `import { A } from '${aliasSpecifier}';`,
      `import { B } from '@app/o-auth/shared/services/token.service.js';`,
    ].join('\n');
    const findings = lintFile(file, content, backendPaths, REPO, existsIn(targetFile, otherBcFile));
    assert.equal(findings.length, 1);
    assert.equal((findings[0] as { specifier: string }).specifier, '@app/o-auth/shared/services/token.service.js');
  });
});

// ---------------------------------------------------------------------------
// 1.5 — checkBarrels002() — HR-BARRELS-002 chequeos estructurales
// ---------------------------------------------------------------------------

describe('checkBarrels002()', () => {
  // Chequeo 002-A: barrel de módulo @bridges que re-exporta adapters → violation
  it('002-A: index.ts de @bridges con "export * from ./adapters" → violation', () => {
    const barrelPath = `${BACKEND}/@bridges/iam/permission/index.ts`;
    const content = `export * from './ports';\nexport * from './adapters';\n`;
    const violations = checkBarrels002.checkAdapterLeakInBarrel(barrelPath, content, REPO);
    assert.equal(violations.length, 1);
    assert.ok(violations[0].specifier.includes('./adapters'));
  });

  it('002-A: index.ts de @bridges que re-exporta *.adapter → violation', () => {
    const barrelPath = `${BACKEND}/@bridges/o-auth/application/index.ts`;
    const content = `export * from './ports';\nexport { OAuthApplicationAdapter } from './adapters/o-auth-application.adapter';\n`;
    const violations = checkBarrels002.checkAdapterLeakInBarrel(barrelPath, content, REPO);
    assert.equal(violations.length, 1);
  });

  it('002-A: index.ts de @bridges limpio → sin violation', () => {
    const barrelPath = `${BACKEND}/@bridges/iam/permission/index.ts`;
    const content = `export * from './ports';\n`;
    const violations = checkBarrels002.checkAdapterLeakInBarrel(barrelPath, content, REPO);
    assert.equal(violations.length, 0);
  });

  it('002-A: fichero fuera de @bridges → sin chequeo', () => {
    const barrelPath = `${BACKEND}/@app/iam/user/index.ts`;
    const content = `export * from './adapters';\n`;
    const violations = checkBarrels002.checkAdapterLeakInBarrel(barrelPath, content, REPO);
    assert.equal(violations.length, 0);
  });

  // Chequeo 002-B: import de .../adapters fuera de composition roots → violation
  it('002-B: import de @bridges/<bc>/<module>/adapters desde handler → violation', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create-user.handler.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission/adapters',
      REPO,
    );
    assert.equal(violations.length, 1);
  });

  it('002-B: import de @bridges/.../adapters desde *.bridge.ts → OK', () => {
    const importer = `${BACKEND}/@bridges/providers/iam-permission-seeder.bridge.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission/adapters',
      REPO,
    );
    assert.equal(violations.length, 0);
  });

  it('002-B: import of @bridges/.../adapters from a providers *.bridge.spec.ts → OK', () => {
    const importer = `${BACKEND}/@bridges/providers/auditing-data-change-writer.bridge.spec.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/auditing/data-change/adapters/index.js',
      REPO,
    );
    assert.equal(violations.length, 0);
  });

  it('002-B: import of @bridges/.../adapters from a .spec.ts outside providers → violation', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create-user.handler.spec.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission/adapters',
      REPO,
    );
    assert.equal(violations.length, 1);
  });

  it('002-B: import de @bridges/.../adapters desde bridges.module.ts → OK', () => {
    const importer = `${BACKEND}/@bridges/bridges.module.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission/adapters',
      REPO,
    );
    assert.equal(violations.length, 0);
  });

  it('002-B: import de @bridges/.../adapters desde project.composition.ts → OK', () => {
    const importer = `${BACKEND}/project.composition.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission/adapters',
      REPO,
    );
    assert.equal(violations.length, 0);
  });

  it('002-B: import de @bridges/.../adapters desde @api/*.module.ts → OK', () => {
    const importer = `${BACKEND}/@api/iam/iam.module.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission/adapters',
      REPO,
    );
    assert.equal(violations.length, 0);
  });

  it('002-B: import de @bridges/.../adapters desde @api/**/*.module.ts → OK', () => {
    const importer = `${BACKEND}/@api/iam/sub/sub-iam.module.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission/adapters',
      REPO,
    );
    assert.equal(violations.length, 0);
  });

  it('002-B: import de @bridges/.../adapters desde @config/<bc>/<bc>.providers.ts → OK', () => {
    const importer = `${BACKEND}/@config/business-partner-portal/business-partner-portal.providers.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/business-partner-portal/country/adapters/index.js',
      REPO,
    );
    assert.equal(violations.length, 0);
  });

  it('002-B: import de @bridges/.../adapters desde otro fichero de @config → violation', () => {
    const importer = `${BACKEND}/@config/business-partner-portal/business-partner-portal.constants.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/business-partner-portal/country/adapters/index.js',
      REPO,
    );
    assert.equal(violations.length, 1);
  });

  it('002-B: import de @bridges/.../adapters desde un *.providers.ts anidado en @config → violation', () => {
    const importer = `${BACKEND}/@config/business-partner-portal/nested/nested.providers.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/business-partner-portal/country/adapters/index.js',
      REPO,
    );
    assert.equal(violations.length, 1);
  });

  it('002-B: specifier que no es .../adapters → sin chequeo', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create-user.handler.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission',
      REPO,
    );
    assert.equal(violations.length, 0);
  });

  // Chequeo 002-C: existencia de barrel de BC en @bridges → violation
  it('002-C: fichero @bridges/<bc>/index.ts con subdirectorios → violation', () => {
    const filePath = `${BACKEND}/@bridges/iam/index.ts`;
    // Inyectamos hasSubdir=true: el dir contiene subdirectorios (módulos reales)
    const violations = checkBarrels002.checkBcBarrelInBridges(filePath, REPO, () => true);
    assert.equal(violations.length, 1);
  });

  it('002-C: fichero @bridges/<bc>/index.ts sin subdirectorios → sin violation (p.ej. providers/)', () => {
    const filePath = `${BACKEND}/@bridges/providers/index.ts`;
    // providers/ contiene solo .bridge.ts (no subdirectorios) → no es un BC real
    const violations = checkBarrels002.checkBcBarrelInBridges(filePath, REPO, () => false);
    assert.equal(violations.length, 0);
  });

  it('002-C: fichero @bridges/<bc>/<module>/index.ts → sin violation (barrel de módulo OK)', () => {
    const filePath = `${BACKEND}/@bridges/iam/permission/index.ts`;
    const violations = checkBarrels002.checkBcBarrelInBridges(filePath, REPO, () => true);
    assert.equal(violations.length, 0);
  });

  it('002-C: fichero fuera de @bridges → sin violation', () => {
    const filePath = `${BACKEND}/@app/iam/index.ts`;
    const violations = checkBarrels002.checkBcBarrelInBridges(filePath, REPO, () => true);
    assert.equal(violations.length, 0);
  });

  // GROUP 10 (10.3) — the same 002-A/002-B anchors, written in explicit ESM form.
  it('002-A explícito: "export * from ./adapters/index.js" → violation', () => {
    const barrelPath = `${BACKEND}/@bridges/iam/permission/index.ts`;
    const content = `export * from './ports/index.js';\nexport * from './adapters/index.js';\n`;
    const violations = checkBarrels002.checkAdapterLeakInBarrel(barrelPath, content, REPO);
    assert.equal(violations.length, 1);
  });

  it('002-A explícito: re-export de un fichero *.adapter.js → violation', () => {
    const barrelPath = `${BACKEND}/@bridges/o-auth/application/index.ts`;
    const content = `export * from './ports/index.js';\nexport { OAuthApplicationAdapter } from './adapters/o-auth-application.adapter.js';\n`;
    const violations = checkBarrels002.checkAdapterLeakInBarrel(barrelPath, content, REPO);
    assert.equal(violations.length, 1);
  });

  it('002-A explícito: helper puro (sin sufijo .adapter) sigue exento en forma explícita', () => {
    const barrelPath = `${BACKEND}/@bridges/o-auth/application/index.ts`;
    const content = `export * from './adapters/validate-redirect-uri.js';\n`;
    const violations = checkBarrels002.checkAdapterLeakInBarrel(barrelPath, content, REPO);
    assert.equal(violations.length, 0);
  });

  it('002-B explícito: import de @bridges/<bc>/<module>/adapters/index.js desde handler → violation', () => {
    const importer = `${BACKEND}/@app/iam/user/application/create-user.handler.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission/adapters/index.js',
      REPO,
    );
    assert.equal(violations.length, 1);
  });

  it('002-B explícito: import de @bridges/.../adapters/index.js desde un composition root → OK', () => {
    const importer = `${BACKEND}/@bridges/bridges.module.ts`;
    const violations = checkBarrels002.checkAdaptersImportOutsideCompositionRoots(
      importer,
      '@bridges/iam/permission/adapters/index.js',
      REPO,
    );
    assert.equal(violations.length, 0);
  });
});

// ---------------------------------------------------------------------------
// 2.1 — Orquestador: lintFile, isGeneratedFile, computeExitCode
// ---------------------------------------------------------------------------

describe('lintFile()', () => {
  const backendPaths: Record<string, string[]> = {
    '@api/*': [`${BACKEND}/@api/*`],
    '@app/*': [`${BACKEND}/@app/*`],
    '@aurora/*': [`${BACKEND}/@aurora/*`],
    '@bridges/*': [`${BACKEND}/@bridges/*`],
    '@config/*': [`${BACKEND}/@config/*`],
  };

  it('fichero con deep-path cross-unit → finding 001', () => {
    const file = `${BACKEND}/@app/iam/user/application/create.handler.ts`;
    const content = `import { Svc } from '@app/o-auth/access-token/application/create/o-auth-create-access-token.service';\n`;
    const findings = lintFile(
      file,
      content,
      backendPaths,
      REPO,
      existsIn(`${BACKEND}/@app/o-auth/access-token/application/create/o-auth-create-access-token.service.ts`),
    );
    assert.equal(findings.length, 1);
    assert.equal(findings[0].kind, '001');
  });

  it('fichero con barrel válido → sin findings', () => {
    const file = `${BACKEND}/@app/o-auth/flows/application/create.handler.ts`;
    const content = `import { Svc } from '@app/o-auth/access-token';\n`;
    const findings = lintFile(
      file,
      content,
      backendPaths,
      REPO,
      existsIn(`${BACKEND}/@app/o-auth/access-token/index.ts`),
    );
    assert.equal(findings.length, 0);
  });

  it('barrel de @bridges con adapters → finding 002-A', () => {
    const file = `${BACKEND}/@bridges/iam/permission/index.ts`;
    const content = `export * from './ports';\nexport * from './adapters';\n`;
    const findings = lintFile(file, content, {}, REPO, () => false);
    const findings002a = findings.filter((f) => f.kind === '002');
    assert.ok(findings002a.length >= 1);
  });

  it('fichero @bridges/<bc>/index.ts → finding 002-C', () => {
    const file = `${BACKEND}/@bridges/iam/index.ts`;
    const content = `export * from './permission';\n`;
    // Inyectamos hasSubdir=true para simular un BC con módulos
    const findings = lintFile(file, content, {}, REPO, () => false, () => true);
    const findings002c = findings.filter((f) => f.kind === '002');
    assert.equal(findings002c.length, 1);
  });

  // T-45: mismo fichero que el caso real (queue-manager.routes.ts) con AMBAS formas de import
  // hacia sendos deep-paths cross-unit — el import() dinámico de la ruta lazy queda exento por
  // FORMA, el import ... from estático (p.ej. un resolver) sigue siendo deep-path prohibido.
  // Cubre las dos direcciones exigidas por el criterio de aceptación 1 en un único fichero.
  it('import() dinámico exento, import ... from estático en el MISMO fichero sigue violando', () => {
    const file = `${FRONTEND}/queue-manager/queue-manager.routes.ts`;
    const content = [
      `import { someResolver } from './queue/features/queue-list.resolver';`,
      `export const queueManagerRoutes = [`,
      `  { path: '', loadComponent: () => import('./queue/features/queue-list.component') },`,
      `];`,
    ].join('\n');
    const findings = lintFile(
      file,
      content,
      {},
      REPO,
      existsIn(
        `${FRONTEND}/queue-manager/queue/features/queue-list.resolver.ts`,
        `${FRONTEND}/queue-manager/queue/features/queue-list.component.ts`,
      ),
    );
    const findings001 = findings.filter((f) => f.kind === '001') as Array<{ specifier: string }>;
    assert.equal(findings001.length, 1);
    assert.equal(findings001[0].specifier, './queue/features/queue-list.resolver');
  });
});

describe('isGeneratedFile()', () => {
  it('detecta header @aurora-catalyst-generated en primera línea', () => {
    const content = `// @aurora-catalyst-generated\nimport { A } from './a';\n`;
    assert.equal(isGeneratedFile(content), true);
  });

  it('detecta header en segunda línea', () => {
    const content = `/**\n * @aurora-catalyst-generated\n */\n`;
    assert.equal(isGeneratedFile(content), true);
  });

  it('no detecta en fichero normal', () => {
    const content = `import { A } from './a';\n`;
    assert.equal(isGeneratedFile(content), false);
  });

  it('no detecta @aurora-catalyst-generated en línea 4+', () => {
    const content = `// normal\n// normal\n// normal\n// @aurora-catalyst-generated\n`;
    assert.equal(isGeneratedFile(content), false);
  });
});

describe('computeExitCode()', () => {
  // Solo violaciones de 001 informational → exit 2
  it('solo violaciones 001 informational → exit 2', () => {
    const findings = [{ kind: '001' as const, isGenerated: false }];
    const code = computeExitCode(findings, 'informational', 'blocking', true, true);
    assert.equal(code, 2);
  });

  // Violación de 002 blocking → exit 1
  it('violación 002 blocking → exit 1', () => {
    const findings = [{ kind: '002' as const, isGenerated: false }];
    const code = computeExitCode(findings, 'informational', 'blocking', true, true);
    assert.equal(code, 1);
  });

  // Sin violaciones → exit 0
  it('sin violaciones → exit 0', () => {
    const code = computeExitCode([], 'informational', 'blocking', true, true);
    assert.equal(code, 0);
  });

  // Violación de fichero generado → NO afecta exit code (D7)
  it('violación de fichero generado → exit 0 (no afecta exit code)', () => {
    const findings = [{ kind: '002' as const, isGenerated: true }];
    const code = computeExitCode(findings, 'informational', 'blocking', true, true);
    assert.equal(code, 0);
  });

  // Regla no-active → chequeos apagados
  it('regla 002 no-active → su violación no afecta exit code', () => {
    const findings = [{ kind: '002' as const, isGenerated: false }];
    const code = computeExitCode(findings, 'informational', 'blocking', true, false);
    assert.equal(code, 0);
  });

  // Regla 001 no-active pero hay 002 blocking → exit 1
  it('regla 001 no-active, regla 002 activa blocking → exit 1', () => {
    const findings = [
      { kind: '001' as const, isGenerated: false },
      { kind: '002' as const, isGenerated: false },
    ];
    const code = computeExitCode(findings, 'informational', 'blocking', false, true);
    assert.equal(code, 1);
  });

  // Ambas reglas blocking
  it('violaciones 001 y 002 ambas blocking → exit 1', () => {
    const findings = [
      { kind: '001' as const, isGenerated: false },
      { kind: '002' as const, isGenerated: false },
    ];
    const code = computeExitCode(findings, 'blocking', 'blocking', true, true);
    assert.equal(code, 1);
  });
});

// ---------------------------------------------------------------------------
// classifyImport() — declared per-file alias (HR-BARRELS-005 case 9)
// ---------------------------------------------------------------------------

describe('classifyImport() — declared per-file tsconfig alias (HR-BARRELS-005 case 9)', () => {
  const importer = `${FRONTEND}/iam/widgets/iam.widgets.ts`;
  const storeFile = `${REPO}/frontend/src/@aurora/components/data-table/services/data-table-views-store.ts`;
  const declaredPaths: Record<string, string[]> = {
    '@aurora/*': [`${REPO}/frontend/src/@aurora/*`],
    '@aurora/components/data-table/services/data-table-views-store': [storeFile],
  };

  it('a specifier that is an exact declared alias key resolving to an implementation file → ok', () => {
    const result = classifyImport(
      importer,
      '@aurora/components/data-table/services/data-table-views-store',
      declaredPaths,
      existsIn(storeFile),
      REPO,
    );
    assert.equal(result, 'ok');
  });

  it('a deeper specifier under an alias prefix that is not itself a declared key → violation', () => {
    const result = classifyImport(
      importer,
      '@aurora/components/data-table/cells/boolean-cell.component',
      declaredPaths,
      existsIn(`${REPO}/frontend/src/@aurora/components/data-table/cells/boolean-cell.component.ts`),
      REPO,
    );
    assert.equal(result, 'violation');
  });
});
