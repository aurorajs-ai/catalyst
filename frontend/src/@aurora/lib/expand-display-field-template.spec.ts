import { expandDisplayFieldTemplate } from './expand-display-field-template';

describe('expandDisplayFieldTemplate', () => {
  it('treats a bare identifier as its curly-wrapped form', () => {
    expect(expandDisplayFieldTemplate('name', { name: 'Foo' })).toBe('Foo');
  });

  it('interpolates flat placeholders and keeps the separators', () => {
    expect(expandDisplayFieldTemplate('{code} - {name}', { code: 'AB', name: 'Foo' })).toBe(
      'AB - Foo',
    );
  });

  it('expands a null flat field to an empty string', () => {
    expect(expandDisplayFieldTemplate('{code} - {name}', { code: null, name: 'Foo' })).toBe(
      ' - Foo',
    );
  });

  it('resolves a relation path placeholder against the nested object', () => {
    const item = { id: 'a', tin: 'B123', tenant: { name: 'Acme SL' } };

    expect(expandDisplayFieldTemplate('{tenant.name} ({tin})', item)).toBe('Acme SL (B123)');
  });

  it('expands a null relation to an empty segment', () => {
    const item = { id: 'a', tin: 'B123', tenant: null };

    expect(expandDisplayFieldTemplate('{tenant.name} ({tin})', item)).toBe(' (B123)');
  });

  it('expands a null leaf of the relation to an empty segment', () => {
    const item = { id: 'a', tin: 'B123', tenant: { name: null } };

    expect(expandDisplayFieldTemplate('{tenant.name} ({tin})', item)).toBe(' (B123)');
  });

  it('expands a relation that was not loaded to an empty segment', () => {
    expect(expandDisplayFieldTemplate('{tenant.name} ({tin})', { tin: 'B123' })).toBe(' (B123)');
  });

  it('leaves a path of more than two segments as literal text', () => {
    expect(expandDisplayFieldTemplate('{a.b.c} ({tin})', { tin: 'B123' })).toBe('{a.b.c} (B123)');
  });
});
