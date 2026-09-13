import { expect } from 'chai';

import type { Property, PropertyWidget } from '../../../src/generator/domain/model.js';

import {
  getSignalFormValidatorNames,
  getSignalFormValidators,
  getValidators,
} from '../../../src/generator/domain/property-validators.js';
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

    it('returns empty array for a readOnly non-nullable property (defense in depth, non-editable-field-codegen)', () => {
      const prop = makeProperty({ nullable: false, readOnly: true });
      expect(getValidators(prop)).to.deep.equal([]);
    });

    it('returns empty array for a readOnly property with maxLength (defense in depth)', () => {
      const prop = makeProperty({ maxLength: 36, nullable: false, readOnly: true, type: 'varchar' });
      expect(getValidators(prop)).to.deep.equal([]);
    });

    it('returns the FULL validator list for a createOnly non-nullable property (add-create-only-property-semantics)', () => {
      const prop = makeProperty({ createOnly: true, maxLength: 36, nullable: false, type: 'varchar' });
      expect(getValidators(prop)).to.deep.equal([
        'Validators.required',
        'Validators.maxLength(36)',
      ]);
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

  describe('getSignalFormValidators', () => {
    it('returns empty array for id type (PK is opaque to the user)', () => {
      const prop = makeProperty({ maxLength: 36, nullable: false, type: 'id' });
      expect(getSignalFormValidators(prop)).to.deep.equal([]);
    });

    it('returns empty array for a readOnly non-nullable property (defense in depth, non-editable-field-codegen)', () => {
      const prop = makeProperty({ nullable: false, readOnly: true });
      expect(getSignalFormValidators(prop)).to.deep.equal([]);
    });

    it('returns empty array for a readOnly property with maxLength (defense in depth)', () => {
      const prop = makeProperty({ maxLength: 36, nullable: false, readOnly: true, type: 'varchar' });
      expect(getSignalFormValidators(prop)).to.deep.equal([]);
    });

    it('returns the FULL validator list for a createOnly non-nullable property (add-create-only-property-semantics)', () => {
      const prop = makeProperty({ createOnly: true, maxLength: 36, nullable: false, type: 'varchar' });
      expect(getSignalFormValidators(prop)).to.deep.equal([
        'required(path)',
        'maxLength(path, 36)',
      ]);
    });

    it('emits required(path) for non-nullable non-boolean property', () => {
      const prop = makeProperty({ nullable: false });
      expect(getSignalFormValidators(prop)).to.include('required(path)');
    });

    it('omits required when property is nullable', () => {
      const prop = makeProperty({ nullable: true });
      expect(getSignalFormValidators(prop)).to.not.include('required(path)');
    });

    it('omits required for boolean even when not nullable', () => {
      const prop = makeProperty({ nullable: false, type: 'boolean' });
      expect(getSignalFormValidators(prop)).to.deep.equal([]);
    });

    it('emits maxLength(path, n) when maxLength is defined', () => {
      const prop = makeProperty({ maxLength: 50, nullable: true });
      expect(getSignalFormValidators(prop)).to.deep.equal(['maxLength(path, 50)']);
    });

    it('emits minLength(path, n) when minLength is defined', () => {
      const prop = makeProperty({ minLength: 3, nullable: true });
      expect(getSignalFormValidators(prop)).to.deep.equal(['minLength(path, 3)']);
    });

    it('emits both min and max length for fixed length', () => {
      const prop = makeProperty({ length: 10, nullable: true });
      expect(getSignalFormValidators(prop)).to.deep.equal([
        'minLength(path, 10)',
        'maxLength(path, 10)',
      ]);
    });

    it('combines required with length validators in declaration order', () => {
      const prop = makeProperty({ maxLength: 100, minLength: 2, nullable: false });
      expect(getSignalFormValidators(prop)).to.deep.equal([
        'required(path)',
        'maxLength(path, 100)',
        'minLength(path, 2)',
      ]);
    });

    it('honors a custom path variable name', () => {
      const prop = makeProperty({ maxLength: 8, nullable: false });
      expect(getSignalFormValidators(prop, 'p')).to.deep.equal([
        'required(p)',
        'maxLength(p, 8)',
      ]);
    });

    it('omits length validators for non-length-bearing types (numeric default is null)', () => {
      // A numeric control defaults to `null`, which does not satisfy Signal
      // Forms' ValueWithLengthOrSize — emitting maxLength would not type-check.
      const prop = makeProperty({ maxLength: 10, nullable: false, type: 'int' });
      expect(getSignalFormValidators(prop)).to.deep.equal(['required(path)']);
    });

    it('emits length validators for array types (arrays have .length)', () => {
      const prop = makeProperty({ minLength: 1, nullable: true, type: 'array' });
      expect(getSignalFormValidators(prop)).to.deep.equal(['minLength(path, 1)']);
    });

    it('emits required + minLength(path, 1) for non-nullable m2m', () => {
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
      expect(getSignalFormValidators(prop)).to.deep.equal([
        'required(path)',
        'minLength(path, 1)',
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
      expect(getSignalFormValidators(prop)).to.deep.equal([]);
    });
  });

  describe('getSignalFormValidatorNames', () => {
    it('returns the distinct validator function names used by a property', () => {
      const prop = makeProperty({ maxLength: 100, minLength: 2, nullable: false });
      expect(getSignalFormValidatorNames(prop)).to.deep.equal([
        'required',
        'maxLength',
        'minLength',
      ]);
    });

    it('deduplicates names for a fixed-length property (min+max length)', () => {
      const prop = makeProperty({ length: 10, nullable: false });
      expect(getSignalFormValidatorNames(prop)).to.deep.equal([
        'required',
        'minLength',
        'maxLength',
      ]);
    });

    it('returns required + minLength for a non-nullable m2m', () => {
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
      expect(getSignalFormValidatorNames(prop)).to.deep.equal(['required', 'minLength']);
    });

    it('returns an empty array when the property has no validators', () => {
      const prop = makeProperty({ nullable: true });
      expect(getSignalFormValidatorNames(prop)).to.deep.equal([]);
    });
  });
});
