import { expect } from 'chai';

import type { Property, PropertyWidget } from '../../../src/generator/domain/model.js';

import { getValidators } from '../../../src/generator/domain/property-validators.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';

function makeProperty(overrides: Partial<Property> = {}): Property {
  return { name: 'test', type: 'varchar', ...overrides };
}

function makeWidget(type: WidgetType): PropertyWidget {
  // The `property` back-reference is only consumed by templates, not by
  // `getValidators`. Casting via `unknown` keeps the test focused on the
  // validator output without standing up the full circular type.
  return { type } as unknown as PropertyWidget;
}

describe('property-validators', () => {
  describe('getValidators', () => {
    it('returns empty array for id type (PK is opaque to the user)', () => {
      const prop = makeProperty({ maxLength: 36, nullable: false, type: 'id' });
      expect(getValidators(prop)).to.deep.equal([]);
    });

    it('adds Validators.required for non-nullable non-boolean property', () => {
      const prop = makeProperty({ nullable: false });
      expect(getValidators(prop)).to.include('Validators.required');
    });

    it('adds Validators.required when nullable is undefined (treated as required)', () => {
      const prop = makeProperty();
      expect(getValidators(prop)).to.include('Validators.required');
    });

    it('omits Validators.required when property is nullable', () => {
      const prop = makeProperty({ nullable: true });
      expect(getValidators(prop)).to.not.include('Validators.required');
    });

    it('omits Validators.required for boolean even when not nullable', () => {
      const prop = makeProperty({ nullable: false, type: 'boolean' });
      expect(getValidators(prop)).to.not.include('Validators.required');
    });

    it('emits maxLength validator when maxLength is defined', () => {
      const prop = makeProperty({ maxLength: 50, nullable: true });
      expect(getValidators(prop)).to.deep.equal(['Validators.maxLength(50)']);
    });

    it('emits minLength validator when minLength is defined', () => {
      const prop = makeProperty({ minLength: 3, nullable: true });
      expect(getValidators(prop)).to.deep.equal(['Validators.minLength(3)']);
    });

    it('emits both min and max length for fixed length', () => {
      const prop = makeProperty({ length: 10, nullable: true });
      expect(getValidators(prop)).to.deep.equal([
        'Validators.minLength(10)',
        'Validators.maxLength(10)',
      ]);
    });

    it('combines required with length validators in declaration order', () => {
      const prop = makeProperty({
        maxLength: 100,
        minLength: 2,
        nullable: false,
      });
      expect(getValidators(prop)).to.deep.equal([
        'Validators.required',
        'Validators.maxLength(100)',
        'Validators.minLength(2)',
      ]);
    });

    it('combines required with fixed length', () => {
      const prop = makeProperty({ length: 5, nullable: false });
      expect(getValidators(prop)).to.deep.equal([
        'Validators.required',
        'Validators.minLength(5)',
        'Validators.maxLength(5)',
      ]);
    });

    it('returns empty array when nullable and no length constraints', () => {
      const prop = makeProperty({ nullable: true });
      expect(getValidators(prop)).to.deep.equal([]);
    });

    it('returns only required when no length constraints are present', () => {
      const prop = makeProperty({ nullable: false });
      expect(getValidators(prop)).to.deep.equal(['Validators.required']);
    });

    describe('many-to-many relationship', () => {
      it('emits required + arrayMinLengthValidator(1) for non-nullable m2m', () => {
        const prop = makeProperty({
          name: 'applications',
          nullable: false,
          relationship: {
            aggregateName: 'OAuthApplication',
            avoidConstraint: true,
            field: '',
            modulePath: 'o-auth/application',
            singularName: 'application',
            type: 'many-to-many',
          },
          type: 'relationship',
        });
        expect(getValidators(prop)).to.deep.equal([
          'Validators.required',
          'arrayMinLengthValidator(1)',
        ]);
      });

      it('emits empty validators for nullable m2m', () => {
        const prop = makeProperty({
          name: 'applications',
          nullable: true,
          relationship: {
            aggregateName: 'OAuthApplication',
            avoidConstraint: true,
            field: '',
            modulePath: 'o-auth/application',
            singularName: 'application',
            type: 'many-to-many',
          },
          type: 'relationship',
        });
        expect(getValidators(prop)).to.deep.equal([]);
      });

      it('does not affect non-m2m relationship validators', () => {
        const prop = makeProperty({
          name: 'boundedContextId',
          nullable: false,
          relationship: {
            aggregateName: 'IamBoundedContext',
            avoidConstraint: false,
            field: 'boundedContext',
            modulePath: 'iam/bounded-context',
            type: 'many-to-one',
          },
          type: 'id',
          widget: makeWidget(WidgetType.SELECT),
        });
        expect(getValidators(prop)).to.deep.equal(['Validators.required']);
      });

      it('preserves baseline behavior for non-relationship non-nullable property', () => {
        const prop = makeProperty({ nullable: false });
        expect(getValidators(prop)).to.deep.equal(['Validators.required']);
      });

      it('preserves baseline behavior for non-relationship nullable property', () => {
        const prop = makeProperty({ nullable: true });
        expect(getValidators(prop)).to.deep.equal([]);
      });
    });
  });
});
