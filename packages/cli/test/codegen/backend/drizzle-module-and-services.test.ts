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

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';
import { assertNoSequelizeTokens } from './__helpers__/no-sequelize-tokens.ts';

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

    describe('import/export ordering (no bare `export { Name }` before its `import { Name }`)', () => {
      let out: string;

      before(() => {
        out = render(INDEX_TPL, { schema: SCHEMA });
      });

      it('emits the import sections before the bare export sections', () => {
        const importServicesIdx = out.indexOf('// 3 - import services');
        const importHandlersIdx = out.indexOf('// 4 - import handlers');
        const exportServicesIdx = out.indexOf('// 5 - export services');
        const exportHandlersIdx = out.indexOf('// 6 - export handlers');

        expect(importServicesIdx, 'missing "// 3 - import services" marker').to.be.greaterThan(-1);
        expect(importHandlersIdx, 'missing "// 4 - import handlers" marker').to.be.greaterThan(-1);
        expect(exportServicesIdx, 'missing "// 5 - export services" marker').to.be.greaterThan(-1);
        expect(exportHandlersIdx, 'missing "// 6 - export handlers" marker').to.be.greaterThan(-1);

        expect(importServicesIdx).to.be.lessThan(exportServicesIdx);
        expect(importHandlersIdx).to.be.lessThan(exportHandlersIdx);
        // Both import sections precede both export sections (not just their own pair).
        expect(importServicesIdx).to.be.lessThan(exportHandlersIdx);
        expect(importHandlersIdx).to.be.lessThan(exportServicesIdx);
      });

      it('every name in the bare export-services/handlers blocks has a preceding import of the same name', () => {
        const importNames = new Set(
          [...out.matchAll(/^import \{ (\w+) \} from/gm)].map((m) => m[1]),
        );

        const servicesBlockStart = out.indexOf('// 5 - export services');
        const servicesBlockEnd = out.indexOf('};', servicesBlockStart);
        const handlersBlockStart = out.indexOf('// 6 - export handlers');
        const handlersBlockEnd = out.indexOf('};', handlersBlockStart);

        const exportedNames = [
          ...out.slice(servicesBlockStart, servicesBlockEnd).matchAll(/^\s*(\w+),$/gm),
          ...out.slice(handlersBlockStart, handlersBlockEnd).matchAll(/^\s*(\w+),$/gm),
        ].map((m) => m[1]);

        // The full CRUD surface for the Tag fixture — guards against the
        // block boundaries above silently matching zero names.
        expect(exportedNames.length).to.be.greaterThan(10);

        for (const name of exportedNames) {
          expect(importNames.has(name), `${name} is exported but never imported`).to.equal(true);
          const importIdx = out.indexOf(`import { ${name} }`);
          expect(
            importIdx,
            `import { ${name} } must appear before the export block referencing it`,
          ).to.be.lessThan(servicesBlockStart);
        }
      });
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
