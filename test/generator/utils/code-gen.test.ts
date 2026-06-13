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

  describe('indexesManager', () => {
    it('generates index for a property with index', () => {
      const props: Property[] = [
        { index: 'index', name: 'email', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.contain("fields: ['email']");
      expect(result).to.contain('unique: false');
    });

    it('generates unique index', () => {
      const props: Property[] = [
        { index: 'unique', name: 'email', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.contain('unique: true');
    });

    it('generates composite index with indexFields', () => {
      const props: Property[] = [
        { index: 'index', indexFields: ['firstName', 'lastName'], name: 'fullName', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props });
      // indexesManager snake-cases field names (DB column convention).
      expect(result).to.contain("'first_name', 'last_name'");
    });

    it('includes indexName when specified', () => {
      const props: Property[] = [
        { index: 'index', indexName: 'idx_email', name: 'email', type: 'varchar' },
      ];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.contain("name: 'idx_email'");
    });

    it('includes indexUsing when specified', () => {
      const props: Property[] = [
        { index: 'index', indexUsing: 'GIN', name: 'data', type: 'jsonb' },
      ];
      const result = indexesManager({ indexProperties: props });
      expect(result).to.contain("using: 'GIN'");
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
