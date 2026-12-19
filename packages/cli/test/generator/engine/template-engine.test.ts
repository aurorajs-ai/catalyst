import { expect } from 'chai';
import fs from 'node:fs';

import {
  getBaseTemplatesDir,
  getTemplatesDir,
  renderString,
} from '../../../src/generator/engine/template-engine.ts';

describe('template-engine', () => {
  describe('renderString', () => {
    it('renders a simple template', () => {
      const result = renderString('Hello <%= it.name %>', { name: 'World' });
      expect(result).to.equal('Hello World');
    });

    it('renders with multiple variables', () => {
      const result = renderString(
        '<%= it.greeting %>, <%= it.target %>!',
        { greeting: 'Hi', target: 'Tester' },
      );
      expect(result).to.equal('Hi, Tester!');
    });

    it('provides access to fmt string utils', () => {
      const result = renderString(
        '<%= it.fmt.toPascalCase("hello-world") %>',
        {},
      );
      expect(result).to.equal('HelloWorld');
    });

    it('provides access to fmt.toKebabCase', () => {
      const result = renderString(
        '<%= it.fmt.toKebabCase("MyApp") %>',
        {},
      );
      expect(result).to.equal('my-app');
    });

    it('provides access to fmt.toCamelCase', () => {
      const result = renderString(
        '<%= it.fmt.toCamelCase("my-app") %>',
        {},
      );
      expect(result).to.equal('myApp');
    });

    it('provides access to filters namespace', () => {
      const result = renderString(
        '<%= typeof it.filters.hasEnumProperties %>',
        {},
      );
      expect(result).to.equal('function');
    });

    it('provides access to gen namespace', () => {
      const result = renderString(
        '<%= typeof it.gen.importManager %>',
        {},
      );
      expect(result).to.equal('function');
    });

    it('provides access to predicates namespace', () => {
      const result = renderString(
        '<%= typeof it.predicates.isRelationship %>',
        {},
      );
      expect(result).to.equal('function');
    });

    it('provides access to config namespace', () => {
      const result = renderString(
        '<%= it.config.APP_CONTAINER %>',
        {},
      );
      expect(result).to.equal('@app');
    });

    it('provides access to mock namespace', () => {
      const result = renderString(
        '<%= typeof it.mock.mocker %>',
        {},
      );
      expect(result).to.equal('function');
    });

    it('handles conditional logic', () => {
      const result = renderString(
        '<% if (it.show) { %>visible<% } else { %>hidden<% } %>',
        { show: true },
      );
      expect(result).to.equal('visible');
    });
  });

  describe('getTemplatesDir', () => {
    it('returns a path that exists', () => {
      const dir = getTemplatesDir();
      expect(fs.existsSync(dir)).to.be.true;
    });

    it('ends with templates/codegen', () => {
      const dir = getTemplatesDir();
      expect(dir).to.match(/templates[/\\]codegen$/);
    });
  });

  describe('getBaseTemplatesDir', () => {
    it('returns parent of codegen dir', () => {
      const baseDir = getBaseTemplatesDir();
      const codegenDir = getTemplatesDir();
      expect(codegenDir).to.contain(baseDir);
    });

    it('returns a path that exists', () => {
      const dir = getBaseTemplatesDir();
      expect(fs.existsSync(dir)).to.be.true;
    });
  });
});
