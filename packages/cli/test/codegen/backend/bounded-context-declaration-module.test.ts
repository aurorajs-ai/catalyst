/**
 * Backend codegen — the BC module template provides a `BoundedContextDeclaration`
 * built from the BC seed, and no longer provides a seeder (spec
 * `bounded-context-declaration`, "The generator emits a declaration, not a seeder").
 */

import { expect } from 'chai';
import fs from 'node:fs';
import path from 'node:path';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

const API_TEMPLATES_DIR = path.join(getTemplatesDir(), 'backend', '@api');
const MODULE_TPL = path.join(API_TEMPLATES_DIR, '__bounded_context_name__.module.ts.eta');

/** Whitespace-insensitive, so the assertion pins the provider and not its line wrapping. */
function squash(source: string): string {
  return source.replaceAll(/\s+/g, ' ');
}

describe('backend codegen — BC module template provides the declaration', () => {
  describe('bounded context `tools`', () => {
    let rendered: string;

    before(() => {
      rendered = render(MODULE_TPL, { schema: { aggregateProperties: [], boundedContextName: 'tools' } });
    });

    it('imports BoundedContextDeclaration from the framework package', () => {
      expect(rendered).to.include("import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';");
    });

    it('imports boundedContexts and permissions from the BC seed', () => {
      expect(rendered).to.include("import { boundedContexts, permissions } from '@app/tools/tools.seed.js';");
    });

    it('provides the declaration built from the seed lists', () => {
      expect(squash(rendered)).to.include(
        '{ provide: BoundedContextDeclaration, useValue: new BoundedContextDeclaration(boundedContexts, permissions) }',
      );
    });

    it('does not import or provide a seeder', () => {
      expect(rendered).to.not.match(/Seeder/);
      expect(rendered).to.not.include('.seeder.js');
    });
  });

  describe('multi-word bounded context', () => {
    it('resolves the seed path and the module class from the BC name', () => {
      const rendered = render(MODULE_TPL, {
        schema: { aggregateProperties: [], boundedContextName: 'business-partner-portal' },
      });

      expect(rendered).to.include(
        "from '@app/business-partner-portal/business-partner-portal.seed.js';",
      );
      expect(rendered).to.include('export class BusinessPartnerPortalModule {}');
    });
  });

  describe('seeder template', () => {
    it('is no longer shipped', () => {
      expect(fs.existsSync(path.join(API_TEMPLATES_DIR, '__bounded_context_name__.seeder.ts.eta'))).to.equal(false);
    });
  });
});
