/**
 * Regeneration guard — the backend's two cross-module emission sites keep their
 * OWN, separately decided import specifier shapes
 * (`openspec/changes/pin-module-regeneration-invariants/`, design D2).
 *
 * The two shapes DIFFER on purpose, and the defect being guarded is a
 * regeneration normalizing one into the other:
 *
 *   - The field-schema relation import uses the target's public `domain`
 *     sub-barrel, `@app/<bc>/<mod>/domain`
 *     (`openspec/changes/archive/2026-09-13-emit-domain-sub-barrel-for-field-schema-relations/`).
 *     The ROOT barrel executes the whole target module at runtime and drags its
 *     services, handlers and repository into the importer's graph; between two
 *     mutually related modules that closes a barrel-to-barrel edge, which is
 *     what HR-MODGRAPH-001 forbids. `tsc` compiles it clean and NestJS dies at
 *     boot.
 *   - The per-bounded-context Drizzle relations file uses the ROOT barrel,
 *     `@app/<bc>/<mod>` — justified in place at `relations-builder.ts:442-450`
 *     under HR-BARRELS-002: that file sits at the BC root and the module barrel
 *     is the public surface a sibling consumes, whereas a relative reach-in to
 *     `infrastructure/drizzle/` would be the deep-path case HR-BARRELS-004
 *     prohibits.
 *
 * Each site's own shape is already asserted where that site is tested
 * (`test/generator/engine/field-schema-render.test.ts`,
 * `test/generator/domain/property-mappers.test.ts`,
 * `test/generator/domain/relations-builder.test.ts`). What no test could see is
 * the two sites driven by ONE schema and required to stay DIFFERENT — which is
 * the shape of the reported regression, and the only assertion made here.
 */

import { expect } from 'chai';

import { buildFieldSchemaEntries, buildFieldSchemaImports } from '../../../src/generator/domain/property-mappers.ts';
import { buildBcRelationsModuleEntry } from '../../../src/generator/domain/relations-builder.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';
import {
  buildTemplateData,
  RELATION_TARGET_MODULE_PATH,
  withRegenerationFixture,
} from '../../helpers/regeneration-fixture.ts';

const TEMPLATE_FIELD_SCHEMA =
  'backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta';

const TARGET_ROOT_BARREL = `@app/${RELATION_TARGET_MODULE_PATH}/index.js`;
const TARGET_DOMAIN_SUB_BARREL = `@app/${RELATION_TARGET_MODULE_PATH}/domain/index.js`;
const OWN_ROOT_BARREL = '@app/iam/regen-widget/index.js';

describe('backend codegen — the field-schema and Drizzle-relations sites keep DIFFERENT import shapes', () => {
  it('the field-schema relation import is the domain sub-barrel, never the target root barrel', () => {
    withRegenerationFixture(({ readOnlySchema }) => {
      const rendered = render(TEMPLATE_FIELD_SCHEMA, buildTemplateData(readOnlySchema));

      expect(rendered).to.include(`from '${TARGET_DOMAIN_SUB_BARREL}';`);
      expect(rendered, 'the root barrel closes a barrel-to-barrel edge').to.not.include(
        `from '${TARGET_ROOT_BARREL}';`,
      );
    });
  });

  it('the Drizzle relations entry is the root barrel, with no sub-barrel suffix and no reach-in', () => {
    withRegenerationFixture(({ readOnlySchema }) => {
      const entry = buildBcRelationsModuleEntry(readOnlySchema);

      expect(entry.importPath).to.equal(OWN_ROOT_BARREL);
      expect(entry.importPath).to.not.match(/\/(domain|application|infrastructure)\b/);
      expect(entry.importPath).to.not.match(/^\.{1,2}\//);
    });
  });

  it('neither site adopts the other site shape for the same relation', () => {
    withRegenerationFixture(({ readOnlySchema }) => {
      const fieldSchemaImports = buildFieldSchemaImports(
        buildFieldSchemaEntries(readOnlySchema.aggregateProperties),
      ).map((statement) => statement.path);
      const relationsImportPath = buildBcRelationsModuleEntry(readOnlySchema).importPath;

      expect(fieldSchemaImports, 'field schema must not flatten to a root barrel').to.deep.equal([
        TARGET_DOMAIN_SUB_BARREL,
      ]);
      expect(relationsImportPath, 'relations file must not acquire a /domain suffix').to.not.include(
        '/domain',
      );
    });
  });
});
