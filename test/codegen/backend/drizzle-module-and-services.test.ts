/**
 * Backend codegen — @api module, @app barrel, and the 17 application-service
 * templates reference the Drizzle repository (tasks.md §7.1/7.2).
 *
 * The `@api/__bounded_context_name__.module.ts.eta` wires Drizzle (no
 * `SequelizeModule.forFeature`); the barrel `@app/__module_name__/index.ts.eta`
 * exports `<Bc>Drizzle<Mod>Repository`; every one of the 17 application
 * services that injects the module repository references the Drizzle name.
 */

import { expect } from 'chai';
import path from 'node:path';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { assertNoSequelizeTokens } from './__helpers__/no-sequelize-tokens.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const SCHEMA = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

describe('backend codegen — @api module, @app barrel, and application services wire Drizzle', () => {
  describe('@api module wiring (no SequelizeModule.forFeature)', () => {
    const MODULE_TPL = templatePath('backend', '@api', '__bounded_context_name__.module.ts.eta');

    it('does not import @nestjs/sequelize or use SequelizeModule.forFeature', () => {
      const out = render(MODULE_TPL, { schema: SCHEMA });
      expect(out).to.not.contain('@nestjs/sequelize');
      expect(out).to.not.contain('SequelizeModule');
    });
  });

  describe('@app barrel exports the Drizzle repository', () => {
    const INDEX_TPL = templatePath('backend', '@app', '__module_name__', 'index.ts.eta');

    it('exports IamDrizzleTagRepository and the schema table, not the Sequelize repository', () => {
      const out = render(INDEX_TPL, { schema: SCHEMA });
      expect(out).to.contain('IamDrizzleTagRepository');
      expect(out).to.contain('iamTagTable');
      expect(out).to.not.contain('IamSequelizeTagRepository');
      expect(out).to.not.match(/IamTagModel\b/);
    });
  });

  describe('the 17 application services inject the Drizzle repository', () => {
    const SERVICE_TEMPLATES = [
      ['count', '__bounded_context_name__-count-__module_name__.service.ts.eta'],
      ['create', '__bounded_context_name__-create-__module_name__.service.ts.eta'],
      ['create', '__bounded_context_name__-create-__module_names__.service.ts.eta'],
      ['delete', '__bounded_context_name__-delete-__module_name__-by-id.service.ts.eta'],
      ['delete', '__bounded_context_name__-delete-__module_names__.service.ts.eta'],
      ['find', '__bounded_context_name__-find-__module_name__-by-id.service.ts.eta'],
      ['find', '__bounded_context_name__-find-__module_name__.service.ts.eta'],
      ['get', '__bounded_context_name__-get-__module_names__.service.ts.eta'],
      ['get', '__bounded_context_name__-get-raw-__module_names__.service.ts.eta'],
      ['max', '__bounded_context_name__-max-__module_name__.service.ts.eta'],
      ['min', '__bounded_context_name__-min-__module_name__.service.ts.eta'],
      ['paginate', '__bounded_context_name__-paginate-__module_names__.service.ts.eta'],
      ['sum', '__bounded_context_name__-sum-__module_name__.service.ts.eta'],
      ['update', '__bounded_context_name__-update-__module_name__-by-id.service.ts.eta'],
      ['update', '__bounded_context_name__-update-__module_names__.service.ts.eta'],
      ['update', '__bounded_context_name__-update-and-increment-__module_names__.service.ts.eta'],
      ['upsert', '__bounded_context_name__-upsert-__module_name__.service.ts.eta'],
    ] as const;

    it('covers exactly 17 service templates (the full application surface)', () => {
      expect(SERVICE_TEMPLATES.length).to.equal(17);
    });

    for (const [dir, file] of SERVICE_TEMPLATES) {
      it(`${dir}/${file} injects IamDrizzleTagRepository (no Sequelize reference)`, () => {
        const tpl = templatePath('backend', '@app', '__module_name__', 'application', dir, file);
        const out = render(tpl, { schema: SCHEMA });
        expect(out, `${file} must reference the Drizzle repository`).to.contain(
          'IamDrizzleTagRepository',
        );
        expect(out, `${file} must not still reference the Sequelize repository`).to.not.contain(
          'IamSequelizeTagRepository',
        );
        expect(() => assertNoSequelizeTokens(out)).to.not.throw();
      });
    }
  });
});
