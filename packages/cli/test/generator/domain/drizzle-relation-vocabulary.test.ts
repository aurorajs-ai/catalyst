/**
 * Drizzle relation vocabulary — successors of the Sequelize decorator
 * predicates/filters (tasks.md §3, design.md — "Predicados/filtros de
 * relación").
 *
 * `hasColumnDecorator` / `hasHasOneDecorator` / `hasBelongsToDecorator` /
 * `hasHasManyDecorator` / `hasBelongsToManyDecorator` (property-predicates.ts)
 * and their plural variants (property-filters.ts) are re-conceptualized to the
 * Drizzle relation vocabulary — the SAME classification logic, renamed around
 * what each property becomes in the Drizzle world:
 *
 *   - `isDrizzleColumn`            — property emits a physical `pgTable` column
 *                                    (successor of `hasColumnDecorator`)
 *   - `isDrizzleOneRelationOwner`  — property owns the FK column AND names the
 *                                    relation accessor (many-to-one w/ field,
 *                                    or one-to-one w/ field — successor of
 *                                    `hasBelongsToDecorator`, an RQB v2 `one()`
 *                                    WITH `fields`/`references`)
 *   - `isDrizzleOneRelationInverse`— one-to-one WITHOUT field: the side that
 *                                    does not own the FK (successor of
 *                                    `hasHasOneDecorator`, an RQB v2 `one()`
 *                                    WITHOUT `fields`/`references`)
 *   - `isDrizzleManyRelation`      — one-to-many (successor of
 *                                    `hasHasManyDecorator`, an RQB v2 `many()`)
 *   - `isDrizzleManyToManyRelation`— many-to-many via pivot (successor of
 *                                    `hasBelongsToManyDecorator`)
 *
 * The OLD Sequelize-decorator names were kept as re-exported aliases while
 * the Sequelize model template (`infrastructure/sequelize/*.model.ts.eta`)
 * was still a live consumer; group 5 replaced that template with the
 * `pgTable` schema template, so the aliases were removed (D7 — dead code).
 */

import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.ts';

import {
  hasDrizzleManyRelationProperties,
  hasDrizzleManyToManyRelationProperties,
  hasDrizzleOneRelationInverseProperties,
  hasDrizzleOneRelationOwnerProperties,
} from '../../../src/generator/domain/property-filters.ts';
import {
  isDrizzleColumn,
  isDrizzleManyRelation,
  isDrizzleManyToManyRelation,
  isDrizzleOneRelationInverse,
  isDrizzleOneRelationOwner,
} from '../../../src/generator/domain/property-predicates.ts';

function makeProperty(overrides: Partial<Property> = {}): Property {
  return { name: 'test', type: 'varchar', ...overrides };
}

const manyToOneWithField = makeProperty({
  relationship: { aggregateName: 'Category', avoidConstraint: false, field: 'categoryId', modulePath: 'app/category', type: 'many-to-one' },
  type: 'id',
});

const oneToOneWithField = makeProperty({
  relationship: { aggregateName: 'Profile', avoidConstraint: false, field: 'profileId', modulePath: 'app/profile', type: 'one-to-one' },
  type: 'id',
});

const oneToOneWithoutField = makeProperty({
  relationship: { aggregateName: 'Profile', avoidConstraint: false, field: '', modulePath: 'app/profile', type: 'one-to-one' },
  type: 'relationship',
});

const oneToMany = makeProperty({
  relationship: { aggregateName: 'Item', avoidConstraint: false, field: '', modulePath: 'app/item', type: 'one-to-many' },
  type: 'relationship',
});

const manyToMany = makeProperty({
  relationship: { aggregateName: 'Tag', avoidConstraint: false, field: '', modulePath: 'app/tag', singularName: 'tag', type: 'many-to-many' },
  type: 'relationship',
});

const plainScalar = makeProperty();

describe('Drizzle relation vocabulary (successors of Sequelize decorator predicates)', () => {
  describe('isDrizzleColumn (successor of hasColumnDecorator)', () => {
    it('is true for a plain scalar property', () => {
      expect(isDrizzleColumn(plainScalar)).to.be.true;
    });

    it('is true for many-to-one (owns the FK column)', () => {
      expect(isDrizzleColumn(manyToOneWithField)).to.be.true;
    });

    it('is true for one-to-one with field (owns the FK column)', () => {
      expect(isDrizzleColumn(oneToOneWithField)).to.be.true;
    });

    it('is false for one-to-one without field (no physical column)', () => {
      expect(isDrizzleColumn(oneToOneWithoutField)).to.be.false;
    });

    it('is false for one-to-many (no physical column)', () => {
      expect(isDrizzleColumn(oneToMany)).to.be.false;
    });

    it('is false for many-to-many (no physical column)', () => {
      expect(isDrizzleColumn(manyToMany)).to.be.false;
    });

  });

  describe('isDrizzleOneRelationOwner (successor of hasBelongsToDecorator)', () => {
    it('is true for many-to-one with field', () => {
      expect(isDrizzleOneRelationOwner(manyToOneWithField)).to.be.true;
    });

    it('is true for one-to-one with field', () => {
      expect(isDrizzleOneRelationOwner(oneToOneWithField)).to.be.true;
    });

    it('is false for one-to-one without field', () => {
      expect(isDrizzleOneRelationOwner(oneToOneWithoutField)).to.be.false;
    });

    it('is false for one-to-many / many-to-many', () => {
      expect(isDrizzleOneRelationOwner(oneToMany)).to.be.false;
      expect(isDrizzleOneRelationOwner(manyToMany)).to.be.false;
    });

  });

  describe('isDrizzleOneRelationInverse (successor of hasHasOneDecorator)', () => {
    it('is true for one-to-one without field', () => {
      expect(isDrizzleOneRelationInverse(oneToOneWithoutField)).to.be.true;
    });

    it('is false for one-to-one with field', () => {
      expect(isDrizzleOneRelationInverse(oneToOneWithField)).to.be.false;
    });

    it('is false for many-to-one / one-to-many / many-to-many', () => {
      expect(isDrizzleOneRelationInverse(manyToOneWithField)).to.be.false;
      expect(isDrizzleOneRelationInverse(oneToMany)).to.be.false;
      expect(isDrizzleOneRelationInverse(manyToMany)).to.be.false;
    });

  });

  describe('isDrizzleManyRelation (successor of hasHasManyDecorator)', () => {
    it('is true for one-to-many', () => {
      expect(isDrizzleManyRelation(oneToMany)).to.be.true;
    });

    it('is false for many-to-one / many-to-many', () => {
      expect(isDrizzleManyRelation(manyToOneWithField)).to.be.false;
      expect(isDrizzleManyRelation(manyToMany)).to.be.false;
    });

  });

  describe('isDrizzleManyToManyRelation (successor of hasBelongsToManyDecorator)', () => {
    it('is true for many-to-many', () => {
      expect(isDrizzleManyToManyRelation(manyToMany)).to.be.true;
    });

    it('is false for one-to-many', () => {
      expect(isDrizzleManyToManyRelation(oneToMany)).to.be.false;
    });

  });

  describe('plural filters — array-level Drizzle relation classification', () => {
    const props = [plainScalar, manyToOneWithField, oneToOneWithField, oneToOneWithoutField, oneToMany, manyToMany];

    it('hasDrizzleOneRelationOwnerProperties detects an owning one() relation in the array', () => {
      expect(hasDrizzleOneRelationOwnerProperties(props)).to.be.true;
      expect(hasDrizzleOneRelationOwnerProperties([oneToMany, manyToMany])).to.be.false;
    });

    it('hasDrizzleOneRelationInverseProperties detects an inverse one() relation in the array', () => {
      expect(hasDrizzleOneRelationInverseProperties(props)).to.be.true;
      expect(hasDrizzleOneRelationInverseProperties([oneToMany, manyToMany])).to.be.false;
    });

    it('hasDrizzleManyRelationProperties detects a many() relation in the array', () => {
      expect(hasDrizzleManyRelationProperties(props)).to.be.true;
      expect(hasDrizzleManyRelationProperties([manyToMany, manyToOneWithField])).to.be.false;
    });

    it('hasDrizzleManyToManyRelationProperties detects a many-to-many relation in the array', () => {
      expect(hasDrizzleManyToManyRelationProperties(props)).to.be.true;
      expect(hasDrizzleManyToManyRelationProperties([oneToMany, manyToOneWithField])).to.be.false;
    });
  });
});
