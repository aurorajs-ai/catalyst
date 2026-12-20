/**
 * Backend codegen — the SDL template never emits an empty `type Query` or
 * `type Mutation` block.
 *
 * An object type with no fields is invalid SDL. The file writer formats every
 * emitted file, the formatter rejects the SDL, and the whole module run aborts
 * mid-way — every file queued after the `.graphql` (the `@api` barrel, the
 * ts-morph wiring, postman) is silently never written. Measured on
 * `dashboard/layout-item`, whose `excludedFiles` removes every resolver on
 * purpose (IDOR hardening): `Syntax Error: Expected Name, found "}"`.
 *
 * The assertion is structural (no definition block without fields) because
 * no GraphQL parser is among the CLI dependencies.
 */

import { expect } from 'chai';
import path from 'node:path';

import { PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.ts';

const GRAPHQL = path.join(
  getTemplatesDir(),
  'backend',
  '@api',
  '__module_name__',
  'graphql',
  '__bounded_context_name__-__module_name__.graphql.eta',
);

const ENUMS = { propertyType: PROPERTY_TYPE, relationshipType: RELATIONSHIP_TYPE };

const SCHEMA = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

const QUERY_RESOLVERS = [
  'iam-find-tag.resolver.ts',
  'iam-find-tag-by-id.resolver.ts',
  'iam-get-tags.resolver.ts',
  'iam-get-raw-tags.resolver.ts',
  'iam-paginate-tags.resolver.ts',
  'iam-count-tag.resolver.ts',
  'iam-sum-tag.resolver.ts',
  'iam-max-tag.resolver.ts',
  'iam-min-tag.resolver.ts',
];

const MUTATION_RESOLVERS = [
  'iam-create-tag.resolver.ts',
  'iam-create-tags.resolver.ts',
  'iam-update-tag-by-id.resolver.ts',
  'iam-update-tags.resolver.ts',
  'iam-upsert-tag.resolver.ts',
  'iam-delete-tag-by-id.resolver.ts',
  'iam-delete-tags.resolver.ts',
];

const toExcludedFiles = (fileNames: string[]): string[] =>
  fileNames.map((fileName) => `src/@api/iam/tag/resolvers/${fileName}`);

const EMPTY_DEFINITION_BLOCK = /^(type|input)\s+\w+\s*\{\s*\}/m;

describe('backend codegen — SDL operation blocks', () => {
  it('omits both blocks when excludedFiles removes every resolver', () => {
    const out = render(GRAPHQL, {
      schema: { ...SCHEMA, excludedFiles: toExcludedFiles([...QUERY_RESOLVERS, ...MUTATION_RESOLVERS]) },
      ...ENUMS,
    });

    expect(out).to.not.match(EMPTY_DEFINITION_BLOCK);
    expect(out).to.not.contain('type Query');
    expect(out).to.not.contain('type Mutation');
    // the aggregate type and its inputs stay: other schemas and services reference them
    expect(out).to.match(/type IamTag\s*\{/);
    expect(out).to.match(/input IamCreateTagInput\s*\{/);
  });

  it('omits only the Query block when every query resolver is excluded', () => {
    const out = render(GRAPHQL, {
      schema: { ...SCHEMA, excludedFiles: toExcludedFiles(QUERY_RESOLVERS) },
      ...ENUMS,
    });

    expect(out).to.not.match(EMPTY_DEFINITION_BLOCK);
    expect(out).to.not.contain('type Query');
    expect(out).to.contain('type Mutation {');
    expect(out).to.contain('iamCreateTag(');
  });

  it('keeps a block whose resolvers are only partially excluded', () => {
    const out = render(GRAPHQL, {
      schema: { ...SCHEMA, excludedFiles: toExcludedFiles(['iam-find-tag.resolver.ts', 'iam-create-tag.resolver.ts']) },
      ...ENUMS,
    });

    expect(out).to.match(/type Query \{/);
    expect(out).to.contain('iamFindTagById(');
    expect(out).to.not.contain('iamFindTag(');
    expect(out).to.match(/type Mutation \{/);
    expect(out).to.contain('iamCreateTags(');
    expect(out).to.not.contain('iamCreateTag(');
  });

  it('keeps the Query block for an additional API query when every standard resolver is excluded', () => {
    const out = render(GRAPHQL, {
      schema: {
        ...SCHEMA,
        additionalApis: [{ httpMethod: 'post', path: 'iam/tag/custom-op', resolverType: 'query' }],
        excludedFiles: toExcludedFiles([...QUERY_RESOLVERS, ...MUTATION_RESOLVERS]),
      },
      ...ENUMS,
    });

    expect(out).to.not.match(EMPTY_DEFINITION_BLOCK);
    expect(out).to.match(/type Query \{\s*# additionalApis/);
    expect(out).to.not.contain('type Mutation');
  });

  it('emits both blocks with their fields when nothing is excluded', () => {
    const out = render(GRAPHQL, { schema: SCHEMA, ...ENUMS });

    expect(out).to.not.match(EMPTY_DEFINITION_BLOCK);
    expect(out).to.match(/type Query \{\s*iamFindTag\(/);
    expect(out).to.match(/type Mutation \{\s*iamCreateTag\(/);
  });
});
