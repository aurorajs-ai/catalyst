/**
 * Non-breaking regression lock for the `hasCustomFields` opt-in
 * (add-custom-fields change, group 1, task 1.7).
 *
 * Every template touched by the change (GraphQL SDL, FieldSchema, @app
 * barrel) MUST render BYTE-IDENTICAL output for a module that does not
 * declare `hasCustomFields` (absent) and one that declares it `false`,
 * compared against the PRE-CHANGE template content read straight from git
 * HEAD (the last real commit before this change's edits — all of this
 * change's template edits are additive `<% if (it.schema.hasCustomFields) %>`
 * guards, so HEAD's own copy of these files IS the pre-change baseline).
 * This is a stronger guarantee than "doesn't contain the new stuff": it
 * proves the flag-absent/false render path is untouched byte-for-byte.
 */

import { expect } from 'chai';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { getTemplatesDir, renderString } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '..', '..', '..');
const TEMPLATES_DIR = getTemplatesDir();

/** Reads a template's content as it existed at git HEAD (pre-change baseline). */
function readTemplateAtHead(relativeToTemplatesDir: string): string {
  const gitPath = path
    .relative(REPO_ROOT, path.join(TEMPLATES_DIR, relativeToTemplatesDir))
    .split(path.sep)
    .join('/');

  // `./` makes the pathspec relative to `cwd` (REPO_ROOT). Without it, `git show`
  // resolves the path from the git repository's top level instead — which, since the
  // `consolidate-cli-into-monorepo` subtree move, is no longer REPO_ROOT (this package
  // now lives under `packages/cli/` inside a larger repo).
  return execFileSync('git', ['show', `HEAD:./${gitPath}`], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

const TAG_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
  };
}

const TOUCHED_TEMPLATES = [
  path.join('backend', '@api', '__module_name__', 'graphql', '__bounded_context_name__-__module_name__.graphql.eta'),
  path.join('backend', '@app', '__module_name__', 'domain', '__bounded_context_name__-__module_name__.field-schema.ts.eta'),
  path.join('backend', '@app', '__module_name__', 'index.ts.eta'),
  // complete-custom-fields-capability, group 1 (tasks 1.1/1.2/1.6/1.7): the
  // write-path SDL/DTO surface and the create/update/createBatch/upsert
  // handlers all gained `<% if (it.schema.hasCustomFields) %>` guards.
  path.join('backend', '@api', '__module_name__', 'dto', '__bounded_context_name__-create-__module_name__.dto.ts.eta'),
  path.join('backend', '@api', '__module_name__', 'dto', '__bounded_context_name__-update-__module_name__-by-id.dto.ts.eta'),
  path.join('backend', '@api', '__module_name__', 'dto', 'index.ts.eta'),
  path.join('backend', '@app', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.handler.ts.eta'),
  path.join('backend', '@app', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.handler.ts.eta'),
  path.join('backend', '@app', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta'),
  path.join('backend', '@app', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.handler.ts.eta'),
];

describe('add-custom-fields — non-breaking regression: flag-absent/false render is byte-identical to pre-change HEAD', () => {
  for (const relativePath of TOUCHED_TEMPLATES) {
    describe(relativePath, () => {
      const headContent = readTemplateAtHead(relativePath);
      const currentAbsolutePath = path.join(TEMPLATES_DIR, relativePath);

      it('renders byte-identical output for hasCustomFields ABSENT (current template vs. HEAD template)', () => {
        const before = renderString(headContent, buildTemplateData(TAG_SCHEMA));
        const after = renderString(
          fs.readFileSync(currentAbsolutePath, 'utf8'),
          buildTemplateData(TAG_SCHEMA),
        );

        expect(after).to.equal(before);
      });

      it('renders byte-identical output for hasCustomFields explicitly FALSE (current template vs. HEAD template)', () => {
        const schemaWithFalseFlag = { ...TAG_SCHEMA, hasCustomFields: false };
        const before = renderString(headContent, buildTemplateData(schemaWithFalseFlag));
        const after = renderString(
          fs.readFileSync(currentAbsolutePath, 'utf8'),
          buildTemplateData(schemaWithFalseFlag),
        );

        expect(after).to.equal(before);
      });
    });
  }
});
