/**
 * Backend codegen — the aggregate-i18n dead branches are GONE (tasks.md
 * §10.3, design D7 — decision locked: NOT ported to Drizzle).
 *
 * Before this change, a schema declaring `isI18n: true` properties emitted
 * references to classes NO template emits (`<Aggregate>I18nModel`,
 * `<Bc>I<Mod>I18nRepository` / `<Bc>Drizzle<Mod>I18nRepository`,
 * `<Bc>Delete<Mod>ByIdI18nService`, the `repositoryI18n` injection, the
 * `CoreAddI18nConstraintService` wiring) — code that cannot compile. After
 * the removal, an `isI18n: true` schema renders the same shape as a plain
 * schema: no i18n class references anywhere in the emitted output.
 */

import { expect } from 'chai';
import path from 'node:path';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

/** A schema whose properties declare isI18n: true — the trigger of the old dead branches. */
const I18N_SCHEMA = {
  aggregateName: 'IamCountry',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 36, name: 'langId', nullable: false, type: 'id' },
    { isI18n: true, maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    { isI18n: true, name: 'availableLangs', nullable: true, type: 'array' },
  ],
  boundedContextName: 'iam',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'country',
  moduleNames: 'countries',
};

/** Any reference to an i18n class no template emits. */
const DEAD_I18N_REFERENCE =
  /I18nModel|I18nRepository|AddI18nConstraintService|repositoryI18n|ByIdI18nService|I18nLangId/;

const TEMPLATES_UNDER_TEST: readonly [string, string[]][] = [
  ['@app barrel', ['backend', '@app', '__module_name__', 'index.ts.eta']],
  ['create service', ['backend', '@app', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.service.ts.eta']],
  ['create-bulk service', ['backend', '@app', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.service.ts.eta']],
  ['update-by-id service', ['backend', '@app', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_name__-by-id.service.ts.eta']],
  ['update service', ['backend', '@app', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.service.ts.eta']],
  ['update-and-increment service', ['backend', '@app', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.service.ts.eta']],
  ['upsert service', ['backend', '@app', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.service.ts.eta']],
  ['delete-by-id service', ['backend', '@app', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_name__-by-id.service.ts.eta']],
  ['delete service', ['backend', '@app', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.service.ts.eta']],
  ['create handler', ['backend', '@app', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.handler.ts.eta']],
  ['paginate handler', ['backend', '@app', '__module_name__', 'application', 'paginate', '__bounded_context_name__-paginate-__module_names__.handler.ts.eta']],
  ['get handler', ['backend', '@app', '__module_name__', 'application', 'get', '__bounded_context_name__-get-__module_names__.handler.ts.eta']],
  ['find handler', ['backend', '@app', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__.handler.ts.eta']],
  ['find-by-id handler', ['backend', '@app', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__-by-id.handler.ts.eta']],
  ['update-by-id handler', ['backend', '@app', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta']],
  ['upsert handler', ['backend', '@app', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.handler.ts.eta']],
  ['delete-by-id handler', ['backend', '@app', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_name__-by-id.handler.ts.eta']],
  ['delete handler', ['backend', '@app', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.handler.ts.eta']],
  ['count handler', ['backend', '@app', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.handler.ts.eta']],
];

describe('backend codegen — isI18n: true emits no reference to non-emitted i18n classes (§10.3)', () => {
  for (const [label, segments] of TEMPLATES_UNDER_TEST) {
    it(`${label}: no dead i18n class reference`, () => {
      const out = render(templatePath(...segments), { schema: I18N_SCHEMA });
      expect(out, `${label} must not reference dead i18n classes`).to.not.match(
        DEAD_I18N_REFERENCE,
      );
    });
  }
});
