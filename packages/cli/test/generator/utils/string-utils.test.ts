import { expect } from 'chai';

import {
  first,
  last,
  replaceI18n,
  ternary,
  toCamelCase,
  toKebabCase,
  toPascalCase,
  toSnakeCase,
  toUpperSnakeCase,
} from '../../../src/generator/utils/string-utils.ts';

describe('string-utils', () => {
  describe('toKebabCase', () => {
    it('converts camelCase', () => {
      expect(toKebabCase('myApp')).to.equal('my-app');
    });

    it('converts PascalCase', () => {
      expect(toKebabCase('MyApp')).to.equal('my-app');
    });

    it('converts snake_case', () => {
      expect(toKebabCase('my_app')).to.equal('my-app');
    });

    it('converts UPPER_SNAKE_CASE', () => {
      expect(toKebabCase('MY_APP')).to.equal('my-app');
    });

    it('returns empty string for empty input', () => {
      expect(toKebabCase('')).to.equal('');
    });

    it('handles null/undefined via coercion', () => {
      expect(toKebabCase(null as unknown as string)).to.equal('');
    });

    it('handles multi-word camelCase', () => {
      expect(toKebabCase('myAppName')).to.equal('my-app-name');
    });
  });

  describe('toCamelCase', () => {
    it('converts kebab-case', () => {
      expect(toCamelCase('my-app')).to.equal('myApp');
    });

    it('converts PascalCase', () => {
      expect(toCamelCase('MyApp')).to.equal('myApp');
    });

    it('converts snake_case', () => {
      expect(toCamelCase('my_app')).to.equal('myApp');
    });

    it('returns empty string for empty input', () => {
      expect(toCamelCase('')).to.equal('');
    });
  });

  describe('toPascalCase', () => {
    it('converts kebab-case', () => {
      expect(toPascalCase('my-app')).to.equal('MyApp');
    });

    it('converts camelCase', () => {
      expect(toPascalCase('myApp')).to.equal('MyApp');
    });

    it('returns empty string for empty input', () => {
      expect(toPascalCase('')).to.equal('');
    });
  });

  describe('toSnakeCase', () => {
    it('converts camelCase', () => {
      expect(toSnakeCase('myApp')).to.equal('my_app');
    });

    it('converts PascalCase', () => {
      expect(toSnakeCase('MyApp')).to.equal('my_app');
    });

    it('converts kebab-case', () => {
      expect(toSnakeCase('my-app')).to.equal('my_app');
    });

    it('returns empty string for empty input', () => {
      expect(toSnakeCase('')).to.equal('');
    });
  });

  describe('toUpperSnakeCase', () => {
    it('converts camelCase', () => {
      expect(toUpperSnakeCase('myApp')).to.equal('MY_APP');
    });

    it('converts PascalCase', () => {
      expect(toUpperSnakeCase('MyApp')).to.equal('MY_APP');
    });

    it('returns empty string for empty input', () => {
      expect(toUpperSnakeCase('')).to.equal('');
    });
  });

  describe('first', () => {
    it('returns the first element', () => {
      expect(first([1, 2, 3])).to.equal(1);
    });

    it('returns undefined for empty array', () => {
      expect(first([])).to.be.undefined;
    });
  });

  describe('last', () => {
    it('returns the last element', () => {
      expect(last([1, 2, 3])).to.equal(3);
    });

    it('returns undefined for empty array', () => {
      expect(last([])).to.be.undefined;
    });
  });

  describe('replaceI18n', () => {
    it('removes I18n when i18n flag is true', () => {
      expect(replaceI18n('MyI18nModel', true)).to.equal('MyModel');
    });

    it('keeps I18n when i18n flag is false', () => {
      expect(replaceI18n('MyI18nModel', false)).to.equal('MyI18nModel');
    });

    it('returns text unchanged when no I18n present', () => {
      expect(replaceI18n('MyModel', true)).to.equal('MyModel');
    });
  });

  describe('ternary', () => {
    it('returns trueVal for truthy condition', () => {
      expect(ternary(true, 'yes', 'no')).to.equal('yes');
    });

    it('returns falseVal for falsy condition', () => {
      expect(ternary(false, 'yes', 'no')).to.equal('no');
    });

    it('returns falseVal for null', () => {
      expect(ternary(null, 'yes', 'no')).to.equal('no');
    });

    it('returns trueVal for non-empty string', () => {
      expect(ternary('hello', 'yes', 'no')).to.equal('yes');
    });

    it('returns falseVal for empty string', () => {
      expect(ternary('', 'yes', 'no')).to.equal('no');
    });

    it('returns falseVal for zero', () => {
      expect(ternary(0, 'yes', 'no')).to.equal('no');
    });
  });
});
