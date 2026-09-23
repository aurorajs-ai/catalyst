/**
 * Backend codegen — per-module custom-field-value service template
 * (complete-custom-fields-capability change, group 1, task 1.5; design.md
 * D2/D3).
 *
 * The service holds validation AND the write-plan/apply split: steps 1-5
 * (dedup, resolve, route, option-membership, required check) run BEFORE any
 * transaction opens; only `applyWritePlan` writes, receiving the caller's
 * `tx`. Emission is tested at the render level (string assertions), per
 * design.md D2's own testing note — behavior is proven by the fixture e2e
 * (group 5), never by unit-testing generated output.
 */

import { expect } from 'chai';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const SERVICE_TEMPLATE = templatePath(
  'backend',
  '@app',
  '__module_name__',
  'application',
  'custom-field-value',
  '__bounded_context_name__-__module_name__-custom-field-value.service.ts.eta',
);

const VALUE_DTO_TEMPLATE = templatePath(
  'backend',
  '@api',
  '__module_name__',
  'dto',
  '__bounded_context_name__-__module_name__-custom-field-value.dto.ts.eta',
);

const CUSTOM_FIELDS_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamCustomFieldsSample',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'custom-fields-sample',
  moduleNames: 'custom-fields-samples',
};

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
  return { schema };
}

describe('backend codegen — custom-field-value service template (hasCustomFields: true)', () => {
  it('injects TOOLS_CUSTOM_FIELD_DEFINITION_READER and the module value repository', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/@Inject\(TOOLS_CUSTOM_FIELD_DEFINITION_READER\)/);
    expect(rendered).to.contain('IToolsCustomFieldDefinitionReader');
    expect(rendered).to.contain('IamDrizzleCustomFieldsSampleCustomFieldValueRepository');
  });

  it('resolves each definition scoped to the module aggregateName as entityType', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/resolveDefinition\([^)]*'IamCustomFieldsSample'/);
  });

  it('rejects a duplicated definitionId with a 400 naming the customFieldValue key', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.contain('BadRequestException');
    expect(rendered).to.match(/tools\.error\.customFieldValueDuplicateDefinition/);
  });

  it('guards TEXT (primitive only), rejecting object/array values', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/ToolsCustomFieldDefinitionTypeEnum\.TEXT/);
    expect(rendered).to.match(/typeof value === 'object'/);
  });

  it('guards NUMBER, rounding to the definition scale with toFixed', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/ToolsCustomFieldDefinitionTypeEnum\.NUMBER/);
    expect(rendered).to.contain('.toFixed(');
    expect(rendered).to.contain('Number.isNaN');
  });

  it('guards DATE, rejecting an unparseable value', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/ToolsCustomFieldDefinitionTypeEnum\.DATE/);
    expect(rendered).to.contain('Date.parse(');
  });

  it('guards BOOLEAN strictly, WITHOUT coercing with Boolean(value)', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/ToolsCustomFieldDefinitionTypeEnum\.BOOLEAN/);
    expect(rendered).to.match(/typeof value !== 'boolean'/);
    expect(rendered).to.not.match(/valueBoolean:\s*Boolean\(value\)/);
  });

  it('guards SELECT shape (a string) before checking option membership', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/ToolsCustomFieldDefinitionTypeEnum\.SELECT\b/);
    expect(rendered).to.contain("typeof value !== 'string'");
    expect(rendered).to.contain('listActiveOptionIds(');
  });

  it('guards MULTISELECT shape (array of strings) before checking option membership', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/ToolsCustomFieldDefinitionTypeEnum\.MULTISELECT/);
    expect(rendered).to.contain('Array.isArray(value)');
    expect(rendered).to.match(/tools\.error\.customFieldValueInvalidOption/);
  });

  // add-encrypted-custom-field-type, design.md D2: the ENCRYPTED case is the ONLY producer of
  // valueEncrypted — every other case spreads the empty columns constant, where it is null.
  it('guards ENCRYPTED shape (a string), rejecting a non-string value', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/ToolsCustomFieldDefinitionTypeEnum\.ENCRYPTED/);
    const encryptedCaseIndex = rendered.indexOf('ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED');
    const encryptedCaseBody = rendered.slice(encryptedCaseIndex, encryptedCaseIndex + 600);
    expect(encryptedCaseBody).to.contain("typeof value !== 'string'");
    expect(encryptedCaseBody).to.match(/tools\.error\.customFieldValueInvalidType/);
  });

  it('the ENCRYPTED case encrypts exactly once with Crypt.encryptWithAuroraPublicKey, imported from @aurorajs.dev/core-back', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/import\s*\{[^}]*\bCrypt\b[^}]*\}\s*from\s*'@aurorajs\.dev\/core-back'/);
    expect(rendered).to.match(
      /valueEncrypted:\s*Crypt\.encryptWithAuroraPublicKey\(value\)/,
    );
    // exactly one call site — the ENCRYPTED case is the only producer of valueEncrypted.
    const encryptCalls = rendered.match(/Crypt\.encryptWithAuroraPublicKey\(/g) ?? [];
    expect(encryptCalls).to.have.length(1);
  });

  it('no case other than ENCRYPTED returns a non-null valueEncrypted — every other case spreads the empty columns constant', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    const returnLines = [...rendered.matchAll(/return \{[^;]*\};/g)].map(([line]) => line);
    const nonEncryptedReturns = returnLines.filter((line) => !line.includes('Crypt.encryptWithAuroraPublicKey'));
    expect(nonEncryptedReturns.length).to.be.greaterThan(0);
    for (const line of nonEncryptedReturns) {
      expect(line, line).to.not.contain('valueEncrypted:');
    }
  });

  it('the columns interface and the empty-columns constant carry valueEncrypted', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/interface IamCustomFieldsSampleCustomFieldValueColumns\s*\{[^}]*valueEncrypted:\s*string \| null;/s);
    expect(rendered).to.match(
      /EMPTY_IAM_CUSTOM_FIELDS_SAMPLE_CUSTOM_FIELD_VALUE_COLUMNS:[^{]*\{[^}]*valueEncrypted:\s*null,/s,
    );
  });

  it('runs the required check over the resulting state (persisted ⊕ submitted) via listRequiredDefinitions', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.contain('listRequiredDefinitions(');
    expect(rendered).to.match(/tools\.error\.customFieldValueRequired/);
    expect(rendered).to.contain('resultingDefinitionIds');
  });

  it('separates buildWritePlan (validation) from applyWritePlan (the only method that writes, with tx)', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/async buildWritePlan\(/);
    expect(rendered).to.match(/async applyWritePlan\(/);
    // buildWritePlan must not call the repository's write methods
    const buildWritePlanBody = rendered.split('async buildWritePlan(')[1].split('async applyWritePlan(')[0];
    expect(buildWritePlanBody).to.not.contain('.upsert(');
    expect(buildWritePlanBody).to.not.contain('.deleteByDefinitionId(');
    const applyWritePlanBody = rendered.split('async applyWritePlan(')[1];
    expect(applyWritePlanBody).to.contain('.upsert(');
    expect(applyWritePlanBody).to.contain('.deleteByDefinitionId(');
    expect(applyWritePlanBody).to.contain('transaction: tx');
  });

  // Found implementing the fixture bounded context (T-163, group 4):
  // `nest build` failed on the create/update-by-id handlers, which pass the
  // GraphQL-codegen'd `<Bc><Module>CustomFieldValueInput[]` (from
  // `@api/graphql.js`, where a nullable SDL field renders `value?: Nullable<JSON>`
  // — optional) straight into `buildWritePlan`'s `<Aggregate>CustomFieldValueSubmission[]`
  // parameter. The submission interface declared `value: unknown` (required),
  // so TS rejected the assignment: an Input object omitting `value` entirely
  // is not assignable to a type that requires the key. The submission type
  // must mirror the Input's own optionality — `buildWritePlan`'s `isEmpty`
  // check already treats `undefined` the same as `null`, so this is a type
  // fix only, no behavior change.
  it('declares the submission interface value field OPTIONAL, matching the GraphQL Input\'s own optionality', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.contain('interface IamCustomFieldsSampleCustomFieldValueSubmission');
    expect(rendered).to.contain('value?: unknown;');
    expect(rendered).to.not.match(/[^?]value: unknown;/);
  });

  // Found writing the fixture e2e (complete-custom-fields-capability, group 5, T-163):
  // `applyWritePlan` stamped `createdAt`/`updatedAt` with `new Date().toISOString()`
  // (a string), but the value satellite table's `createdAt`/`updatedAt` columns are
  // typed FieldSchema `timestamp` — DRIZZLE_COLUMNS maps that to
  // `bigint(..., { mode: 'number' })` (epoch millis as a JS number), NOT a Postgres
  // timestamp column (see `custom-field-value.ts`'s `getCustomFieldValueProperties`
  // and `property-mappers.ts`'s `DRIZZLE_COLUMNS.timestamp`). An ISO string upsert
  // against a bigint column fails at the database with `invalid input syntax for
  // type bigint` — measured live against `fixtureCreateCustomFieldParent`.
  it('stamps createdAt/updatedAt with Date.now() (epoch millis, matching the bigint value columns) — never toISOString()', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    const applyWritePlanBody = rendered.split('async applyWritePlan(')[1];
    expect(applyWritePlanBody).to.match(/const now = Date\.now\(\);/);
    expect(applyWritePlanBody).to.not.contain('toISOString');
  });

  // Found writing the fixture e2e (complete-custom-fields-capability, group 5, T-163):
  // over a REAL GraphQL round-trip, every one of these `BadRequestException({message,
  // translation, placeholders})` calls came back as a generic 500
  // (`extensions: { code: 'INTERNAL_SERVER_ERROR' }`, NO `extensions.originalError`) —
  // never the 400 the spec (`custom-field-value-generation/spec.md`) requires. Root
  // cause: `@nestjs/apollo`'s `createTransformHttpErrorFn` only recognizes an exception
  // as an HttpException — and only then attaches `extensions.originalError` — when
  // `exception.getResponse().statusCode` is truthy (`apollo-base.driver.js`). NestJS's
  // own `HttpException.createBody` does NOT inject `statusCode` for an object-shaped
  // response (only for a string/array/number one) — so a plain `{message, translation,
  // placeholders}` object, with no `statusCode` key of its own, is silently masked.
  // `tenant-scope.errors.ts` (the working precedent asserted by
  // `partner-contact-tenant-scoping.e2e-spec.ts`) already includes `statusCode` in
  // every one of its exception payloads — this template must match that convention.
  it('every BadRequestException payload includes statusCode: 400 — required so @nestjs/apollo surfaces it as a GraphQL 400, not a masked 500', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    // Non-greedy, multi-line: stops at the FIRST outer `});`, correctly skipping past a
    // nested `placeholders: { ... },` sub-object's own closing brace.
    const payloads = [
      ...rendered.matchAll(/throw new BadRequestException\(\{([\s\S]*?)\n\s*\}\);/g),
    ];
    // every throw site in this template, counted by hand — 11 since
    // add-encrypted-custom-field-type added the ENCRYPTED type-guard throw.
    expect(payloads).to.have.length(11);
    for (const [, body] of payloads) {
      expect(body).to.match(/statusCode:\s*400/);
    }
  });

  it('renders empty when hasCustomFields is absent', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(TAG_SCHEMA));
    expect(rendered.trim()).to.equal('');
  });

  it('renders empty when hasCustomFields is explicitly false', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData({ ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false }));
    expect(rendered.trim()).to.equal('');
  });

  describe('custom-field-value input DTO description', () => {
    it('the Swagger description of the value field lists ENCRYPTED alongside the other types', () => {
      const rendered = render(VALUE_DTO_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/TEXT\/NUMBER\/DATE\/BOOLEAN\/SELECT\/MULTISELECT\/ENCRYPTED/);
    });
  });
});
