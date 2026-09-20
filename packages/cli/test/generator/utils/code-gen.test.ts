import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.js';

import {
  constructorInjectorManager,
  importManager,
  indexesManager,
  returnTypeManager,
  variablesInjectorManager,
} from '../../../src/generator/utils/code-gen.js';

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
        // Parity with cliter/tools/custom-field-group.aurora.yaml (rowId is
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

    describe('Postgres 63-char identifier limit', () => {
      it('truncates a qualified name deterministically to 63 chars and warns', () => {
        const props: Property[] = [
          { index: 'index', name: 'veryLongPropertyName', type: 'varchar' },
        ];
        const originalWarn = console.warn;
        const warnings: unknown[][] = [];
        console.warn = (...args: unknown[]) => warnings.push(args);

        let result: string;
        try {
          result = indexesManager({
            indexProperties: props,
            tableName: 'tools_custom_field_group_extended_configuration_definitions',
          });
        } finally {
          console.warn = originalWarn;
        }

        const expectedTruncatedName =
          'tools_custom_field_group_extended_configuration_definitions_ver';
        expect(expectedTruncatedName.length).to.equal(63);
        expect(result).to.equal(
          `index('${expectedTruncatedName}').on(table.veryLongPropertyName)`,
        );
        expect(warnings).to.have.lengthOf(1);
        expect(String(warnings[0][0])).to.match(/exceeds/i);
        expect(String(warnings[0][0])).to.match(/indexName/);
      });

      it('truncates an EXPLICIT indexName over 63 chars deterministically and warns recommending to shorten it', () => {
        const explicitName = `custom_${'x'.repeat(70)}`;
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

        const expectedTruncatedName = explicitName.slice(0, 63);
        expect(expectedTruncatedName.length).to.equal(63);
        expect(result).to.equal(`index('${expectedTruncatedName}').on(table.email)`);
        expect(warnings).to.have.lengthOf(1);
        expect(String(warnings[0][0])).to.match(/exceeds/i);
        expect(String(warnings[0][0])).to.match(/indexName/);
      });

      it('throws a generation error when truncation collapses two index names to the same value on the same table', () => {
        const longTableName = 'tools_custom_field_group_extended_configuration_definitions';
        const props: Property[] = [
          { index: 'index', name: 'veryLongPropertyNameA', type: 'varchar' },
          { index: 'index', name: 'veryLongPropertyNameB', type: 'varchar' },
        ];
        const originalWarn = console.warn;
        console.warn = () => {};
        try {
          expect(() => indexesManager({ indexProperties: props, tableName: longTableName })).to.throw(
            /duplicate/i,
          );
        } finally {
          console.warn = originalWarn;
        }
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
          // The message must enumerate the real causes — not assume truncation.
          expect(message).to.match(/same field set indexed twice/i);
          expect(message).to.match(/same explicit 'indexName'/i);
          expect(message).to.match(/truncation/i);
          expect(message).to.not.match(/likely truncation/i);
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
