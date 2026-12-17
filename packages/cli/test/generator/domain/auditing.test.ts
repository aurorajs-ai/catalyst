import { expect } from 'chai';

import type { AuditingDeclaration, ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import { resolveEffectiveAuditing, resolveModuleAuditing } from '../../../src/generator/domain/auditing.js';

const prop = (name: string, type: Property['type'] = 'varchar'): Property => ({ name, type });

const declaration = (overrides: Partial<AuditingDeclaration> = {}): AuditingDeclaration => ({
  excludedFields: [],
  isActive: true,
  maskedFields: [],
  ...overrides,
});

describe('resolveEffectiveAuditing', () => {
  it('returns undefined without a block', () => {
    expect(resolveEffectiveAuditing(undefined, [prop('name')])).to.equal(undefined);
  });

  it('returns undefined for isActive false, even with lists', () => {
    expect(
      resolveEffectiveAuditing(declaration({ isActive: false, maskedFields: ['name'] }), [prop('name')]),
    ).to.equal(undefined);
  });

  it('merges declared and typed masked fields in property order', () => {
    const result = resolveEffectiveAuditing(declaration({ maskedFields: ['cardNumber'] }), [
      prop('name'),
      prop('cardNumber'),
      prop('secret', 'secret'),
      prop('iban', 'encrypted'),
      prop('hash', 'password'),
    ]);

    expect(result?.maskedFields).to.deep.equal(['cardNumber', 'secret', 'iban', 'hash']);
  });

  it('does not duplicate a typed property that is also declared', () => {
    const result = resolveEffectiveAuditing(declaration({ maskedFields: ['secret'] }), [prop('secret', 'secret')]);

    expect(result?.maskedFields).to.deep.equal(['secret']);
  });

  it('keeps an excluded masked-type property out of the masked list', () => {
    const result = resolveEffectiveAuditing(declaration({ excludedFields: ['token'] }), [
      prop('token', 'encrypted'),
      prop('secret', 'secret'),
    ]);

    expect(result?.excludedFields).to.deep.equal(['token']);
    expect(result?.maskedFields).to.deep.equal(['secret']);
  });

  it('returns empty lists for a plain audited module', () => {
    expect(resolveEffectiveAuditing(declaration(), [prop('name')])).to.deep.equal({
      excludedFields: [],
      maskedFields: [],
    });
  });
});

describe('resolveModuleAuditing', () => {
  const i18nProp = (name: string): Property => ({ isI18n: true, name, type: 'varchar' });
  const schema = (overrides: Partial<ModuleDefinitionSchema>): ModuleDefinitionSchema =>
    ({
      aggregateProperties: [prop('code'), i18nProp('name'), i18nProp('description')],
      auditing: declaration({ excludedFields: ['description'], maskedFields: ['name'] }),
      ...overrides,
    }) as ModuleDefinitionSchema;

  it('lists the physical columns of an embedded i18n property in both lists', () => {
    expect(resolveModuleAuditing(schema({}))).to.deep.equal({
      excludedFields: ['descriptionI18n', 'descriptionI18nSearchText'],
      maskedFields: ['nameI18n', 'nameI18nSearchText'],
    });
  });

  it('keeps the property name under the table strategy, whose columns live in the companion', () => {
    expect(resolveModuleAuditing(schema({ i18nStrategy: 'table' }))).to.deep.equal({
      excludedFields: ['description'],
      maskedFields: ['name'],
    });
  });
});
