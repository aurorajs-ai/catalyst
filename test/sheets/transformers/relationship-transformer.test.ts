import { expect } from 'chai';

import type { AuroraProperty } from '../../../src/sheets/domain/types.js';

import {
  collectUniquePivots,
  createPropertyWithoutPivot,
  extractPivotFromProperty,
  formatRelationshipType,
  hasPivotRelationship,
  parseRelationshipType,
  separatePropertiesAndPivots,
} from '../../../src/sheets/transformers/relationship-transformer.js';

function makePivotProperty(pivotName: string): AuroraProperty {
  return {
    name: 'roleId',
    relationship: {
      aggregateName: 'Role',
      modulePath: 'iam/role',
      pivot: {
        aggregateName: 'UserRole',
        aggregateProperties: [{ name: 'id', primaryKey: true, type: 'id' }],
        boundedContextName: 'iam',
        moduleName: pivotName,
        moduleNames: `${pivotName}s`,
      },
      type: 'many-to-many',
    },
    type: 'id',
  };
}

function makeRegularProperty(): AuroraProperty {
  return {
    name: 'name',
    type: 'varchar',
  };
}

function makeNonPivotRelationship(): AuroraProperty {
  return {
    name: 'countryId',
    relationship: {
      aggregateName: 'Country',
      modulePath: 'common/country',
      type: 'many-to-one',
    },
    type: 'id',
  };
}

describe('relationship-transformer', () => {
  describe('hasPivotRelationship', () => {
    it('returns true for many-to-many with pivot', () => {
      expect(hasPivotRelationship(makePivotProperty('userRole'))).to.equal(
        true,
      );
    });

    it('returns false for many-to-one', () => {
      expect(hasPivotRelationship(makeNonPivotRelationship())).to.equal(false);
    });

    it('returns false for property without relationship', () => {
      expect(hasPivotRelationship(makeRegularProperty())).to.equal(false);
    });

    it('returns false for many-to-many without pivot', () => {
      const prop: AuroraProperty = {
        name: 'tagId',
        relationship: {
          aggregateName: 'Tag',
          modulePath: 'common/tag',
          type: 'many-to-many',
        },
        type: 'id',
      };
      expect(hasPivotRelationship(prop)).to.equal(false);
    });
  });

  describe('extractPivotFromProperty', () => {
    it('returns pivot data for pivot property', () => {
      const result = extractPivotFromProperty(makePivotProperty('userRole'));
      expect(result).to.not.be.null;
      expect(result!.pivotName).to.equal('userRole');
      expect(result!.relationship.type).to.equal('many-to-many');
    });

    it('returns null for non-pivot property', () => {
      expect(extractPivotFromProperty(makeRegularProperty())).to.be.null;
    });

    it('returns null for non-pivot relationship', () => {
      expect(extractPivotFromProperty(makeNonPivotRelationship())).to.be.null;
    });
  });

  describe('separatePropertiesAndPivots', () => {
    it('separates pivot and regular properties', () => {
      const props = [
        makeRegularProperty(),
        makePivotProperty('userRole'),
        makeNonPivotRelationship(),
      ];
      const { pivotProperties, regularProperties } =
        separatePropertiesAndPivots(props);
      expect(regularProperties).to.have.length(2);
      expect(pivotProperties).to.have.length(1);
    });

    it('returns all as regular when no pivots', () => {
      const props = [makeRegularProperty(), makeNonPivotRelationship()];
      const { pivotProperties, regularProperties } =
        separatePropertiesAndPivots(props);
      expect(regularProperties).to.have.length(2);
      expect(pivotProperties).to.have.length(0);
    });

    it('handles empty array', () => {
      const { pivotProperties, regularProperties } =
        separatePropertiesAndPivots([]);
      expect(regularProperties).to.have.length(0);
      expect(pivotProperties).to.have.length(0);
    });
  });

  describe('createPropertyWithoutPivot', () => {
    it('strips pivot data but keeps relationship type and path', () => {
      const prop = makePivotProperty('userRole');
      const simplified = createPropertyWithoutPivot(prop);
      expect(simplified.relationship).to.exist;
      expect(simplified.relationship!.type).to.equal('many-to-many');
      expect(simplified.relationship!.modulePath).to.equal('iam/role');
      expect(simplified.relationship!.aggregateName).to.equal('Role');
      expect(simplified.relationship!.pivot).to.be.undefined;
    });

    it('returns same property if no pivot', () => {
      const prop = makeRegularProperty();
      const result = createPropertyWithoutPivot(prop);
      expect(result).to.deep.equal(prop);
    });
  });

  describe('formatRelationshipType', () => {
    it('maps many-to-many to N:M', () => {
      expect(formatRelationshipType('many-to-many')).to.equal('N:M');
    });

    it('maps many-to-one to N:1', () => {
      expect(formatRelationshipType('many-to-one')).to.equal('N:1');
    });

    it('maps one-to-many to 1:N', () => {
      expect(formatRelationshipType('one-to-many')).to.equal('1:N');
    });

    it('maps one-to-one to 1:1', () => {
      expect(formatRelationshipType('one-to-one')).to.equal('1:1');
    });

    it('returns empty string for undefined', () => {
      expect(formatRelationshipType()).to.equal('');
    });

    it('returns unknown type as-is', () => {
      expect(formatRelationshipType('custom')).to.equal('custom');
    });
  });

  describe('parseRelationshipType', () => {
    it('maps N:M to many-to-many', () => {
      expect(parseRelationshipType('N:M')).to.equal('many-to-many');
    });

    it('maps N:1 to many-to-one', () => {
      expect(parseRelationshipType('N:1')).to.equal('many-to-one');
    });

    it('maps 1:N to one-to-many', () => {
      expect(parseRelationshipType('1:N')).to.equal('one-to-many');
    });

    it('maps 1:1 to one-to-one', () => {
      expect(parseRelationshipType('1:1')).to.equal('one-to-one');
    });

    it('also accepts yaml format directly', () => {
      expect(parseRelationshipType('many-to-many')).to.equal('many-to-many');
      expect(parseRelationshipType('one-to-one')).to.equal('one-to-one');
    });

    it('returns undefined for unknown type', () => {
      expect(parseRelationshipType('unknown')).to.equal(undefined);
    });
  });

  describe('collectUniquePivots', () => {
    it('collects unique pivots from properties', () => {
      const props = [
        makePivotProperty('userRole'),
        makePivotProperty('userPermission'),
        makeRegularProperty(),
      ];
      const pivots = collectUniquePivots(props);
      expect(pivots.size).to.equal(2);
      expect(pivots.has('userRole')).to.equal(true);
      expect(pivots.has('userPermission')).to.equal(true);
    });

    it('deduplicates by pivot name', () => {
      const props = [
        makePivotProperty('userRole'),
        makePivotProperty('userRole'),
      ];
      const pivots = collectUniquePivots(props);
      expect(pivots.size).to.equal(1);
    });

    it('returns empty map when no pivots', () => {
      const pivots = collectUniquePivots([makeRegularProperty()]);
      expect(pivots.size).to.equal(0);
    });
  });
});
