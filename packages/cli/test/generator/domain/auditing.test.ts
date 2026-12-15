import { expect } from 'chai';

import type { AuditingDeclaration, Property } from '../../../src/generator/domain/model.js';

import { resolveEffectiveAuditing } from '../../../src/generator/domain/auditing.js';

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
