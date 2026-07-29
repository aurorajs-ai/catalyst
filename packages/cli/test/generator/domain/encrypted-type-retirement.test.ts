/**
 * TDD tests pinning the retirement of the `encrypted` property type
 * (retire-encrypted-type-and-fail-fast-unknown-types).
 *
 * `encrypted` was a dead, handler-less type: `aurora-core-back`'s
 * `typeHandlers` registry never had an entry for it, so the value flowed
 * through `sanitizeRecord`/`formatRecordInPlace` untouched — stored as
 * plaintext under a name that reads as encryption (see design.md).
 *
 * This census mirrors the INVERSE of `datetime-type.test.ts` /
 * `secret-type.test.ts`: instead of pinning a NEW type's presence across
 * every type-keyed map, it pins `encrypted`'s ABSENCE — from the
 * `PROPERTY_TYPE` enum, from every type-keyed map, and from the `mocker`
 * switch branches (exercised via `property.faker`, an untyped string
 * override, since `PropertyType` itself no longer admits `'encrypted'`).
 *
 * Code-review finding (reinforced census): the runtime checks below only see
 * STRING KEYS of maps/objects — they cannot see the `PropertyType` UNION
 * itself. Re-adding `| 'encrypted'` SOLELY to the union in `model.ts` (with
 * every map/mocker branch still absent) would compile clean and pass every
 * assertion in this file. The `describe('PropertyType union — compile-time
 * pin', …)` block below closes that gap with a type-level assertion.
 */

import { expect } from 'chai';

import type { PropertyType } from '../../../src/generator/domain/model.js';

import {
  DASHBOARD_COLUMN_TYPES,
  DRIZZLE_COLUMNS,
  DTO_TYPES,
  GRAPHQL_TYPES,
  JAVASCRIPT_MODEL_TYPES,
  JAVASCRIPT_TYPES,
  PROPERTY_TYPE,
  QUOTATION_TYPES,
  SWAGGER_TYPES,
  UNACCENT_MAP,
} from '../../../src/generator/domain/config.js';
import { mocker } from '../../../src/generator/utils/mocker.js';

describe('encrypted property type retirement', () => {
  describe('PropertyType union — compile-time pin', () => {
    it('does NOT admit "encrypted" as a member (type-level; catches a union-only re-addition the runtime census above cannot see)', () => {
      // @ts-expect-error — 'encrypted' was retired from the `PropertyType`
      // union (model.ts). If this line ever stops being a type error (i.e.
      // someone re-adds `| 'encrypted'` to the union), TypeScript reports
      // "Unused '@ts-expect-error' directive" and ts-node — which
      // type-checks under this repo's mocha setup, confirmed against both a
      // positive and a negative compile-time probe — fails the WHOLE test
      // run before a single assertion executes.
      const retiredType: PropertyType = 'encrypted';
      expect(retiredType).to.equal('encrypted');
    });
  });

  describe('PROPERTY_TYPE enum', () => {
    it('has no ENCRYPTED entry', () => {
      expect(PROPERTY_TYPE).to.not.have.property('ENCRYPTED');
    });

    it('no member resolves to the string "encrypted"', () => {
      expect(Object.values(PROPERTY_TYPE)).to.not.include('encrypted');
    });
  });

  describe('type-keyed maps no longer carry an "encrypted" entry', () => {
    const maps: Array<[string, Record<string, unknown>]> = [
      ['JAVASCRIPT_TYPES', JAVASCRIPT_TYPES],
      ['JAVASCRIPT_MODEL_TYPES', JAVASCRIPT_MODEL_TYPES],
      ['SWAGGER_TYPES', SWAGGER_TYPES],
      ['GRAPHQL_TYPES', GRAPHQL_TYPES],
      ['DASHBOARD_COLUMN_TYPES', DASHBOARD_COLUMN_TYPES],
      ['UNACCENT_MAP', UNACCENT_MAP],
      ['QUOTATION_TYPES', QUOTATION_TYPES],
      ['DTO_TYPES', DTO_TYPES],
      ['DRIZZLE_COLUMNS', DRIZZLE_COLUMNS],
    ];

    for (const [name, map] of maps) {
      it(`${name} has no "encrypted" key`, () => {
        expect(Object.hasOwn(map, 'encrypted')).to.be.false;
      });
    }
  });

  describe('mocker — "encrypted" is an unrecognized field type once the branch is removed', () => {
    it('mockRandom (seed mode) throws "not recognized" for fieldType "encrypted"', () => {
      expect(() =>
        mocker({ property: { faker: 'encrypted', name: 'secret', type: 'varchar' } }),
      ).to.throw('Mock type "encrypted" not recognized');
    });

    it('mockFixed (fixedData mode) throws "not recognized" for fieldType "encrypted"', () => {
      expect(() =>
        mocker({
          property: { faker: 'encrypted', name: 'secret', type: 'varchar' },
          type: 'fixedData',
        }),
      ).to.throw('Mock fixed type "encrypted" not recognized');
    });
  });
});
