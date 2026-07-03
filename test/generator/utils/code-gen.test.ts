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
    it('generates a Drizzle index() call for a property with index', () => {
      const props: Property[] = [
        { index: 'index', name: 'email', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.equal("index('email_idx').on(table.email)");
    });

    it('generates a Drizzle uniqueIndex() call for a unique index', () => {
      const props: Property[] = [
        { index: 'unique', name: 'email', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.equal("uniqueIndex('email_key').on(table.email)");
    });

    it('generates a composite index over multiple columns from indexFields', () => {
      const props: Property[] = [
        { index: 'index', indexFields: ['firstName', 'lastName'], name: 'fullName', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props });
      // the default index name snake-cases the field list; the .on() accessors
      // stay camelCase (JS property access into the pgTable object).
      expect(result).to.equal(
        "index('first_name_last_name_idx').on(table.firstName, table.lastName)",
      );
    });

    it('uses indexName (snake_cased) as the Drizzle index name when specified', () => {
      const props: Property[] = [
        { index: 'index', indexName: 'idxEmail', name: 'email', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.equal("index('idx_email').on(table.email)");
    });

    it('emits .using(...) when indexUsing is specified', () => {
      const props: Property[] = [
        { index: 'index', indexUsing: 'GIN', name: 'data', type: 'jsonb' },
      ];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.equal("index('data_idx').using('GIN', table.data)");
    });

    it('joins multiple index entries with a comma + newline', () => {
      const props: Property[] = [
        { index: 'unique', name: 'email', type: 'varchar' },
        { index: 'index', name: 'status', type: 'enum' },
      ];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.equal(
        "uniqueIndex('email_key').on(table.email),\nindex('status_idx').on(table.status)",
      );
    });

    it('emits no Sequelize @Table indexes: array shape (no fields:/unique: keys)', () => {
      const props: Property[] = [{ index: 'unique', name: 'email', type: 'varchar' }];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.not.match(/fields:\s*\[/);
      expect(result).to.not.match(/unique:\s*(true|false)/);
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
