import { signal } from '@angular/core';
import { itemLabelOf } from './item-label-of';

describe('itemLabelOf', () => {
  it('resolves the default {name} label when no template is given', () => {
    const options = () => [{ id: 'a', name: 'Foo' }];
    const toString = itemLabelOf(options);

    expect(toString('a')).toBe('Foo');
  });

  it('accepts a nullable `name` in the default-template overload, matching an i18n-embedded entity', () => {
    const options = signal<{ id: string; name?: string | null }[]>([
      { id: 'a', name: 'Foo' },
      { id: 'b', name: null },
    ]);
    const toString = itemLabelOf(options);

    expect(toString('a')).toBe('Foo');
    expect(toString('b')).toBe('');
  });

  it('interpolates a multi-placeholder template, substituting each field and the separator between them', () => {
    const options = () => [{ id: 'a', code: 'AB', name: 'Foo' }];
    const toString = itemLabelOf(options, '{code} - {name}');

    expect(toString('a')).toBe('AB - Foo');
  });

  it('treats a bare identifier the same as its curly-wrapped form', () => {
    const options = () => [{ id: 'a', localName: 'Espanol' }];
    const toString = itemLabelOf(options, 'localName');

    expect(toString('a')).toBe('Espanol');
  });

  it('expands a null field to an empty string', () => {
    const options = () => [{ id: 'a', code: null, name: 'Foo' }];
    const toString = itemLabelOf(options, '{code} - {name}');

    expect(toString('a')).toBe(' - Foo');
  });

  it('returns an empty string for a null id', () => {
    const options = () => [{ id: 'a', name: 'Foo' }];
    const toString = itemLabelOf(options);

    expect(toString(null)).toBe('');
  });

  it('returns an empty string when the id is not found in the options list', () => {
    const options = () => [{ id: 'a', name: 'Foo' }];
    const toString = itemLabelOf(options);

    expect(toString('missing')).toBe('');
  });
});

describe('itemLabelOf — relation path template', () => {
  it('labels the selected id with the nested relation value', () => {
    const options = () => [{ id: 'a', tin: 'B123', tenant: { name: 'Acme SL' } }];
    const toString = itemLabelOf(options, '{tenant.name} ({tin})');

    expect(toString('a')).toBe('Acme SL (B123)');
  });
});
