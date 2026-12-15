/**
 * `buildCrossBcRelationCandidates` — the per-schema slice of
 * `buildBcRelationsModuleEntry`'s output that a resolution/upsert step
 * (tasks.md groups 4-5) needs: each cross-BC relation entry PLUS the target
 * bounded-context/module identity `isModuleGenerated` resolves against.
 * `buildBcRelationsModuleEntry` itself already tags cross-BC entries with
 * `isCrossBc` (group 2); this function filters to exactly those and pairs
 * each with its parsed target identity, so a caller never needs to
 * re-derive `relationship.modulePath` parsing.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { buildCrossBcRelationCandidates } from '../../../src/generator/domain/relations-builder.js';

const HUB_APP_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'HubApp',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'applicationId',
      nullable: false,
      relationship: {
        aggregateName: 'OAuthApplication',
        avoidConstraint: true,
        field: 'application',
        modulePath: 'o-auth/application',
        type: 'one-to-one',
      },
      type: 'id',
    },
    {
      // same-BC — must NOT produce a candidate
      name: 'sameBcRelated',
      nullable: true,
      relationship: {
        aggregateName: 'HubApp',
        avoidConstraint: true,
        field: 'sameBcRelated',
        modulePath: 'hub/app',
        type: 'many-to-one',
      },
      type: 'id',
    },
  ],
  boundedContextName: 'hub',
  auditing: { excludedFields: [], isActive: true, maskedFields: [] },
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'app',
  moduleNames: 'apps',
};

describe('buildCrossBcRelationCandidates', () => {
  it('returns one candidate per cross-BC relation, with the owner and target identity attached', () => {
    const candidates = buildCrossBcRelationCandidates(HUB_APP_SCHEMA);

    expect(candidates).to.have.lengthOf(1);
    const [candidate] = candidates;
    expect(candidate.ownerBoundedContextKebab).to.equal('hub');
    expect(candidate.ownerModuleKebab).to.equal('app');
    expect(candidate.ownerBoundedContextCamelCase).to.equal('hub');
    expect(candidate.ownerKey).to.equal('hubApp');
    expect(candidate.targetBoundedContextKebab).to.equal('o-auth');
    expect(candidate.targetModuleKebab).to.equal('application');
    expect(candidate.relation.label).to.equal('application');
    expect(candidate.relation.isCrossBc).to.be.true;
  });

  it('does NOT produce a candidate for a same-BC relation', () => {
    const candidates = buildCrossBcRelationCandidates(HUB_APP_SCHEMA);
    expect(candidates.find((c) => c.relation.label === 'sameBcRelated')).to.be.undefined;
  });

  it('returns an empty array for a schema with no cross-BC relations', () => {
    const schema: ModuleDefinitionSchema = {
      aggregateName: 'IamTag',
      aggregateProperties: [{ name: 'id', nullable: false, primaryKey: true, type: 'id' }],
      boundedContextName: 'iam',
      hasOAuth: false,
      hasTenant: false,
      moduleName: 'tag',
      moduleNames: 'tags',
    };

    expect(buildCrossBcRelationCandidates(schema)).to.deep.equal([]);
  });
});
