/**
 * TDD guard — no generated file inside a module ever imports the module's OWN
 * barrel (`@app/<bc>/<module>`). Intra-module imports go to the leaf file.
 *
 * Why: the barrel re-exports the repository and THEN imports the services, so
 * entering the module through a service (any deep import from a sibling module
 * does this) reads the repository off the half-initialized barrel. `@Injectable`
 * freezes `design:paramtypes` at class-definition time, so the hole is permanent
 * and NestJS dies at boot with `Nest can't resolve dependencies of <Service> (?)`.
 * `tsc` compiles it clean — the failure is runtime-only, measured 2026-08-24 on
 * `production-planning/production-order-position` (own-barrel imports adopted via
 * a bulk `.origin` accept; fixed in the backend with leaf imports, verified by a
 * `design:paramtypes` probe over 2565 classes and the full backend suite).
 *
 * The sub-barrel `@app/<bc>/<module>/domain` stays allowed: it only re-exports
 * the FieldSchema and closes no cycle back through the services. Cross-module
 * barrels (`@app/iam/account`) also stay allowed — they are the sanctioned
 * public gate of OTHER modules. Pivot tables are the exception: the repository
 * imports them from their schema file (see drizzle-repository-template.test.ts).
 *
 * The test renders EVERY handler/service template under the module's
 * `application/` tree (globbed, so a new template with the bug fails
 * automatically) plus the two repository templates.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import path from 'node:path';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const APP_MODULE_DIR = path.join(getTemplatesDir(), 'backend', '@app', '__module_name__');
const DRIZZLE_DIR = path.join(APP_MODULE_DIR, 'infrastructure', 'drizzle');

const BASE_SCHEMA = {
  aggregateName: 'ProductionPlanningProductionOrderHeader',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'production-planning',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'production-order-header',
  moduleNames: 'production-order-headers',
};

// The own barrel, exactly: closing quote right after the explicit /index.js suffix.
const OWN_BARREL = "from '@app/production-planning/production-order-header/index.js';";
const OWN = '@app/production-planning/production-order-header';

function collectTemplates(dir: string, suffixes: string[]): string[] {
  const found: string[] = [];
  for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (suffixes.some((s) => entry.name.endsWith(s))) {
      found.push(path.join(entry.parentPath, entry.name));
    }
  }

  return found.sort();
}

describe('backend codegen — no intra-module import of the own module barrel', () => {
  const applicationTemplates = collectTemplates(path.join(APP_MODULE_DIR, 'application'), [
    '.handler.ts.eta',
    '.service.ts.eta',
  ]);

  it('the glob finds the application templates (sanity)', () => {
    expect(applicationTemplates.length).to.be.greaterThan(30);
  });

  for (const tpl of applicationTemplates) {
    const label = path.relative(APP_MODULE_DIR, tpl);
    it(`${label}: never imports the own module barrel`, () => {
      const out = render(tpl, { schema: BASE_SCHEMA });
      expect(out, `${label} must import leaf files, not ${OWN}`).to.not.include(OWN_BARREL);
    });
  }

  it('main repository: imports its table from the schema leaf, not the own barrel', () => {
    const out = render(
      path.join(DRIZZLE_DIR, '__bounded_context_name__-drizzle-__module_name__.repository.ts.eta'),
      { schema: BASE_SCHEMA },
    );
    expect(out).to.not.include(OWN_BARREL);
    expect(out).to.include(
      `${OWN}/infrastructure/drizzle/production-planning-drizzle-production-order-header.schema.js'`,
    );
  });

  it('i18n repository: imports its table from the i18n schema leaf, not the own barrel', () => {
    const i18nSchema = {
      ...BASE_SCHEMA,
      aggregateName: 'CommonCountry',
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
      ],
      boundedContextName: 'common',
      i18nStrategy: 'table',
      moduleName: 'country',
      moduleNames: 'countries',
    };
    const out = render(
      path.join(DRIZZLE_DIR, '__bounded_context_name__-drizzle-__module_name__-i18n.repository.ts.eta'),
      { i18nStrategy: 'table', schema: i18nSchema },
    );
    expect(out).to.not.include("from '@app/common/country/index.js';");
    expect(out).to.include("/infrastructure/drizzle/common-drizzle-country-i18n.schema.js'");
  });

  // Positive controls: a wrong-but-different path must not slip through as "not the barrel".
  it('get service: imports the repository from its drizzle leaf', () => {
    const out = render(
      path.join(APP_MODULE_DIR, 'application', 'get', '__bounded_context_name__-get-__module_names__.service.ts.eta'),
      { schema: BASE_SCHEMA },
    );
    expect(out).to.include(
      `${OWN}/infrastructure/drizzle/production-planning-drizzle-production-order-header.repository.js'`,
    );
  });

  it('update-by-id handler: imports each service from its own leaf', () => {
    const out = render(
      path.join(APP_MODULE_DIR, 'application', 'update', '__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta'),
      { schema: BASE_SCHEMA },
    );
    expect(out).to.include(
      `${OWN}/application/update/production-planning-update-production-order-header-by-id.service.js'`,
    );
    expect(out).to.include(
      `${OWN}/application/find/production-planning-find-production-order-header-by-id.service.js'`,
    );
  });
});
