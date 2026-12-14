import { expect } from 'chai';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import YAML from 'yaml';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { excludedLayersOf } from '../../../src/generator/domain/excluded-operations.js';
import {
  assertRelationshipModulePathsExist,
  loadSchema,
  parseBoundedContextModule,
  saveSchema,
} from '../../../src/generator/domain/schema-loader.js';

const validSchema: ModuleDefinitionSchema = {
  aggregateName: 'User',
  aggregateProperties: [],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'user',
  moduleNames: 'users',
};

describe('schema-loader', () => {
  describe('parseBoundedContextModule', () => {
    it('parses valid "bc/module" format', () => {
      const result = parseBoundedContextModule('iam/account');
      expect(result).to.deep.equal({
        boundedContextName: 'iam',
        moduleName: 'account',
      });
    });

    it('throws on invalid format (no slash)', () => {
      expect(() => parseBoundedContextModule('invalid')).to.throw(
        'Invalid format',
      );
    });

    it('throws on empty string', () => {
      expect(() => parseBoundedContextModule('')).to.throw('Invalid format');
    });

    it('throws when only slash is present', () => {
      expect(() => parseBoundedContextModule('/')).to.throw('Invalid format');
    });

    it('throws when module name is missing', () => {
      expect(() => parseBoundedContextModule('iam/')).to.throw('Invalid format');
    });
  });

  describe('loadSchema', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    it('loads a valid YAML schema', () => {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify(validSchema),
        'utf8',
      );

      const result = loadSchema('iam', 'user', tempDir);
      expect(result.boundedContextName).to.equal('iam');
      expect(result.moduleName).to.equal('user');
      expect(result.aggregateName).to.equal('User');
      expect(result.hasOAuth).to.be.true;
    });

    it('adds defaults for missing optional fields', () => {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      // Write without additionalApis, excludedFiles, excludedOperations
      const minimal = { ...validSchema } as Record<string, unknown>;
      delete minimal.additionalApis;
      delete minimal.excludedFiles;
      delete minimal.excludedOperations;
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify(minimal),
        'utf8',
      );

      const result = loadSchema('iam', 'user', tempDir);
      expect(result.additionalApis).to.deep.equal([]);
      expect(result.excludedFiles).to.deep.equal([]);
      expect(result.excludedOperations).to.deep.equal([]);
    });

    it('throws when schema file not found, naming the expected module.yaml path', () => {
      expect(() => loadSchema('iam', 'nonexistent', tempDir)).to.throw(
        join(tempDir, 'blueprint', 'iam', 'nonexistent.module.yaml'),
      );
    });

    it('names only the expected module.yaml path when only an old-named file exists', () => {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(join(schemaDir, 'user.aurora.yaml'), 'not: a-valid-schema', 'utf8');

      let message = '';
      try {
        loadSchema('iam', 'user', tempDir);
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.equal(
        `Schema file not found: ${join(schemaDir, 'user.module.yaml')}`,
      );
    });

    it('throws on invalid YAML (missing required fields)', () => {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({ foo: 'bar' }),
        'utf8',
      );

      expect(() => loadSchema('iam', 'user', tempDir)).to.throw(
        'YAML schema error',
      );
    });
  });

  describe('applyPropertyDefaults (via loadSchema)', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function writeAndLoad(properties: unknown[]): ModuleDefinitionSchema {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({
          ...validSchema,
          aggregateProperties: properties,
        }),
        'utf8',
      );
      return loadSchema('iam', 'user', tempDir);
    }

    it('sets length 36 for id properties without length', () => {
      const result = writeAndLoad([
        { name: 'id', type: 'id' },
      ]);
      expect(result.aggregateProperties[0].length).to.equal(36);
    });

    it('preserves explicit length on id properties', () => {
      const result = writeAndLoad([
        { length: 24, name: 'id', type: 'id' },
      ]);
      expect(result.aggregateProperties[0].length).to.equal(24);
    });

    it('does not set length on non-id properties', () => {
      const result = writeAndLoad([
        { name: 'name', type: 'varchar' },
      ]);
      expect(result.aggregateProperties[0].length).to.be.undefined;
    });

    it('sets length 36 for id properties inside many-to-many pivot', () => {
      const result = writeAndLoad([
        {
          name: 'tags',
          relationship: {
            aggregateName: 'Tag',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'common/tag',
            pivot: {
              aggregateName: 'IamUserTag',
              aggregateProperties: [
                { name: 'id', type: 'id' },
                { name: 'userId', type: 'id' },
                { length: 16, name: 'tagId', type: 'id' },
              ],
              boundedContextName: 'iam',
              moduleName: 'userTag',
              moduleNames: 'usersTag',
            },
            type: 'many-to-many',
          },
          type: 'relationship',
        },
      ]);
      const pivotProps = result.aggregateProperties[0].relationship!.pivot!.aggregateProperties;
      expect(pivotProps[0].length).to.equal(36);
      expect(pivotProps[1].length).to.equal(36);
      expect(pivotProps[2].length).to.equal(16);
    });

    it('does not touch non-many-to-many relationship properties', () => {
      const result = writeAndLoad([
        {
          name: 'roleId',
          relationship: {
            aggregateName: 'Role',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'iam/role',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);
      // id type still gets the default
      expect(result.aggregateProperties[0].length).to.equal(36);
    });
  });

  describe('saveSchema', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    it('saves and roundtrips a schema', () => {
      saveSchema(validSchema, tempDir);
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.boundedContextName).to.equal(validSchema.boundedContextName);
      expect(loaded.moduleName).to.equal(validSchema.moduleName);
      expect(loaded.aggregateName).to.equal(validSchema.aggregateName);
      expect(loaded.hasOAuth).to.equal(validSchema.hasOAuth);
      expect(loaded.hasTenant).to.equal(validSchema.hasTenant);
      expect(loaded.hasAuditing).to.equal(validSchema.hasAuditing);
    });

    it('strips empty arrays from saved YAML', () => {
      const schemaWithDefaults: ModuleDefinitionSchema = {
        ...validSchema,
        additionalApis: [],
        excludedFiles: [],
        excludedOperations: [],
      };
      saveSchema(schemaWithDefaults, tempDir);
      // Re-load and verify defaults were re-added (stripped on save, added on load)
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.additionalApis).to.deep.equal([]);
    });

    it('creates directories if they do not exist', () => {
      const deepDir = join(tempDir, 'sub');
      saveSchema(validSchema, deepDir);
      const loaded = loadSchema('iam', 'user', deepDir);
      expect(loaded.moduleName).to.equal('user');
    });

    it('strips default length 36 from id properties in saved YAML', () => {
      const schema: ModuleDefinitionSchema = {
        ...validSchema,
        aggregateProperties: [
          { length: 36, name: 'id', type: 'id' },
          { length: 24, name: 'customId', type: 'id' },
          { maxLength: 255, name: 'name', type: 'varchar' },
        ],
      };
      saveSchema(schema, tempDir);

      const raw = readFileSync(
        join(tempDir, 'blueprint', 'iam', 'user.module.yaml'),
        'utf8',
      );
      const parsed = YAML.parse(raw) as Record<string, unknown>;
      const props = parsed.aggregateProperties as Array<Record<string, unknown>>;

      // length 36 on id → stripped (implied default)
      expect(props[0].length).to.be.undefined;
      // length 24 on id → preserved (non-default)
      expect(props[1].length).to.equal(24);
      // varchar maxLength → untouched
      expect(props[2].maxLength).to.equal(255);
    });

    it('strips default length 36 from pivot id properties in saved YAML', () => {
      const schema: ModuleDefinitionSchema = {
        ...validSchema,
        aggregateProperties: [
          {
            name: 'tags',
            relationship: {
              aggregateName: 'Tag',
              avoidConstraint: false,
              field: 'id',
              modulePath: 'common/tag',
              pivot: {
                aggregateName: 'IamUserTag',
                aggregateProperties: [
                  { length: 36, name: 'id', type: 'id' },
                  { length: 36, name: 'userId', type: 'id' },
                  { length: 16, name: 'tagId', type: 'id' },
                ],
                boundedContextName: 'iam',
                moduleName: 'userTag',
                moduleNames: 'usersTag',
              },
              type: 'many-to-many',
            },
            type: 'relationship',
          } as unknown as import('../../../src/generator/domain/model.js').Property,
        ],
      };
      saveSchema(schema, tempDir);

      const raw = readFileSync(
        join(tempDir, 'blueprint', 'iam', 'user.module.yaml'),
        'utf8',
      );
      const parsed = YAML.parse(raw) as Record<string, unknown>;
      const props = parsed.aggregateProperties as Array<Record<string, unknown>>;
      const rel = props[0] as Record<string, Record<string, Record<string, unknown>>>;
      const pivotProps = rel.relationship.pivot.aggregateProperties as unknown as Array<Record<string, unknown>>;

      // length 36 → stripped
      expect(pivotProps[0].length).to.be.undefined;
      expect(pivotProps[1].length).to.be.undefined;
      // length 16 → preserved
      expect(pivotProps[2].length).to.equal(16);
    });

    it('roundtrips id properties: load adds 36, save strips it', () => {
      // Write YAML without length on id
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({
          ...validSchema,
          aggregateProperties: [
            { name: 'id', type: 'id' },
          ],
        }),
        'utf8',
      );

      // Load → length is 36 in memory
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.aggregateProperties[0].length).to.equal(36);

      // Save back → length stripped from YAML
      saveSchema(loaded, tempDir);
      const raw = readFileSync(
        join(schemaDir, 'user.module.yaml'),
        'utf8',
      );
      const parsed = YAML.parse(raw) as Record<string, unknown>;
      const props = parsed.aggregateProperties as Array<Record<string, unknown>>;
      expect(props[0].length).to.be.undefined;
    });
  });

  describe('property type validation (fail-fast guard — retire-encrypted-type-and-fail-fast-unknown-types)', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-type-guard-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function writeAndLoad(properties: unknown[]): ModuleDefinitionSchema {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({
          ...validSchema,
          aggregateProperties: properties,
        }),
        'utf8',
      );
      return loadSchema('iam', 'user', tempDir);
    }

    it('rejects an invented property type with an actionable error naming bc/module/property, the type, and the valid-type list', () => {
      expect(() =>
        writeAndLoad([{ name: 'weirdField', type: 'bogus-type' }]),
      ).to.throw(/iam\/user\.weirdField.*bogus-type.*varchar/s);
    });

    it('does NOT throw an inactionable TypeError (e.g. "is not a function") — the message is our own actionable one', () => {
      try {
        writeAndLoad([{ name: 'weirdField', type: 'bogus-type' }]);
        expect.fail('expected loadSchema to throw');
      } catch (error) {
        expect((error as Error).message).to.not.include('is not a function');
        expect((error as Error).message).to.include('YAML schema error');
      }
    });

    it('an "encrypted" property loads without error (encrypted is a recognized type)', () => {
      expect(() => writeAndLoad([{ name: 'apiToken', type: 'encrypted' }])).to.not.throw();
    });

    it('rejects an unknown type nested inside a many-to-many pivot aggregateProperties', () => {
      expect(() =>
        writeAndLoad([
          {
            name: 'tags',
            relationship: {
              aggregateName: 'Tag',
              avoidConstraint: false,
              field: 'id',
              modulePath: 'common/tag',
              pivot: {
                aggregateName: 'IamUserTag',
                aggregateProperties: [
                  { name: 'id', type: 'id' },
                  { name: 'note', type: 'bogus-pivot-type' },
                ],
                boundedContextName: 'iam',
                moduleName: 'userTag',
                moduleNames: 'usersTag',
              },
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ]),
      ).to.throw(/userTag\.note.*bogus-pivot-type/s);
    });

    it('rejects an unknown array element type (arrayOptions.type)', () => {
      expect(() =>
        writeAndLoad([
          {
            arrayOptions: { type: 'bogus-element-type' },
            name: 'tagsArray',
            type: 'array',
          },
        ]),
      ).to.throw(/tagsArray.*bogus-element-type/s);
    });

    it('accepts every currently-valid scalar and relationship type without throwing', () => {
      const validTypes = [
        'array',
        'bigint',
        'blob',
        'blob.long',
        'blob.medium',
        'blob.tiny',
        'boolean',
        'char',
        'date',
        'dateTime',
        'decimal',
        'enum',
        'float',
        'id',
        'int',
        'json',
        'jsonb',
        'password',
        'secret',
        'smallint',
        'text',
        'timestamp',
        'varchar',
      ];

      for (const type of validTypes) {
        expect(() =>
          writeAndLoad([{ name: 'field', type }]),
        ).to.not.throw();
      }

      expect(() =>
        writeAndLoad([
          {
            name: 'owner',
            relationship: {
              aggregateName: 'IamUser',
              avoidConstraint: false,
              field: 'id',
              modulePath: 'iam/user',
              type: 'many-to-one',
            },
            type: 'relationship',
          },
        ]),
      ).to.not.throw();
    });
  });

  describe('decimal precision gate', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-decimal-precision-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function writeAndLoad(properties: unknown[]): ModuleDefinitionSchema {
      const schemaDir = join(tempDir, 'blueprint', 'common');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'country.module.yaml'),
        YAML.stringify({
          ...validSchema,
          aggregateName: 'Country',
          aggregateProperties: properties,
          boundedContextName: 'common',
          moduleName: 'country',
        }),
        'utf8',
      );
      return loadSchema('common', 'country', tempDir);
    }

    it('rejects a decimal precision above 15 with an actionable error naming bc/module/property, the declared precision, the maximum, the reason and the remedy', () => {
      expect(() =>
        writeAndLoad([{ decimals: [16, 14], name: 'latitude', type: 'decimal' }]),
      ).to.throw(
        /common\/country\.latitude.*16.*15.*round-trips.*Remedy: declare a precision of at most 15/s,
      );
    });

    it('rejects a decimal precision above 15 nested inside a many-to-many pivot aggregateProperties, scoped to the pivot\'s own bc/module', () => {
      expect(() =>
        writeAndLoad([
          {
            name: 'tags',
            relationship: {
              aggregateName: 'Tag',
              avoidConstraint: false,
              field: 'id',
              modulePath: 'common/tag',
              pivot: {
                aggregateName: 'CommonCountryTag',
                aggregateProperties: [
                  { name: 'id', type: 'id' },
                  { decimals: [16, 2], name: 'weight', type: 'decimal' },
                ],
                boundedContextName: 'common',
                moduleName: 'countryTag',
                moduleNames: 'countryTags',
              },
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ]),
      ).to.throw(/common\/countryTag\.weight.*16.*15/s);
    });

    it('a decimal precision of exactly 15 loads without error', () => {
      expect(() =>
        writeAndLoad([{ decimals: [15, 2], name: 'amount', type: 'decimal' }]),
      ).to.not.throw();
    });

    it('a decimal with no decimals declared loads without error', () => {
      expect(() =>
        writeAndLoad([{ name: 'valueNumber', type: 'decimal' }]),
      ).to.not.throw();
    });
  });

  describe('front.gender defaults', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function writeRaw(raw: Record<string, unknown>): void {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify(raw),
        'utf8',
      );
    }

    it('defaults front.gender to "masculine" when YAML has no front block', () => {
      writeRaw({ ...validSchema });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.gender).to.equal('masculine');
    });

    it('defaults front.gender to "masculine" when front exists without gender', () => {
      writeRaw({ ...validSchema, front: { outlineIcon: 'user' } });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.gender).to.equal('masculine');
      // Other front fields preserved
      expect(loaded.front?.outlineIcon).to.equal('user');
    });

    it('preserves explicit front.gender: feminine', () => {
      writeRaw({ ...validSchema, front: { gender: 'feminine' } });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.gender).to.equal('feminine');
    });

    it('preserves explicit front.gender: masculine', () => {
      writeRaw({ ...validSchema, front: { gender: 'masculine' } });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.gender).to.equal('masculine');
    });

    it('strips implied "masculine" from saved YAML (round-trip clean)', () => {
      // Write YAML with no front block — load materializes default masculine
      writeRaw({ ...validSchema });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.gender).to.equal('masculine');

      // Save back — implied default should NOT be persisted
      saveSchema(loaded, tempDir);
      const raw = readFileSync(
        join(tempDir, 'blueprint', 'iam', 'user.module.yaml'),
        'utf8',
      );
      const parsed = YAML.parse(raw) as Record<string, unknown>;

      // `front` should be absent entirely (no sibling fields, no implied gender)
      expect(parsed.front).to.be.undefined;
    });

    it('preserves "feminine" in saved YAML (non-default)', () => {
      saveSchema(
        { ...validSchema, front: { gender: 'feminine' } },
        tempDir,
      );
      const raw = readFileSync(
        join(tempDir, 'blueprint', 'iam', 'user.module.yaml'),
        'utf8',
      );
      const parsed = YAML.parse(raw) as Record<string, unknown>;
      const front = parsed.front as Record<string, unknown>;
      expect(front.gender).to.equal('feminine');
    });

    it('keeps other front fields when stripping "masculine" on save', () => {
      saveSchema(
        {
          ...validSchema,
          front: { gender: 'masculine', outlineIcon: 'user' },
        },
        tempDir,
      );
      const raw = readFileSync(
        join(tempDir, 'blueprint', 'iam', 'user.module.yaml'),
        'utf8',
      );
      const parsed = YAML.parse(raw) as Record<string, unknown>;
      const front = parsed.front as Record<string, unknown>;

      // gender stripped (implied default)
      expect(front.gender).to.be.undefined;
      // other fields preserved
      expect(front.outlineIcon).to.equal('user');
    });
  });

  describe('SPEC-15 — front.embedSupport', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-embed-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function writeRaw(raw: Record<string, unknown>): void {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify(raw),
        'utf8',
      );
    }

    it('preserves front.embedSupport: true on load', () => {
      writeRaw({ ...validSchema, front: { embedSupport: true } });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.embedSupport).to.equal(true);
    });

    it('leaves front.embedSupport undefined when not declared', () => {
      writeRaw({ ...validSchema });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.embedSupport).to.be.undefined;
    });
  });

  describe('front.dialogWidth', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-dialog-width-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function writeRaw(raw: Record<string, unknown>): void {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify(raw),
        'utf8',
      );
    }

    it('parses a valid token (lg) on load', () => {
      writeRaw({
        ...validSchema,
        front: { detailMode: 'dialog', dialogWidth: 'lg' },
      });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.dialogWidth).to.equal('lg');
    });

    it('defaults dialogWidth to "md" when unset', () => {
      writeRaw({ ...validSchema, front: { detailMode: 'dialog' } });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.dialogWidth).to.equal('md');
    });

    it('rejects an unknown token with a load-time error', () => {
      writeRaw({
        ...validSchema,
        front: { detailMode: 'dialog', dialogWidth: 'huge' },
      });
      expect(() => loadSchema('iam', 'user', tempDir)).to.throw(
        /dialogWidth/,
      );
    });

    it('strips "md" from saved YAML (round-trip clean)', () => {
      writeRaw({ ...validSchema });
      const loaded = loadSchema('iam', 'user', tempDir);
      expect(loaded.front?.dialogWidth).to.equal('md');

      saveSchema(loaded, tempDir);
      const raw = readFileSync(
        join(tempDir, 'blueprint', 'iam', 'user.module.yaml'),
        'utf8',
      );
      const parsed = YAML.parse(raw) as Record<string, unknown>;
      expect(parsed.front).to.be.undefined;
    });

    it('preserves a non-default token ("lg") in saved YAML', () => {
      saveSchema(
        { ...validSchema, front: { dialogWidth: 'lg' } },
        tempDir,
      );
      const raw = readFileSync(
        join(tempDir, 'blueprint', 'iam', 'user.module.yaml'),
        'utf8',
      );
      const parsed = YAML.parse(raw) as Record<string, unknown>;
      const front = parsed.front as Record<string, unknown>;
      expect(front.dialogWidth).to.equal('lg');
    });

    it('preserves sibling front fields when stripping "md" on save', () => {
      saveSchema(
        {
          ...validSchema,
          front: { detailMode: 'dialog', dialogWidth: 'md', outlineIcon: 'user' },
        },
        tempDir,
      );
      const raw = readFileSync(
        join(tempDir, 'blueprint', 'iam', 'user.module.yaml'),
        'utf8',
      );
      const parsed = YAML.parse(raw) as Record<string, unknown>;
      const front = parsed.front as Record<string, unknown>;

      // dialogWidth stripped (implied default)
      expect(front.dialogWidth).to.be.undefined;
      // sibling fields preserved
      expect(front.detailMode).to.equal('dialog');
      expect(front.outlineIcon).to.equal('user');
    });
  });

  describe('assertRelationshipModulePathsExist (authoring-time gate — reject-cross-bc-modulepath-without-target-schema)', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-modulepath-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function writeSchema(
      boundedContextName: string,
      moduleName: string,
      properties: unknown[],
    ): void {
      const dir = join(tempDir, 'blueprint', boundedContextName);
      mkdirSync(dir, { recursive: true });
      writeFileSync(
        join(dir, `${moduleName}.module.yaml`),
        YAML.stringify({
          ...validSchema,
          aggregateProperties: properties,
          boundedContextName,
          moduleName,
          moduleNames: `${moduleName}s`,
        }),
        'utf8',
      );
    }

    it('loadSchema itself stays permissive: it does NOT throw for a modulePath with no matching schema', () => {
      writeSchema('iam', 'widget', [
        {
          name: 'ownerId',
          relationship: {
            aggregateName: 'Ghost',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'iam/does-not-exist',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);

      expect(() => loadSchema('iam', 'widget', tempDir)).to.not.throw();
    });

    it('throws naming the property, the declared modulePath, and the expected file path when the target schema does not exist', () => {
      writeSchema('iam', 'widget', [
        {
          name: 'ownerId',
          relationship: {
            aggregateName: 'Ghost',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'iam/does-not-exist',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);
      const schema = loadSchema('iam', 'widget', tempDir);

      expect(() => assertRelationshipModulePathsExist(schema, tempDir)).to.throw(
        /iam\/widget\.ownerId.*iam\/does-not-exist.*iam[/\\]does-not-exist\.module\.yaml/s,
      );
    });

    it('does not throw when a cross-BC modulePath names a target schema that exists', () => {
      writeSchema('common', 'tag', []);
      writeSchema('iam', 'widget', [
        {
          name: 'tagId',
          relationship: {
            aggregateName: 'Tag',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'common/tag',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);
      const schema = loadSchema('iam', 'widget', tempDir);

      expect(() => assertRelationshipModulePathsExist(schema, tempDir)).to.not.throw();
    });

    it('does not throw when a same-BC modulePath names a target schema that exists', () => {
      writeSchema('iam', 'role', []);
      writeSchema('iam', 'widget', [
        {
          name: 'roleId',
          relationship: {
            aggregateName: 'Role',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'iam/role',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);
      const schema = loadSchema('iam', 'widget', tempDir);

      expect(() => assertRelationshipModulePathsExist(schema, tempDir)).to.not.throw();
    });

    it('rejects a relationship modulePath nested inside a many-to-many pivot the same way', () => {
      // The outer relationship's own target exists — only the PIVOT-NESTED
      // property's modulePath is broken, so the throw is unambiguous.
      writeSchema('common', 'tag', []);
      writeSchema('iam', 'widget', [
        {
          name: 'tags',
          relationship: {
            aggregateName: 'Tag',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'common/tag',
            pivot: {
              aggregateName: 'IamWidgetTag',
              aggregateProperties: [
                { name: 'id', type: 'id' },
                {
                  name: 'ghostId',
                  relationship: {
                    aggregateName: 'Ghost',
                    avoidConstraint: false,
                    field: 'id',
                    modulePath: 'iam/does-not-exist',
                    type: 'many-to-one',
                  },
                  type: 'id',
                },
              ],
              boundedContextName: 'iam',
              moduleName: 'widgetTag',
              moduleNames: 'widgetsTag',
            },
            type: 'many-to-many',
          },
          type: 'relationship',
        },
      ]);
      const schema = loadSchema('iam', 'widget', tempDir);

      expect(() => assertRelationshipModulePathsExist(schema, tempDir)).to.throw(
        /iam\/does-not-exist/,
      );
    });

    // The generator's own resolver (relations-builder.ts's
    // moduleNameFromModulePath) joins every segment AFTER the bounded
    // context with '-', so `iam/user/profile` resolves to
    // blueprint/iam/user-profile.module.yaml. The gate must use the SAME
    // resolver, not a 2-segment destructure that silently drops trailing
    // segments and checks the wrong file.
    it('resolves a three-segment modulePath the same way the generator does (dash-joined module name)', () => {
      writeSchema('iam', 'user-profile', []);
      writeSchema('iam', 'widget', [
        {
          name: 'profileId',
          relationship: {
            aggregateName: 'IamUserProfile',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'iam/user/profile',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);
      const schema = loadSchema('iam', 'widget', tempDir);

      expect(() => assertRelationshipModulePathsExist(schema, tempDir)).to.not.throw();
    });

    it('a missing three-segment target names the dash-joined file, not the 2-segment one', () => {
      writeSchema('iam', 'widget', [
        {
          name: 'profileId',
          relationship: {
            aggregateName: 'IamUserProfile',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'iam/user/profile',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);
      const schema = loadSchema('iam', 'widget', tempDir);

      expect(() => assertRelationshipModulePathsExist(schema, tempDir)).to.throw(
        /iam[/\\]user-profile\.module\.yaml/,
      );
    });

    it('a modulePath with no slash fails naming the property and the module, not with "Invalid format"', () => {
      writeSchema('iam', 'widget', [
        {
          name: 'ownerId',
          relationship: {
            aggregateName: 'Ghost',
            avoidConstraint: false,
            field: 'id',
            modulePath: 'nowhereformat',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ]);
      const schema = loadSchema('iam', 'widget', tempDir);

      try {
        assertRelationshipModulePathsExist(schema, tempDir);
        expect.fail('expected assertRelationshipModulePathsExist to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('iam/widget.ownerId');
        expect(message).to.include('nowhereformat');
        expect(message).to.not.include('Invalid format');
      }
    });
  });

  describe('excludedOperations layers (add-excluded-operation-layers)', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-layers-${Date.now()}-${Math.random()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    const createOnlyModule = {
      aggregateProperties: [
        { createOnly: true, maxLength: 36, name: 'code', nullable: false, type: 'varchar' },
      ],
    };

    function loadWithExcludedOperations(
      excludedOperations: unknown,
      overrides: Record<string, unknown> = {},
    ): ModuleDefinitionSchema {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({ ...validSchema, ...overrides, excludedOperations }),
        'utf8',
      );
      return loadSchema('iam', 'user', tempDir);
    }

    function loadError(excludedOperations: unknown): string {
      try {
        loadWithExcludedOperations(excludedOperations);
      } catch (error) {
        return (error as Error).message;
      }

      return expect.fail('expected the load to fail');
    }

    describe('resolution', () => {
      it('resolves a plain string to every layer the operation has', () => {
        const result = loadWithExcludedOperations(['create', 'deleteById', 'count', 'updateAndIncrement']);

        expect(excludedLayersOf(result)).to.deep.equal({
          count: ['rest', 'graphql', 'app'],
          create: ['rest', 'graphql', 'app', 'ui'],
          deleteById: ['rest', 'graphql', 'app', 'ui'],
          updateAndIncrement: ['app'],
        });
      });

      it('keeps an unknown plain operation as a key with no layers', () => {
        const result = loadWithExcludedOperations(['frobnicate']);

        expect(excludedLayersOf(result)).to.deep.equal({ frobnicate: [] });
      });

      it('resolves a plain read operation to every layer it has, the frontend included', () => {
        const result = loadWithExcludedOperations(['find']);

        expect(excludedLayersOf(result)).to.deep.equal({ find: ['rest', 'graphql', 'app', 'ui'] });
      });

      it('resolves a qualified entry to the listed layers only', () => {
        const result = loadWithExcludedOperations([{ layers: ['api', 'ui'], operation: 'create' }]);

        expect(excludedLayersOf(result)).to.deep.equal({ create: ['rest', 'graphql', 'ui'] });
      });

      it('resolves a mixed list of plain and qualified entries', () => {
        const result = loadWithExcludedOperations([
          'deleteById',
          { layers: ['api', 'ui'], operation: 'create' },
        ]);

        expect(excludedLayersOf(result)).to.deep.equal({
          create: ['rest', 'graphql', 'ui'],
          deleteById: ['rest', 'graphql', 'app', 'ui'],
        });
      });

      it('combines two entries of one operation as the union of their layers, in canonical order', () => {
        const result = loadWithExcludedOperations([
          { layers: ['ui'], operation: 'create' },
          { layers: ['api'], operation: 'create' },
        ]);

        expect(excludedLayersOf(result)).to.deep.equal({ create: ['rest', 'graphql', 'ui'] });
      });

      it('lets a plain string widen a qualified entry of the same operation to every layer', () => {
        const result = loadWithExcludedOperations([{ layers: ['api'], operation: 'create' }, 'create']);

        expect(excludedLayersOf(result)).to.deep.equal({ create: ['rest', 'graphql', 'app', 'ui'] });
      });

      it('resolves to no excluded operation when the YAML declares none', () => {
        const schemaDir = join(tempDir, 'blueprint', 'iam');
        mkdirSync(schemaDir, { recursive: true });
        writeFileSync(join(schemaDir, 'user.module.yaml'), YAML.stringify(validSchema), 'utf8');

        expect(excludedLayersOf(loadSchema('iam', 'user', tempDir))).to.deep.equal({});
      });

      it('leaves the declared list untouched on the schema', () => {
        const declared = ['deleteById', { layers: ['api', 'ui'], operation: 'create' }];

        expect(loadWithExcludedOperations(declared).excludedOperations).to.deep.equal(declared);
      });

      it('saves the declared list back and never the resolved layers', () => {
        const declared = ['deleteById', { layers: ['api', 'ui'], operation: 'create' }];
        saveSchema(loadWithExcludedOperations(declared), tempDir);

        const saved = YAML.parse(readFileSync(join(tempDir, 'blueprint', 'iam', 'user.module.yaml'), 'utf8'));

        expect(saved.excludedOperations).to.deep.equal(declared);
      });
    });

    describe('createOnly requires upsert excluded from every layer (design D6)', () => {
      it('refuses a partial exclusion of upsert, with the same message as no exclusion at all', () => {
        let message = '';
        try {
          loadWithExcludedOperations([{ layers: ['api'], operation: 'upsert' }], createOnlyModule);
        } catch (error) {
          message = (error as Error).message;
        }

        expect(message).to.include('declares "createOnly" but does not exclude "upsert"');
        expect(message).to.include('code');
      });

      it('accepts a qualified entry that lists every layer of upsert', () => {
        const result = loadWithExcludedOperations(
          [{ layers: ['api', 'app'], operation: 'upsert' }],
          createOnlyModule,
        );

        expect(excludedLayersOf(result)).to.deep.equal({ upsert: ['rest', 'graphql', 'app'] });
      });

      it('accepts two qualified entries that together cover every layer of upsert', () => {
        expect(() =>
          loadWithExcludedOperations(
            [
              { layers: ['api'], operation: 'upsert' },
              { layers: ['app'], operation: 'upsert' },
            ],
            createOnlyModule,
          ),
        ).to.not.throw();
      });

      it('accepts rest, graphql and app declared as three separate entries', () => {
        expect(() =>
          loadWithExcludedOperations(
            [
              { layers: ['rest'], operation: 'upsert' },
              { layers: ['graphql'], operation: 'upsert' },
              { layers: ['app'], operation: 'upsert' },
            ],
            createOnlyModule,
          ),
        ).to.not.throw();
      });

      it('refuses upsert excluded from one transport and app, because the other transport is still emitted', () => {
        let message = '';
        try {
          loadWithExcludedOperations([{ layers: ['rest', 'app'], operation: 'upsert' }], createOnlyModule);
        } catch (error) {
          message = (error as Error).message;
        }

        expect(message).to.include('declares "createOnly" but does not exclude "upsert"');
      });

      it('still accepts the plain string upsert', () => {
        expect(() => loadWithExcludedOperations(['upsert'], createOnlyModule)).to.not.throw();
      });
    });

    describe('load errors', () => {
      it('rejects a layer the operation does not have, naming the module, the entry and the supported layers', () => {
        const message = loadError([{ layers: ['rest'], operation: 'updateAndIncrement' }]);

        expect(message).to.include('iam/user');
        expect(message).to.include('{"layers":["rest"],"operation":"updateAndIncrement"}');
        expect(message).to.match(/supported layers.*\bapp\b/i);
      });

      it('rejects the frontend layer on an operation with no frontend emission', () => {
        const message = loadError([{ layers: ['ui'], operation: 'count' }]);

        expect(message).to.include('iam/user');
        expect(message).to.include('"operation":"count"');
        expect(message).to.match(/supported layers.*\brest\b.*\bgraphql\b.*\bapp\b/i);
      });

      it('rejects an unknown layer name, naming the valid layer names', () => {
        const message = loadError([{ layers: ['handler'], operation: 'create' }]);

        expect(message).to.include('iam/user');
        expect(message).to.include('handler');
        expect(message).to.include('api, rest, graphql, app, ui');
      });

      it('rejects an unknown operation in a qualified entry', () => {
        const message = loadError([{ layers: ['api'], operation: 'frobnicate' }]);

        expect(message).to.include('iam/user');
        expect(message).to.include('frobnicate');
      });

      it('accepts a qualified entry of a read operation now that it has layers', () => {
        const result = loadWithExcludedOperations([{ layers: ['api', 'ui'], operation: 'find' }]);

        expect(excludedLayersOf(result)).to.deep.equal({ find: ['rest', 'graphql', 'ui'] });
      });

      it('rejects an entry without layers', () => {
        const message = loadError([{ operation: 'create' }]);

        expect(message).to.include('iam/user');
        expect(message).to.include('{"operation":"create"}');
      });

      it('rejects an entry without operation', () => {
        const message = loadError([{ layers: ['api'] }]);

        expect(message).to.include('iam/user');
        expect(message).to.include('{"layers":["api"]}');
      });

      it('rejects an entry with empty layers', () => {
        const message = loadError([{ layers: [], operation: 'create' }]);

        expect(message).to.include('iam/user');
        expect(message).to.include('"layers":[]');
      });

      it('rejects an entry whose layers are not a list', () => {
        const message = loadError([{ layers: 'api', operation: 'create' }]);

        expect(message).to.include('iam/user');
        expect(message).to.include('"layers":"api"');
      });

      it('rejects an entry with a key other than operation and layers', () => {
        const message = loadError([{ extra: true, layers: ['api'], operation: 'create' }]);

        expect(message).to.include('iam/user');
        expect(message).to.include('extra');
      });

      it('rejects an entry that is neither a string nor an object', () => {
        const message = loadError([42]);

        expect(message).to.include('iam/user');
        expect(message).to.include('42');
      });

      it('validates the excludedOperations of a many-to-many pivot, naming the pivot module', () => {
        const schemaDir = join(tempDir, 'blueprint', 'iam');
        mkdirSync(schemaDir, { recursive: true });
        writeFileSync(
          join(schemaDir, 'user.module.yaml'),
          YAML.stringify({
            ...validSchema,
            aggregateProperties: [
              {
                name: 'tags',
                nullable: true,
                relationship: {
                  aggregateName: 'IamTag',
                  avoidConstraint: false,
                  field: '',
                  modulePath: 'iam/tag',
                  pivot: {
                    aggregateName: 'IamUserTag',
                    aggregateProperties: [{ name: 'id', nullable: false, primaryKey: true, type: 'id' }],
                    boundedContextName: 'iam',
                    excludedOperations: [{ layers: ['rest'], operation: 'updateAndIncrement' }],
                    moduleName: 'user-tag',
                    moduleNames: 'user-tags',
                  },
                  singularName: 'tag',
                  type: 'many-to-many',
                },
                type: 'relationship',
              },
            ],
          }),
          'utf8',
        );

        expect(() => loadSchema('iam', 'user', tempDir)).to.throw(/iam\/user-tag/);
      });
    });
  });

  describe('additionalApis excludedLayers (rest-only-additional-apis)', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-api-layers-${Date.now()}-${Math.random()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function write(excludedLayers: unknown): void {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({
          ...validSchema,
          additionalApis: [
            { excludedLayers, httpMethod: 'post', path: 'iam/user/forgot-password', resolverType: 'mutation' },
          ],
        }),
        'utf8',
      );
    }

    it('aborts the load on an unknown layer, naming module, entry and valid layers', () => {
      write(['handler']);

      expect(() => loadSchema('iam', 'user', tempDir))
        .to.throw(/iam\/user/)
        .and.satisfy((error: Error) => error.message.includes('iam/user/forgot-password'))
        .and.satisfy((error: Error) => error.message.includes('api, rest, graphql, app, ui'));
    });

    it('aborts the load on an empty list', () => {
      write([]);

      expect(() => loadSchema('iam', 'user', tempDir)).to.throw(/forgot-password/);
    });

    it('aborts the load on a non-list value', () => {
      write('graphql');

      expect(() => loadSchema('iam', 'user', tempDir)).to.throw(/forgot-password/);
    });

    it('round-trips a valid declaration through load and save unchanged', () => {
      write(['graphql', 'ui']);
      saveSchema(loadSchema('iam', 'user', tempDir), tempDir);

      const saved = YAML.parse(readFileSync(join(tempDir, 'blueprint', 'iam', 'user.module.yaml'), 'utf8'));

      expect(saved.additionalApis[0].excludedLayers).to.deep.equal(['graphql', 'ui']);
    });
  });

  describe('readOnly / createOnly property flags (add-create-only-property-semantics)', () => {
    let tempDir: string;
    let originalWarn: typeof console.warn;
    let warnCalls: unknown[][];

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-${Date.now()}-${Math.random()}`);
      mkdirSync(tempDir, { recursive: true });
      originalWarn = console.warn;
      warnCalls = [];
      console.warn = (...args: unknown[]) => {
        warnCalls.push(args);
      };
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
      console.warn = originalWarn;
    });

    function writeAndLoad(
      properties: unknown[],
      overrides: Record<string, unknown> = {},
    ): ModuleDefinitionSchema {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({
          ...validSchema,
          ...overrides,
          aggregateProperties: properties,
        }),
        'utf8',
      );
      return loadSchema('iam', 'user', tempDir);
    }

    it('normalizes a deprecated "readonly: true" property to "readOnly" and warns once naming file and property', () => {
      const result = writeAndLoad([
        { name: 'status', nullable: false, readonly: true, type: 'varchar' },
      ]);

      const status = result.aggregateProperties[0] as unknown as Record<string, unknown>;
      expect(status.readOnly).to.equal(true);
      expect(status.readonly).to.be.undefined;
      expect(warnCalls).to.have.lengthOf(1);
      const [message] = warnCalls[0] as [string];
      expect(message).to.include('user.module.yaml');
      expect(message).to.include('status');
      expect(message).to.include('readOnly');
    });

    it('loads a "readOnly: true" property with no warning at all', () => {
      writeAndLoad([{ name: 'status', nullable: false, readOnly: true, type: 'varchar' }]);

      expect(warnCalls).to.have.lengthOf(0);
    });

    // `loadSchema` runs repeatedly for the same module during one `catalyst
    // generate` invocation (cross-schema resolution re-reads related
    // modules) — without dedup, a single run prints the identical migration
    // line once per re-read.
    it('warns only ONCE for the same file+property across repeated loadSchema calls', () => {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({
          ...validSchema,
          aggregateProperties: [
            { name: 'status', nullable: false, readonly: true, type: 'varchar' },
          ],
        }),
        'utf8',
      );

      loadSchema('iam', 'user', tempDir);
      loadSchema('iam', 'user', tempDir);
      loadSchema('iam', 'user', tempDir);

      expect(warnCalls).to.have.lengthOf(1);
    });

    // YAML 1.1 habit: `createOnly: yes` parses under the `yaml` package's
    // default 1.2 core schema as the STRING 'yes', not the boolean `true` —
    // every downstream consumer tests truthiness ('yes' is truthy), so a
    // typo silently bypasses every combination gate below while still
    // taking effect at codegen. Refuse it at the type level, before any
    // combination gate runs.
    it('fails to load when "createOnly" is declared with a non-boolean value, naming the aggregate, the property and the value found', () => {
      try {
        writeAndLoad([
          { createOnly: 'yes', name: 'code', nullable: false, type: 'varchar' },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('code');
        expect(message).to.include('createOnly');
        expect(message).to.include('yes');
      }
    });

    it('fails to load when "readOnly" is declared with a non-boolean value, naming the aggregate, the property and the value found', () => {
      try {
        writeAndLoad([
          { name: 'status', nullable: false, readOnly: 'yes', type: 'varchar' },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('status');
        expect(message).to.include('readOnly');
        expect(message).to.include('yes');
      }
    });

    it('fails to load when the deprecated "readonly" is declared with a non-boolean value, naming the aggregate, the property and the value found', () => {
      try {
        writeAndLoad([
          { name: 'status', nullable: false, readonly: 'yes', type: 'varchar' },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('status');
        expect(message).to.include('readonly');
        expect(message).to.include('yes');
      }
    });

    it('fails to load when a property declares BOTH "readOnly" and "readonly", naming file and property, writing nothing', () => {
      try {
        writeAndLoad([
          { name: 'status', nullable: false, readOnly: true, readonly: true, type: 'varchar' },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        expect((error as Error).message).to.include('user.module.yaml');
        expect((error as Error).message).to.include('status');
      }
    });

    it('fails to load when a property declares BOTH "readOnly" and "createOnly", naming file and property, writing nothing', () => {
      try {
        writeAndLoad([
          {
            createOnly: true,
            name: 'code',
            nullable: false,
            readOnly: true,
            type: 'varchar',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        expect((error as Error).message).to.include('user.module.yaml');
        expect((error as Error).message).to.include('code');
      }
    });

    it('loads fine when "readOnly" and "createOnly" are declared on DIFFERENT properties', () => {
      const result = writeAndLoad(
        [
          { name: 'status', nullable: false, readOnly: true, type: 'varchar' },
          { createOnly: true, maxLength: 36, name: 'code', nullable: false, type: 'varchar' },
        ],
        { excludedOperations: ['upsert'] },
      );

      expect((result.aggregateProperties[0] as unknown as Record<string, unknown>).readOnly).to.equal(true);
      expect((result.aggregateProperties[1] as unknown as Record<string, unknown>).createOnly).to.equal(true);
    });

    it('refuses generation when an aggregate declares createOnly and does not exclude upsert, naming the aggregate, the property and the remedy', () => {
      try {
        writeAndLoad([
          { createOnly: true, maxLength: 36, name: 'code', nullable: false, type: 'varchar' },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('code');
        expect(message).to.include('excludedOperations');
        expect(message).to.include('upsert');
      }
    });

    it('generates normally when the same aggregate excludes upsert', () => {
      const result = writeAndLoad(
        [{ createOnly: true, maxLength: 36, name: 'code', nullable: false, type: 'varchar' }],
        { excludedOperations: ['upsert'] },
      );

      expect(
        (result.aggregateProperties[0] as unknown as Record<string, unknown>).createOnly,
      ).to.equal(true);
    });

    it('is unaffected when the aggregate declares no createOnly property and does not exclude upsert', () => {
      const result = writeAndLoad([{ name: 'name', nullable: true, type: 'varchar' }]);

      expect(result.excludedOperations).to.deep.equal([]);
    });

    // `excludedFiles` is NOT a suppression path for this gate, even
    // when it happens to cover the upsert handler's exact generated path —
    // reverted after measuring two holes. (1) Excluding only the upsert
    // HANDLER leaves the upsert RESOLVER generated, and the resolver still
    // imports and injects the handler class regardless (`generateApiFiles`
    // is gated on `src/@api/**`, never on an `@app` exclusion) — `catalyst
    // generate` would report success and emit a backend that does not
    // compile. (2) Excluding the whole `src/@app/**` tree also removes every
    // `*.field-schema.ts` file, so the runtime `createOnly` guard this whole
    // change exists to provide is never emitted at all, while the `@api`
    // contracts (still generated) drop the key — contract-only enforcement,
    // already measured insufficient to stop a write. Only
    // `excludedOperations` names an operation as coherently absent.
    it('still refuses when the aggregate excludes the upsert handler via its EXACT excludedFiles path, without excludedOperations', () => {
      try {
        writeAndLoad(
          [{ createOnly: true, maxLength: 36, name: 'code', nullable: false, type: 'varchar' }],
          {
            excludedFiles: [
              'src/@app/iam/user/application/upsert/iam-upsert-user.handler.ts',
            ],
          },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('code');
        expect(message).to.include('excludedOperations');
        expect(message).to.include('upsert');
      }
    });

    it('still refuses when the aggregate excludes the whole @app tree via the "src/@app/**" excludedFiles glob', () => {
      try {
        writeAndLoad(
          [{ createOnly: true, maxLength: 36, name: 'code', nullable: false, type: 'varchar' }],
          { excludedFiles: ['src/@app/**'] },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('code');
        expect(message).to.include('excludedOperations');
        expect(message).to.include('upsert');
      }
    });

    it('still refuses when excludedFiles is present but does not cover the upsert handler', () => {
      try {
        writeAndLoad(
          [{ createOnly: true, maxLength: 36, name: 'code', nullable: false, type: 'varchar' }],
          { excludedFiles: ['src/@app/iam/user/application/create/iam-create-user.handler.ts'] },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('upsert');
      }
    });

    it('fails to load when a property declares BOTH "isI18n" and "createOnly" under the default (embedded) i18n strategy, naming the aggregate and the property', () => {
      try {
        writeAndLoad(
          [
            {
              createOnly: true,
              isI18n: true,
              maxLength: 255,
              name: 'label',
              nullable: true,
              type: 'varchar',
            },
          ],
          { excludedOperations: ['upsert'] },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('user.module.yaml');
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('label');
        expect(message).to.include('isI18n');
        expect(message).to.include('createOnly');
      }
    });

    it('fails to load for the same isI18n + createOnly combination when "i18nStrategy" is explicitly "embedded"', () => {
      try {
        writeAndLoad(
          [
            {
              createOnly: true,
              isI18n: true,
              maxLength: 255,
              name: 'label',
              nullable: true,
              type: 'varchar',
            },
          ],
          { excludedOperations: ['upsert'], i18nStrategy: 'embedded' },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        expect((error as Error).message).to.include('label');
      }
    });

    it('fails to load for the same isI18n + createOnly combination even when "i18nStrategy" is "table" — the update-by-id service still destructures the field unconditionally', () => {
      try {
        writeAndLoad(
          [
            {
              createOnly: true,
              isI18n: true,
              maxLength: 255,
              name: 'label',
              nullable: true,
              type: 'varchar',
            },
          ],
          { excludedOperations: ['upsert'], i18nStrategy: 'table' },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('label');
        expect(message).to.include('isI18n');
        expect(message).to.include('createOnly');
      }
    });

    // `isI18n` has no load-time type gate (the existing gate covers only
    // createOnly/readOnly/readonly), so a YAML-1.1 "yes" habit parses as the
    // STRING 'yes' under the `yaml` package's 1.2 core schema, not `true`.
    // The rejection compared `=== true`, so it silently did not fire while
    // every downstream consumer (including `property-mappers.ts`) reads
    // `isI18n` by truthiness and treats the field as i18n-embedded anyway —
    // the exact non-compiling emitted TypeScript this rule exists to block.
    it('fails to load when "isI18n" is declared truthy via a YAML-1.1 "yes" string and "createOnly" is set', () => {
      try {
        writeAndLoad(
          [
            {
              createOnly: true,
              isI18n: 'yes',
              maxLength: 255,
              name: 'label',
              nullable: true,
              type: 'varchar',
            },
          ],
          { excludedOperations: ['upsert'] },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('label');
        expect(message).to.include('isI18n');
        expect(message).to.include('createOnly');
      }
    });

    it('is unaffected when isI18n and createOnly are declared on DIFFERENT properties', () => {
      const result = writeAndLoad(
        [
          { isI18n: true, name: 'label', nullable: true, type: 'varchar' },
          { createOnly: true, maxLength: 36, name: 'code', nullable: false, type: 'varchar' },
        ],
        { excludedOperations: ['upsert'] },
      );

      expect((result.aggregateProperties[0] as unknown as Record<string, unknown>).isI18n).to.equal(true);
      expect((result.aggregateProperties[1] as unknown as Record<string, unknown>).createOnly).to.equal(true);
    });

    it('fails to load when a property declares BOTH "isI18n" and "readOnly" under the default (embedded) i18n strategy, naming the aggregate and the property', () => {
      try {
        writeAndLoad([
          {
            isI18n: true,
            maxLength: 255,
            name: 'label',
            nullable: true,
            readOnly: true,
            type: 'varchar',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('user.module.yaml');
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('label');
        expect(message).to.include('isI18n');
        expect(message).to.include('readOnly');
      }
    });

    it('fails to load for the same isI18n + readOnly combination when "i18nStrategy" is explicitly "embedded"', () => {
      try {
        writeAndLoad(
          [
            {
              isI18n: true,
              maxLength: 255,
              name: 'label',
              nullable: true,
              readOnly: true,
              type: 'varchar',
            },
          ],
          { i18nStrategy: 'embedded' },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        expect((error as Error).message).to.include('label');
      }
    });

    // UNLIKE `isI18n` + `createOnly` (rejected unconditionally, whatever
    // `i18nStrategy`), `readOnly` DOES have a widening mechanism —
    // `readonly-payload-types.ts::getReadonlyProperties` filters only on
    // `isReadOnly`, with no `isI18n` exclusion — so under "table" the field is
    // correctly dropped from the public update-by-id input (`isAllowProperty`
    // falls through to the generic `readOnly && !allowReadonly` gate once
    // `i18nStrategy` is "table") but re-appears as an OPTIONAL member on the
    // internal `<Bc>Update<Mod>ByIdPayload` type the update-by-id SERVICE
    // actually destructures against. MEASURED (not deduced) by rendering both
    // that service template and the payload-types template for a
    // `table`-strategy fixture and typechecking the result with `tsc --strict`
    // — see `test/codegen/backend/i18n-readonly-table-typecheck.test.ts`,
    // which compiles clean AND includes a sensitivity control proving the
    // clean result isn't vacuous. So this combination loads fine under
    // "table" — no rejection needed there.
    it('loads FINE for the isI18n + readOnly combination when "i18nStrategy" is "table" — the update-by-id service payload type widens the field back in (measured in i18n-readonly-table-typecheck.test.ts)', () => {
      const result = writeAndLoad(
        [
          {
            isI18n: true,
            maxLength: 255,
            name: 'label',
            nullable: true,
            readOnly: true,
            type: 'varchar',
          },
        ],
        { i18nStrategy: 'table' },
      );

      expect(
        (result.aggregateProperties[0] as unknown as Record<string, unknown>).readOnly,
      ).to.equal(true);
      expect(
        (result.aggregateProperties[0] as unknown as Record<string, unknown>).isI18n,
      ).to.equal(true);
    });

    // Same YAML-1.1 truthy-string edge case as the isI18n + createOnly gate:
    // `isI18n` has no load-time type gate, so `isI18n: 'yes'` parses as the
    // STRING 'yes' (truthy to every downstream consumer, including this
    // rejection, which matches on truthiness for `isI18n` the same way).
    it('fails to load when "isI18n" is declared truthy via a YAML-1.1 "yes" string and "readOnly" is set', () => {
      try {
        writeAndLoad([
          {
            isI18n: 'yes',
            maxLength: 255,
            name: 'label',
            nullable: true,
            readOnly: true,
            type: 'varchar',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('label');
        expect(message).to.include('isI18n');
        expect(message).to.include('readOnly');
      }
    });

    it('is unaffected when isI18n and readOnly are declared on DIFFERENT properties', () => {
      const result = writeAndLoad([
        { isI18n: true, name: 'label', nullable: true, type: 'varchar' },
        { name: 'status', nullable: false, readOnly: true, type: 'varchar' },
      ]);

      expect((result.aggregateProperties[0] as unknown as Record<string, unknown>).isI18n).to.equal(true);
      expect((result.aggregateProperties[1] as unknown as Record<string, unknown>).readOnly).to.equal(true);
    });

    it('fails to load when a MANY-TO-MANY relationship property declares "createOnly", naming the aggregate and the property', () => {
      try {
        writeAndLoad([
          {
            createOnly: true,
            name: 'tags',
            nullable: false,
            relationship: {
              aggregateName: 'Tag',
              field: 'id',
              modulePath: 'common/tag',
              pivot: {
                aggregateName: 'IamUserTag',
                aggregateProperties: [
                  { name: 'id', type: 'id' },
                  { name: 'userId', type: 'id' },
                  { name: 'tagId', type: 'id' },
                ],
                boundedContextName: 'iam',
                moduleName: 'userTag',
                moduleNames: 'usersTag',
              },
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('tags');
        expect(message).to.include('relationship');
      }
    });

    it('loads fine when a MANY-TO-ONE FK property (type: "id" + relationship block) declares "createOnly" — it carries a scalar field-schema entry the flag attaches to', () => {
      const result = writeAndLoad(
        [
          {
            createOnly: true,
            length: 36,
            name: 'roleId',
            nullable: false,
            relationship: {
              aggregateName: 'Role',
              field: 'role',
              modulePath: 'iam/role',
              type: 'many-to-one',
            },
            type: 'id',
          },
        ],
        { excludedOperations: ['upsert'] },
      );

      expect(
        (result.aggregateProperties[0] as unknown as Record<string, unknown>).createOnly,
      ).to.equal(true);
    });

    it('fails to load when the PRIMARY KEY declares "createOnly", naming the aggregate and the property', () => {
      try {
        writeAndLoad([
          {
            createOnly: true,
            name: 'id',
            primaryKey: true,
            type: 'id',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('id');
        expect(message).to.include('primary key');
      }
    });

    it('fails to load when a PIVOT property declares "createOnly" on its own primary key', () => {
      try {
        writeAndLoad([
          {
            name: 'tags',
            relationship: {
              aggregateName: 'Tag',
              field: 'id',
              modulePath: 'common/tag',
              pivot: {
                aggregateName: 'IamUserTag',
                aggregateProperties: [
                  { createOnly: true, name: 'id', primaryKey: true, type: 'id' },
                  { name: 'userId', type: 'id' },
                  { name: 'tagId', type: 'id' },
                ],
                boundedContextName: 'iam',
                moduleName: 'userTag',
                moduleNames: 'usersTag',
              },
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('IamUserTag');
        expect(message).to.include('id');
        expect(message).to.include('primary key');
      }
    });

    it('loads fine when createOnly is declared on a plain scalar, non-primary-key property', () => {
      const result = writeAndLoad(
        [{ createOnly: true, maxLength: 36, name: 'code', nullable: false, type: 'varchar' }],
        { excludedOperations: ['upsert'] },
      );

      expect(
        (result.aggregateProperties[0] as unknown as Record<string, unknown>).createOnly,
      ).to.equal(true);
    });

    // `primaryKey` is a pre-existing key with no load-time type gate (round
    // 4's gate covers only createOnly/readOnly/readonly). A YAML-1.1 author
    // writing `primaryKey: yes` gets the STRING 'yes' from the `yaml`
    // package's 1.2 core schema, not the boolean `true`. The rejection above
    // used `=== true`, which that string fails, so the primary-key/createOnly
    // combination — non-compiling emitted TypeScript — silently loaded.
    // Truthiness matches what every downstream consumer already does.
    it('fails to load when the PRIMARY KEY is declared truthy via a YAML-1.1 "yes" string and "createOnly" is set', () => {
      try {
        writeAndLoad([
          {
            createOnly: true,
            name: 'id',
            primaryKey: 'yes',
            type: 'id',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('id');
        expect(message).to.include('primary key');
      }
    });

    // `buildFieldSchemaEntries` (property-mappers.ts) skips every
    // `autoIncrement` property before it ever reaches `makeScalarEntry` — the
    // only place that copies "createOnly" onto a field-schema entry — so the
    // flag would silently do nothing. Refuse it at load time instead, same
    // shape as the primaryKey gate above.
    it('fails to load when an "autoIncrement" property declares "createOnly", naming the aggregate and the property', () => {
      try {
        writeAndLoad([
          {
            autoIncrement: true,
            createOnly: true,
            name: 'rowId',
            type: 'bigint',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('rowId');
        expect(message).to.include('autoIncrement');
      }
    });

    // `autoIncrement` is a pre-existing key with no load-time type gate
    // (same reasoning as the primaryKey "yes" case above): a YAML-1.1 author
    // writing `autoIncrement: yes` gets the STRING 'yes', not the boolean
    // `true`. The rejection matches every downstream consumer (truthiness),
    // so the string still triggers it.
    it('fails to load when "autoIncrement" is declared truthy via a YAML-1.1 "yes" string and "createOnly" is set', () => {
      try {
        writeAndLoad([
          {
            autoIncrement: 'yes',
            createOnly: true,
            name: 'rowId',
            type: 'bigint',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include(validSchema.aggregateName);
        expect(message).to.include('rowId');
        expect(message).to.include('autoIncrement');
      }
    });

    // Reaches the rule through a pivot's OWN `aggregateProperties`, same
    // shape as the pivot primary-key case above. The pivot declares its own
    // `excludedOperations: ['upsert']` so the ONLY rule that can possibly
    // throw here is the autoIncrement one under test — without it, a broken
    // (missing) autoIncrement check would still throw on the
    // `createOnly` + `upsert`-exclusion rule instead, and a looser assertion
    // could mistake that for this rule passing by sheer rule order.
    it('fails to load when a PIVOT property declares "createOnly" on its own "autoIncrement" property', () => {
      try {
        writeAndLoad([
          {
            name: 'tags',
            relationship: {
              aggregateName: 'Tag',
              field: 'id',
              modulePath: 'common/tag',
              pivot: {
                aggregateName: 'IamUserTag',
                aggregateProperties: [
                  { name: 'id', primaryKey: true, type: 'id' },
                  { autoIncrement: true, createOnly: true, name: 'sort', type: 'bigint' },
                ],
                boundedContextName: 'iam',
                excludedOperations: ['upsert'],
                moduleName: 'userTag',
                moduleNames: 'usersTag',
              },
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ]);
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('IamUserTag');
        expect(message).to.include('sort');
        expect(message).to.include('autoIncrement');
      }
    });

    // A pivot never declares its own `i18nStrategy` (RelationshipPivot carries
    // no such field), so its properties are always rendered under the
    // embedded default downstream — the isI18n+readOnly rejection reaches a
    // pivot's own properties the same way, through this same recursion.
    it('fails to load when a PIVOT property declares BOTH "isI18n" and "readOnly", even when the owning module sets "i18nStrategy: table"', () => {
      try {
        writeAndLoad(
          [
            {
              name: 'tags',
              relationship: {
                aggregateName: 'Tag',
                field: 'id',
                modulePath: 'common/tag',
                pivot: {
                  aggregateName: 'IamUserTag',
                  aggregateProperties: [
                    { name: 'id', type: 'id' },
                    { name: 'userId', type: 'id' },
                    { name: 'tagId', type: 'id' },
                    {
                      isI18n: true,
                      maxLength: 255,
                      name: 'label',
                      nullable: true,
                      readOnly: true,
                      type: 'varchar',
                    },
                  ],
                  boundedContextName: 'iam',
                  moduleName: 'userTag',
                  moduleNames: 'usersTag',
                },
                type: 'many-to-many',
              },
              type: 'relationship',
            },
          ],
          { i18nStrategy: 'table' },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('label');
        expect(message).to.include('isI18n');
        expect(message).to.include('readOnly');
      }
    });

    // A pivot never declares its own `i18nStrategy` (RelationshipPivot carries
    // no such field), so its properties are always rendered under the
    // embedded default downstream — the rejection applies unconditionally to
    // a pivot property, through the same recursion used for readOnly/createOnly.
    it('fails to load when a PIVOT property declares BOTH "isI18n" and "createOnly", even when the owning module sets "i18nStrategy: table"', () => {
      try {
        writeAndLoad(
          [
            {
              name: 'tags',
              relationship: {
                aggregateName: 'Tag',
                field: 'id',
                modulePath: 'common/tag',
                pivot: {
                  aggregateName: 'IamUserTag',
                  aggregateProperties: [
                    { name: 'id', type: 'id' },
                    { name: 'userId', type: 'id' },
                    { name: 'tagId', type: 'id' },
                    {
                      createOnly: true,
                      isI18n: true,
                      maxLength: 255,
                      name: 'label',
                      nullable: true,
                      type: 'varchar',
                    },
                  ],
                  boundedContextName: 'iam',
                  excludedOperations: ['upsert'],
                  moduleName: 'userTag',
                  moduleNames: 'usersTag',
                },
                type: 'many-to-many',
              },
              type: 'relationship',
            },
          ],
          { i18nStrategy: 'table' },
        );
        expect.fail('expected writeAndLoad to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('label');
        expect(message).to.include('isI18n');
        expect(message).to.include('createOnly');
      }
    });
  });

  describe('hasMcp flag (module level)', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-mcp-${Date.now()}-${Math.random()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function writeAndLoad(overrides: Record<string, unknown> = {}): ModuleDefinitionSchema {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({
          ...validSchema,
          ...overrides,
          aggregateProperties: [{ maxLength: 64, name: 'name', nullable: false, type: 'varchar' }],
        }),
        'utf8',
      );
      return loadSchema('iam', 'user', tempDir);
    }

    it('reads a module that does not declare the flag as not exposed', () => {
      expect(writeAndLoad().hasMcp).to.not.equal(true);
    });

    it('loads a module-level hasMcp true and false', () => {
      expect(writeAndLoad({ hasMcp: true }).hasMcp).to.equal(true);
      expect(writeAndLoad({ hasMcp: false }).hasMcp).to.equal(false);
    });

    it('fails the load naming the module and the flag when hasMcp is not a literal boolean', () => {
      let message = '';
      try {
        writeAndLoad({ hasMcp: 'yes' });
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.include('hasMcp');
      expect(message).to.include('iam/user');
    });
  });

  describe('hasAssistant flag (module and property)', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-${Date.now()}-${Math.random()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function writeAndLoad(
      properties: unknown[],
      overrides: Record<string, unknown> = {},
    ): ModuleDefinitionSchema {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'user.module.yaml'),
        YAML.stringify({ ...validSchema, ...overrides, aggregateProperties: properties }),
        'utf8',
      );
      return loadSchema('iam', 'user', tempDir);
    }

    function loadError(properties: unknown[], overrides: Record<string, unknown> = {}): string {
      try {
        writeAndLoad(properties, overrides);
      } catch (error) {
        return (error as Error).message;
      }

      return expect.fail('expected the load to fail');
    }

    const priority = { enumOptions: ['low', 'high'], name: 'priority', nullable: false, type: 'enum' };

    it('loads a module that does not declare the flag, which reads as not enabled', () => {
      const result = writeAndLoad([priority]);

      expect(result.hasAssistant).to.not.equal(true);
    });

    it('loads a module-level hasAssistant true and false', () => {
      expect(writeAndLoad([priority], { hasAssistant: true }).hasAssistant).to.equal(true);
      expect(writeAndLoad([priority], { hasAssistant: false }).hasAssistant).to.equal(false);
    });

    it('loads a property-level hasAssistant true and false', () => {
      const result = writeAndLoad([
        { ...priority, hasAssistant: false },
        { hasAssistant: true, name: 'urgent', nullable: false, type: 'boolean' },
      ]);

      expect(result.aggregateProperties[0].hasAssistant).to.equal(false);
      expect(result.aggregateProperties[1].hasAssistant).to.equal(true);
    });

    it('fails the load naming the module when the module flag is not a literal boolean', () => {
      const message = loadError([priority], { hasAssistant: 'yes' });

      expect(message).to.include('hasAssistant');
      expect(message).to.include('iam/user');
    });

    it('fails the load naming module and property when a property flag is not a literal boolean', () => {
      const message = loadError([{ ...priority, hasAssistant: 'no' }]);

      expect(message).to.include('hasAssistant');
      expect(message).to.include('iam/user.priority');
    });
  });

  describe('front.displayField relation path placeholders', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `aurora-schema-display-field-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    const relationship = (type: string, extra: Record<string, unknown> = {}) => ({
      aggregateName: 'IamTenant',
      avoidConstraint: false,
      modulePath: 'iam/tenant',
      type,
      ...extra,
    });

    const baseProperties = [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { name: 'tin', nullable: false, type: 'varchar' },
    ];

    function load(
      displayField: string,
      properties: unknown[],
      extra: Record<string, unknown> = {},
    ): ModuleDefinitionSchema {
      const schemaDir = join(tempDir, 'blueprint', 'iam');
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(
        join(schemaDir, 'partner.module.yaml'),
        YAML.stringify({
          ...validSchema,
          aggregateName: 'IamPartner',
          aggregateProperties: [...baseProperties, ...properties],
          front: { displayField },
          moduleName: 'partner',
          moduleNames: 'partners',
          ...extra,
        }),
        'utf8',
      );
      return loadSchema('iam', 'partner', tempDir);
    }

    const tenantFk = (extra: Record<string, unknown> = {}) => ({
      name: 'tenantId',
      relationship: relationship('many-to-one', { field: 'tenant', ...extra }),
      type: 'id',
    });

    const expectFailure = (fn: () => unknown, ...fragments: string[]) => {
      let message = '';
      try {
        fn();
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message, 'the load must fail').to.not.equal('');
      for (const fragment of fragments) expect(message).to.include(fragment);
    };

    it('fails on an unknown relation, naming module, template and placeholder', () => {
      expectFailure(
        () => load('{vendor.name} ({tin})', [tenantFk()]),
        'iam/partner',
        '{vendor.name} ({tin})',
        '{vendor.name}',
      );
    });

    it('fails on a to-many relation, stating that a label path must cross a to-one relation', () => {
      const contacts = {
        name: 'contacts',
        relationship: relationship('one-to-many', { field: '' }),
        type: 'relationship',
      };

      expectFailure(
        () => load('{contacts.email} ({tin})', [contacts]),
        'iam/partner',
        '{contacts.email}',
        'to-one',
      );
    });

    it('fails on a relation path without a flat placeholder', () => {
      expectFailure(
        () => load('{tenant.name}', [tenantFk()]),
        'iam/partner',
        '{tenant.name}',
        'flat placeholder',
      );
    });

    it('fails on a tenant-scoped module whose relation is not traversableInTenantScope', () => {
      expectFailure(
        () => load('{tenant.name} ({tin})', [tenantFk()], { hasTenant: true }),
        'iam/partner',
        '{tenant.name}',
        'traversableInTenantScope: true',
      );
    });

    it('loads a many-to-one relation declared with field', () => {
      expect(load('{tenant.name} ({tin})', [tenantFk()]).front?.displayField).to.equal(
        '{tenant.name} ({tin})',
      );
    });

    it('loads a one-to-one relation on its FK side (named by field)', () => {
      const fk = {
        name: 'tenantId',
        relationship: relationship('one-to-one', { field: 'tenant' }),
        type: 'id',
      };

      expect(() => load('{tenant.name} ({tin})', [fk])).to.not.throw();
    });

    it('loads a one-to-one relation on its navigation side (named by the property)', () => {
      const navigation = {
        name: 'tenant',
        relationship: relationship('one-to-one', { field: '' }),
        type: 'relationship',
      };

      expect(() => load('{tenant.name} ({tin})', [navigation])).to.not.throw();
    });

    it('loads a traversable relation on a tenant-scoped module', () => {
      expect(() =>
        load('{tenant.name} ({tin})', [tenantFk({ traversableInTenantScope: true })], {
          hasTenant: true,
        }),
      ).to.not.throw();
    });

    it('loads a relation without the flag on a module without tenant scope', () => {
      expect(() => load('{tenant.name} ({tin})', [tenantFk()], { hasTenant: false })).to.not.throw();
    });

    it('ignores flat templates, identifier shape and literal braces', () => {
      expect(() => load('{tin} - {id}', [])).to.not.throw();
      expect(() => load('tin', [])).to.not.throw();
      expect(() => load('{a.b.c} {tin}', [])).to.not.throw();
    });
  });
});
