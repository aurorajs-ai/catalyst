import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.ts';

import {
  constructorInjectorManager,
  importManager,
  indexesManager,
  returnTypeManager,
  variablesInjectorManager,
} from '../../../src/generator/utils/code-gen.ts';

describe('code-gen', () => {
  describe('importManager', () => {
    it('generates a single import statement', () => {
      const result = importManager({
        imports: [
          { items: ['Controller'], path: '@nestjs/common' },
        ],
      });
      expect(result).to.contain("import { Controller } from '@nestjs/common';");
    });

    it('generates multiple imports sorted by path', () => {
      const result = importManager({
        imports: [
          { items: ['Body', 'Controller'], path: '@nestjs/common' },
          { items: ['ApiTags'], path: '@nestjs/swagger' },
        ],
      });
      expect(result).to.contain("import { Body, Controller } from '@nestjs/common';");
      expect(result).to.contain("import { ApiTags } from '@nestjs/swagger';");
      const commonIdx = result.indexOf('@nestjs/common');
      const swaggerIdx = result.indexOf('@nestjs/swagger');
      expect(commonIdx).to.be.lessThan(swaggerIdx);
    });

    it('deduplicates items from the same path', () => {
      const result = importManager({
        imports: [
          { items: ['Controller'], path: '@nestjs/common' },
          { items: ['Controller', 'Get'], path: '@nestjs/common' },
        ],
      });
      expect(result).to.contain("import { Controller, Get } from '@nestjs/common';");
      const controllerCount = (result.match(/Controller/g) ?? []).length;
      expect(controllerCount).to.equal(1);
    });

    it('sorts imported classes alphabetically', () => {
      const result = importManager({
        imports: [
          { items: ['Get', 'Body', 'Controller'], path: '@nestjs/common' },
        ],
      });
      expect(result).to.contain('import { Body, Controller, Get }');
    });

    it('uses export command type', () => {
      const result = importManager({
        commandType: 'export',
        imports: [
          { items: ['Foo'], path: './foo' },
        ],
      });
      expect(result).to.contain("export { Foo } from './foo';");
    });

    it('handles oneRowByItem format', () => {
      const result = importManager({
        imports: [
          { items: ['Body', 'Controller'], oneRowByItem: true, path: '@nestjs/common' },
        ],
      });
      expect(result).to.contain('import {\n');
      expect(result).to.contain('    Body,\n');
      expect(result).to.contain('    Controller,\n');
      expect(result).to.contain("} from '@nestjs/common';");
    });

    it('handles defaultImport', () => {
      const result = importManager({
        imports: [
          { defaultImport: true, items: 'React', path: 'react' },
        ],
      });
      expect(result).to.contain("import React from 'react';");
    });

    it('emits an explicit ESM specifier verbatim, appending no suffix (golden rule 1: the template declares, importManager never infers)', () => {
      const result = importManager({
        imports: [
          { items: ['IamTagRepository'], path: '@app/iam/tag/domain/ports/index.js' },
        ],
      });
      expect(result).to.contain(
        "import { IamTagRepository } from '@app/iam/tag/domain/ports/index.js';",
      );
    });

    it('groups, deduplicates and sorts two statements whose paths differ only in suffix, rewriting neither suffix', () => {
      const result = importManager({
        imports: [
          { items: ['IamTagRepository'], path: '@app/iam/tag/domain/ports/iam-tag.repository.js' },
          { items: ['IamTag'], path: '@app/iam/tag/domain/index.js' },
        ],
      });
      // Two distinct paths differing only in their suffix (file vs barrel) must
      // stay two distinct import statements — never collapsed or resuffixed.
      expect(result).to.contain(
        "import { IamTag } from '@app/iam/tag/domain/index.js';",
      );
      expect(result).to.contain(
        "import { IamTagRepository } from '@app/iam/tag/domain/ports/iam-tag.repository.js';",
      );
      // The barrel path sorts before the file path (shorter string, same prefix).
      const barrelIdx = result.indexOf('@app/iam/tag/domain/index.js');
      const fileIdx = result.indexOf('@app/iam/tag/domain/ports/iam-tag.repository.js');
      expect(barrelIdx).to.be.lessThan(fileIdx);
    });
  });

  describe('constructorInjectorManager', () => {
    it('generates a single injection', () => {
      const result = constructorInjectorManager({
        injections: [
          { className: 'UserService', scope: 'private', variableName: 'userService' },
        ],
      });
      expect(result).to.contain('private readonly userService: UserService,');
    });

    it('deduplicates by variableName', () => {
      const result = constructorInjectorManager({
        injections: [
          { className: 'UserService', scope: 'private', variableName: 'userService' },
          { className: 'UserService', scope: 'private', variableName: 'userService' },
        ],
      });
      const count = (result.match(/userService/g) ?? []).length;
      expect(count).to.equal(1);
    });

    it('sorts injections by variableName', () => {
      const result = constructorInjectorManager({
        injections: [
          { className: 'UserService', scope: 'private', variableName: 'userService' },
          { className: 'AuthService', scope: 'private', variableName: 'authService' },
        ],
      });
      const authIdx = result.indexOf('authService');
      const userIdx = result.indexOf('userService');
      expect(authIdx).to.be.lessThan(userIdx);
    });

    it('respects custom tabulations', () => {
      const result = constructorInjectorManager({
        injections: [
          { className: 'UserService', scope: 'private', variableName: 'userService' },
        ],
        nTabulations: 3,
      });
      expect(result).to.contain('            private readonly userService: UserService,');
    });

    it('omits readonly when set to false', () => {
      const result = constructorInjectorManager({
        injections: [
          { className: 'UserService', readonly: false, scope: 'private', variableName: 'userService' },
        ],
      });
      expect(result).to.contain('private userService: UserService,');
      expect(result).to.not.contain('readonly');
    });
  });

  describe('returnTypeManager', () => {
    it('generates a single return type', () => {
      const result = returnTypeManager({
        returnTypes: [
          { className: 'UserService', variableName: 'userService' },
        ],
      });
      expect(result).to.contain('userService: UserService;');
    });

    it('deduplicates by variableName', () => {
      const result = returnTypeManager({
        returnTypes: [
          { className: 'UserService', variableName: 'userService' },
          { className: 'UserService', variableName: 'userService' },
        ],
      });
      const count = (result.match(/userService/g) ?? []).length;
      expect(count).to.equal(1);
    });

    it('sorts return types', () => {
      const result = returnTypeManager({
        returnTypes: [
          { className: 'UserService', variableName: 'userService' },
          { className: 'AuthService', variableName: 'authService' },
        ],
      });
      const authIdx = result.indexOf('authService');
      const userIdx = result.indexOf('userService');
      expect(authIdx).to.be.lessThan(userIdx);
    });
  });

  describe('indexesManager (Drizzle index()/uniqueIndex() successor — tasks.md §4)', () => {
    it('generates a Drizzle index() call qualified with the table name for a property with index', () => {
      const props: Property[] = [
        { index: 'index', name: 'email', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props, tableName: 'iam_user' });
      expect(result).to.equal("index('iam_user_email').on(table.email)");
    });

    it('generates a Drizzle uniqueIndex() call qualified with the table name for a unique index', () => {
      const props: Property[] = [
        { index: 'unique', name: 'email', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props, tableName: 'iam_user' });
      expect(result).to.equal("uniqueIndex('iam_user_email').on(table.email)");
    });

    it('generates a composite index over multiple columns from indexFields, qualified with the table name', () => {
      const props: Property[] = [
        { index: 'index', indexFields: ['firstName', 'lastName'], name: 'fullName', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props, tableName: 'iam_user' });
      // the default index name is `<table>_<field(s) snake_cased>`; the .on()
      // accessors stay camelCase (JS property access into the pgTable object).
      expect(result).to.equal(
        "index('iam_user_first_name_last_name').on(table.firstName, table.lastName)",
      );
    });

    it('uses indexName (snake_cased) as the Drizzle index name verbatim when specified, ignoring tableName', () => {
      const props: Property[] = [
        { index: 'index', indexName: 'idxEmail', name: 'email', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props, tableName: 'iam_user' });
      expect(result).to.equal("index('idx_email').on(table.email)");
    });

    it('emits .using(...) when indexUsing is specified, name still qualified with the table name', () => {
      const props: Property[] = [
        { index: 'index', indexUsing: 'GIN', name: 'data', type: 'jsonb' },
      ];
      const result = indexesManager({ indexProperties: props, tableName: 'iam_user' });
      expect(result).to.equal("index('iam_user_data').using('GIN', table.data)");
    });

    it('joins multiple index entries with a comma + newline', () => {
      const props: Property[] = [
        { index: 'unique', name: 'email', type: 'varchar' },
        { index: 'index', name: 'status', type: 'enum' },
      ];
      const result = indexesManager({ indexProperties: props, tableName: 'iam_user' });
      expect(result).to.equal(
        "uniqueIndex('iam_user_email').on(table.email),\nindex('iam_user_status').on(table.status)",
      );
    });

    it('emits no Sequelize @Table indexes: array shape (no fields:/unique: keys)', () => {
      const props: Property[] = [{ index: 'unique', name: 'email', type: 'varchar' }];
      const result = indexesManager({ indexProperties: props, tableName: 'iam_user' });
      expect(result).to.not.match(/fields:\s*\[/);
      expect(result).to.not.match(/unique:\s*(true|false)/);
    });

    it('qualifies default names with the table name to avoid cross-table collisions (regression: 4x row_id_key across BCs)', () => {
      const props: Property[] = [{ index: 'unique', name: 'rowId', type: 'bigint' }];
      const iamResult = indexesManager({ indexProperties: props, tableName: 'iam_tag_custom_field_value' });
      const hubResult = indexesManager({ indexProperties: props, tableName: 'hub_app_custom_field_value' });
      expect(iamResult).to.equal("uniqueIndex('iam_tag_custom_field_value_row_id').on(table.rowId)");
      expect(hubResult).to.equal("uniqueIndex('hub_app_custom_field_value_row_id').on(table.rowId)");
      expect(iamResult).to.not.equal(hubResult);
    });

    describe('parity with hand-fixed names in the consumer project (drift guard)', () => {
      it('tools_custom_field_group_row_id (single-field unique index — the consumer YAML declares index: unique)', () => {
        // Parity with blueprint/tools/custom-field-group.module.yaml (rowId is
        // index: unique) and the committed schema, which emits uniqueIndex(...).
        // The guard must pin the NAME and the unique-vs-plain SEMANTICS.
        const props: Property[] = [{ index: 'unique', name: 'rowId', type: 'bigint' }];
        const result = indexesManager({ indexProperties: props, tableName: 'tools_custom_field_group' });
        expect(result).to.equal("uniqueIndex('tools_custom_field_group_row_id').on(table.rowId)");
      });

      it('tools_custom_field_option_definition_id_code (composite unique, declaration order preserved)', () => {
        const props: Property[] = [
          { index: 'unique', indexFields: ['definitionId', 'code'], name: 'definitionIdCodeUnique', type: 'id' },
        ];
        const result = indexesManager({ indexProperties: props, tableName: 'tools_custom_field_option' });
        expect(result).to.equal(
          "uniqueIndex('tools_custom_field_option_definition_id_code').on(table.definitionId, table.code)",
        );
      });

      it('iam_tag_custom_field_value_tag_id_definition_id (composite unique, satellite value table)', () => {
        const props: Property[] = [
          { index: 'unique', indexFields: ['tagId', 'definitionId'], name: 'tagIdDefinitionIdUnique', type: 'id' },
        ];
        const result = indexesManager({ indexProperties: props, tableName: 'iam_tag_custom_field_value' });
        expect(result).to.equal(
          "uniqueIndex('iam_tag_custom_field_value_tag_id_definition_id').on(table.tagId, table.definitionId)",
        );
      });
    });

    describe('Postgres 63-char identifier limit — deterministic shortening (owner decision, T-163 addendum)', () => {
      // A resolved name of EXACTLY 63 chars (the boundary) must pass through
      // byte-identical — shortenIdentifier is a strict no-op at and below the
      // limit, never touching the vast majority of names that already fit.
      it('leaves an explicit indexName of exactly 63 chars untouched (boundary, no shortening)', () => {
        const exactly63 = 'x'.repeat(63);
        expect(exactly63.length).to.equal(63);
        const props: Property[] = [
          { index: 'index', indexName: exactly63, name: 'email', type: 'varchar' },
        ];
        const result = indexesManager({ indexProperties: props, tableName: 'iam_user' });
        expect(result).to.equal(`index('${exactly63}').on(table.email)`);
      });

      it('emits no warning at all — the YAML knob and the console.warn escape hatch are both gone', () => {
        const originalWarn = console.warn;
        const warnings: unknown[][] = [];
        console.warn = (...args: unknown[]) => warnings.push(args);

        try {
          indexesManager({
            indexProperties: [{ index: 'index', name: 'veryLongPropertyName', type: 'varchar' }],
            tableName: 'tools_custom_field_group_extended_configuration_definitions',
          });
        } finally {
          console.warn = originalWarn;
        }

        expect(warnings).to.have.lengthOf(0);
      });

      it('shortens a qualified default name over 63 chars to <readable 52-char prefix>_<10-hex-char sha256 of the FULL name>', () => {
        const props: Property[] = [
          { index: 'index', name: 'veryLongPropertyName', type: 'varchar' },
        ];
        const result = indexesManager({
          indexProperties: props,
          tableName: 'tools_custom_field_group_extended_configuration_definitions',
        });

        // Full pre-shortening name: 'tools_custom_field_group_extended_configuration_definitions_very_long_property_name' (83 chars).
        // Independently computed (node crypto, not this codebase's own function):
        //   sha256('tools_custom_field_group_extended_configuration_definitions_very_long_property_name')
        //     .slice(0, 10) === 'c062e6f011'
        const expectedName =
          'tools_custom_field_group_extended_configuration_defi_c062e6f011';
        expect(expectedName.length).to.equal(63);
        expect(result).to.equal(`index('${expectedName}').on(table.veryLongPropertyName)`);
      });

      it('shortens an EXPLICIT indexName over 63 chars the same way, still no warning', () => {
        const explicitName = `custom_${'x'.repeat(70)}`; // 77 chars
        const props: Property[] = [
          { index: 'index', indexName: explicitName, name: 'email', type: 'varchar' },
        ];
        const originalWarn = console.warn;
        const warnings: unknown[][] = [];
        console.warn = (...args: unknown[]) => warnings.push(args);

        let result: string;
        try {
          result = indexesManager({ indexProperties: props, tableName: 'iam_user' });
        } finally {
          console.warn = originalWarn;
        }

        // Independently computed: sha256('custom_' + 'x'.repeat(70)).slice(0, 10) === '766bffa53d'
        const expectedName =
          'custom_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx_766bffa53d';
        expect(expectedName.length).to.equal(63);
        expect(result).to.equal(`index('${expectedName}').on(table.email)`);
        expect(warnings).to.have.lengthOf(0);
      });

      it('is deterministic: shortening the same full name twice yields the same result', () => {
        const props: Property[] = [
          { index: 'index', name: 'veryLongPropertyName', type: 'varchar' },
        ];
        const tableName = 'tools_custom_field_group_extended_configuration_definitions';
        const first = indexesManager({ indexProperties: props, tableName });
        const second = indexesManager({ indexProperties: props, tableName });
        expect(first).to.equal(second);
      });

      // Owner addendum: plain slice(0, 63) truncation made two full names that
      // share their first 63 characters and differ only past that point
      // collapse onto the SAME truncated string — the exact incident this
      // fix replaces. Hashing the FULL name (never the truncated prefix)
      // must keep them apart.
      it('shortens two full names sharing the same first 63 chars (differing only past position 63) to two DIFFERENT names, both ≤ 63', () => {
        const longTableName = 'tools_custom_field_group_extended_configuration_definitions';
        const propsA: Property[] = [
          { index: 'index', name: 'veryLongPropertyNameA', type: 'varchar' },
        ];
        const propsB: Property[] = [
          { index: 'index', name: 'veryLongPropertyNameB', type: 'varchar' },
        ];

        // Sanity on the fixture: both full (pre-shortening) names really do
        // share their first 63 characters — this is the exact scenario a
        // naive slice(0, 63) collapses.
        const fullA = `${longTableName}_very_long_property_name_a`;
        const fullB = `${longTableName}_very_long_property_name_b`;
        expect(fullA.length).to.be.greaterThan(63);
        expect(fullA.slice(0, 63)).to.equal(fullB.slice(0, 63));

        const resultA = indexesManager({ indexProperties: propsA, tableName: longTableName });
        const resultB = indexesManager({ indexProperties: propsB, tableName: longTableName });

        // Independently computed: sha256(fullA).slice(0,10) === '8eb2cc84a1', sha256(fullB).slice(0,10) === '4b8d52b6c1'
        expect(resultA).to.equal(
          "index('tools_custom_field_group_extended_configuration_defi_8eb2cc84a1').on(table.veryLongPropertyNameA)",
        );
        expect(resultB).to.equal(
          "index('tools_custom_field_group_extended_configuration_defi_4b8d52b6c1').on(table.veryLongPropertyNameB)",
        );
        expect(resultA).to.not.equal(resultB);

        // Extracted names stay within the Postgres limit.
        const nameA = resultA.match(/index\('([^']+)'\)/)![1];
        const nameB = resultB.match(/index\('([^']+)'\)/)![1];
        expect(nameA.length).to.be.at.most(63);
        expect(nameB.length).to.be.at.most(63);
      });

      it('still throws a generation error in the astronomically unlikely case two DIFFERENT shortened names collide (explicit indexName)', () => {
        // Force an actual collision by giving two properties the SAME
        // over-limit explicit indexName — shortenIdentifier is deterministic,
        // so identical full input always produces identical output; this is
        // the one collision case that must still be guarded.
        const explicitName = `custom_${'x'.repeat(70)}`;
        const props: Property[] = [
          { index: 'unique', indexName: explicitName, name: 'email', type: 'varchar' },
          { index: 'index', indexName: explicitName, name: 'status', type: 'enum' },
        ];
        expect(() => indexesManager({ indexProperties: props, tableName: 'iam_user' })).to.throw(
          /duplicate/i,
        );
      });
    });

    describe('duplicate-name guard (fail at generate, not at CREATE INDEX)', () => {
      it('throws for two properties declaring the same explicit indexName, listing the real causes without assuming truncation', () => {
        const props: Property[] = [
          { index: 'unique', indexName: 'duplicateName', name: 'email', type: 'varchar' },
          { index: 'index', indexName: 'duplicateName', name: 'status', type: 'enum' },
        ];
        expect(() => indexesManager({ indexProperties: props, tableName: 'iam_user' })).to.throw(
          Error,
          /Duplicate Drizzle index name 'duplicate_name' on table 'iam_user'/,
        );

        try {
          indexesManager({ indexProperties: props, tableName: 'iam_user' });
          expect.fail('expected indexesManager to throw');
        } catch (error) {
          const { message } = error as Error;
          // The message must enumerate the real causes — collision is no
          // longer plausibly a truncation artifact, since shortening now
          // hashes the FULL name.
          expect(message).to.match(/same field set indexed twice/i);
          expect(message).to.match(/same explicit 'indexName'/i);
          expect(message).to.not.match(/truncation/i);
        }
      });
    });
  });

  describe('variablesInjectorManager', () => {
    it('generates inject() call', () => {
      const result = variablesInjectorManager({
        injections: [
          { className: 'UserService', variableName: 'userService' },
        ],
      });
      expect(result).to.contain('const userService = inject(UserService);');
    });

    it('deduplicates by variableName', () => {
      const result = variablesInjectorManager({
        injections: [
          { className: 'UserService', variableName: 'userService' },
          { className: 'UserService', variableName: 'userService' },
        ],
      });
      const count = (result.match(/userService/g) ?? []).length;
      expect(count).to.equal(1);
    });
  });
});
