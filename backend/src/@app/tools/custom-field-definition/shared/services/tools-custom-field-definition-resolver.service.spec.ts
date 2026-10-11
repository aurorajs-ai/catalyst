// ToolsCustomFieldDefinitionResolverService (the logic behind the IToolsCustomFieldDefinitionReader adapter)
//
// Covers design.md D1 (zero-leak cross-BC read port) + tasks 4.2/4.6 (original) and the
// remodel-custom-field-group-association change (D2/D6): the group↔entity association now
// resolves via array-contains on `custom_field_group.entity_types` instead of a lookup on the
// retired `custom_field_group_entity` pivot.
// - resolveDefinition() maps the tools-internal definition into the consumer-shaped DTO
//   (id/key/type/scale/required/searchable/filterable/labelI18n) using canonical @api/graphql
//   types (no `as unknown as`).
// - A missing/soft-deleted definition rejects (NotFoundException), same style as
//   IIamClientReader.findByIdWithApplications (o-auth-client-reader.resolver.ts).
// - A definition whose custom_field_group is NOT associated (entityTypes does NOT contain the
//   requesting entityType) rejects too, even though the definition itself exists.
// - Resolution is FAIL-CLOSED (design.md D2): a group with NULL/empty entity_types never
//   resolves for any entityType — no `IS NULL OR` branch is added (that would flip the
//   semantics to "visible to all", the opposite of what this field means).

import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import {
  ToolsFindCustomFieldDefinitionByIdService,
  ToolsFindCustomFieldDefinitionService,
  ToolsGetCustomFieldDefinitionsService,
} from '@app/tools/custom-field-definition/index.js';
import {
  ToolsFindCustomFieldGroupService,
  ToolsGetCustomFieldGroupsService,
} from '@app/tools/custom-field-group/index.js';
import { ToolsGetCustomFieldOptionsService } from '@app/tools/custom-field-option/index.js';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ToolsCustomFieldDefinitionResolverService } from './tools-custom-field-definition-resolver.service.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const DEFINITION_ID = '5b6f9b3a-1c1f-4a9e-8b3a-1c1f4a9e8b3a';
const GROUP_ID = '9a1e2b3c-4d5e-6f70-8192-a3b4c5d6e7f8';
const ENTITY_TYPE = 'IamTag';

const rawDefinition = {
  id: DEFINITION_ID,
  rowId: 1,
  key: 'preferred_contact_method',
  groupId: GROUP_ID,
  labelI18n: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
  searchText: 'preferred contact method método de contacto preferido',
  translatedLocales: ['en', 'es'],
  type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
  scale: null,
  required: true,
  searchable: true,
  filterable: false,
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: null,
  deletedAt: null,
};

const associatedGroup = {
  id: GROUP_ID,
  entityTypes: [ENTITY_TYPE],
  deletedAt: null,
};

/**
 * Found writing the fixture e2e (complete-custom-fields-capability, group 5, T-163): every
 * `NotFoundException({message, translation, placeholders})` thrown by this adapter omitted
 * `statusCode` from its payload object. `@nestjs/apollo`'s `createTransformHttpErrorFn` only
 * attaches `extensions.originalError` (and the real 404 GraphQL error code) when
 * `exception.getResponse().statusCode` is truthy — NestJS's own `HttpException.createBody`
 * does NOT auto-inject `statusCode` for an object-shaped response. Both rejections were
 * silently masked to a generic 500 `INTERNAL_SERVER_ERROR` over GraphQL. Same fix and
 * convention as the custom-field-value service template (`statusCode: 400` there).
 */
async function expectNotFoundWithStatusCode(promise: Promise<unknown>): Promise<void> {
  await expect(promise).rejects.toThrow(NotFoundException);
  try {
    await promise;
    expect.fail('expected the promise to reject with NotFoundException');
  } catch (error) {
    expect(error).toBeInstanceOf(NotFoundException);
    expect((error as NotFoundException).getResponse()).toMatchObject({ statusCode: 404 });
  }
}

describe('ToolsCustomFieldDefinitionResolverService', () => {
  let resolver: ToolsCustomFieldDefinitionResolverService;

  const findByIdService = { main: vi.fn() };
  const findService = { main: vi.fn() };
  const findGroupService = { main: vi.fn() };
  const getGroupsService = { main: vi.fn() };
  const getDefinitionsService = { main: vi.fn() };
  const getOptionsService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsCustomFieldDefinitionResolverService,
        { provide: ToolsFindCustomFieldDefinitionByIdService, useValue: findByIdService },
        { provide: ToolsFindCustomFieldDefinitionService, useValue: findService },
        { provide: ToolsFindCustomFieldGroupService, useValue: findGroupService },
        { provide: ToolsGetCustomFieldGroupsService, useValue: getGroupsService },
        { provide: ToolsGetCustomFieldDefinitionsService, useValue: getDefinitionsService },
        { provide: ToolsGetCustomFieldOptionsService, useValue: getOptionsService },
      ],
    }).compile();

    resolver = module.get(ToolsCustomFieldDefinitionResolverService);
  });

  // ─── 4.2 — consumer-shaped DTO mapping ─────────────────────────────────────

  describe('resolveDefinition — DTO mapping', () => {
    it('maps the tools-internal definition to the minimal consumer-shaped DTO — would fail if it leaked groupId/searchText/rowId or any other supplier-only field', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupService.main.mockResolvedValue(associatedGroup);

      const result = await resolver.resolveDefinition(DEFINITION_ID, ENTITY_TYPE);

      expect(result).toEqual({
        id: DEFINITION_ID,
        key: 'preferred_contact_method',
        type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
        scale: null,
        required: true,
        searchable: true,
        filterable: false,
        labelI18n: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
      });
    });

    it('queries the definition by id via ToolsFindCustomFieldDefinitionByIdService', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupService.main.mockResolvedValue(associatedGroup);

      await resolver.resolveDefinition(DEFINITION_ID, ENTITY_TYPE);

      expect(findByIdService.main).toHaveBeenCalledWith(DEFINITION_ID, undefined, {
        repositoryOptions: undefined,
      });
    });

    it('throws NotFoundException with statusCode: 404 when the definition does not exist — never assumes a default', async () => {
      findByIdService.main.mockResolvedValue(null);

      await expectNotFoundWithStatusCode(resolver.resolveDefinition(DEFINITION_ID, ENTITY_TYPE));
      expect(findGroupService.main).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the definition is soft-deleted (deletedAt set) — the base repository does NOT auto-exclude soft-deleted rows, so this check would silently return stale/inactive metadata if removed', async () => {
      findByIdService.main.mockResolvedValue({
        ...rawDefinition,
        deletedAt: '2026-07-05T00:00:00.000Z',
      });

      await expect(resolver.resolveDefinition(DEFINITION_ID, ENTITY_TYPE)).rejects.toThrow(
        NotFoundException,
      );
      expect(findGroupService.main).not.toHaveBeenCalled();
    });
  });

  // ─── array-contains association check (remodel-custom-field-group-association) ──

  describe('resolveDefinition — array-contains group association', () => {
    it('checks the association by groupId + entityTypes array-contains via ToolsFindCustomFieldGroupService — plain `contains`, no `IS NULL OR` branch (fail-closed, design.md D2)', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupService.main.mockResolvedValue(associatedGroup);

      await resolver.resolveDefinition(DEFINITION_ID, ENTITY_TYPE);

      const callArg = findGroupService.main.mock.calls[0][0];
      expect(callArg).toEqual(
        expect.objectContaining({
          where: {
            id: { eq: GROUP_ID },
            entityTypes: { contains: ENTITY_TYPE },
          },
        }),
      );
      // The fail-closed semantics come from `contains` alone — asserting the exact `where`
      // shape above already proves no sibling `or`/`isNull` key was added; this is a second,
      // explicit guard against exactly that regression.
      expect(JSON.stringify(callArg)).not.toMatch(/isNull|IS NULL|\bor\b/i);
    });

    it('rejects with statusCode: 404 when the definition exists but its group is NOT associated with entityType (entityTypes does not contain it) — would pass silently if the association check were missing', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupService.main.mockResolvedValue(null);

      await expectNotFoundWithStatusCode(
        resolver.resolveDefinition(DEFINITION_ID, 'BusinessPartnerPortalBusinessPartner'),
      );
    });

    it('rejects when the associated group was soft-deleted — the base repository does NOT auto-exclude soft-deleted rows either, same gotcha as the definition itself', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupService.main.mockResolvedValue({
        ...associatedGroup,
        deletedAt: '2026-07-05T00:00:00.000Z',
      });

      await expect(resolver.resolveDefinition(DEFINITION_ID, ENTITY_TYPE)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('fail-closed: a group with NULL entity_types never resolves for any entityType (no matching row comes back from the array-contains query)', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      // A NULL/empty entity_types row never satisfies `@>` — the query returns nothing,
      // modelled here as the service resolving null (same as "no match").
      findGroupService.main.mockResolvedValue(null);

      await expect(resolver.resolveDefinition(DEFINITION_ID, ENTITY_TYPE)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ─── task 5.14/5.15 — listRequiredDefinitions ──────────────────────────────

  describe('listRequiredDefinitions', () => {
    const OTHER_GROUP_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

    const requiredDefinition = {
      ...rawDefinition,
      id: 'req-def-1',
      key: 'required_field',
      required: true,
    };
    const optionalDefinition = {
      ...rawDefinition,
      id: 'opt-def-1',
      key: 'optional_field',
      required: false,
    };

    it('resolves the groups whose entityTypes contains entityType (array-contains), then the required definitions among them', async () => {
      getGroupsService.main.mockResolvedValue([{ ...associatedGroup, id: GROUP_ID }]);
      getDefinitionsService.main.mockResolvedValue([requiredDefinition]);

      const result = await resolver.listRequiredDefinitions(ENTITY_TYPE);

      expect(getGroupsService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { entityTypes: { contains: ENTITY_TYPE } },
        }),
        undefined,
        { repositoryOptions: undefined },
      );
      expect(getDefinitionsService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            groupId: { in: [GROUP_ID] },
            required: { eq: true },
          }),
        }),
        undefined,
        { repositoryOptions: undefined },
      );
      expect(result).toEqual([
        {
          id: 'req-def-1',
          key: 'required_field',
          type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
          scale: null,
          required: true,
          searchable: true,
          filterable: false,
          labelI18n: rawDefinition.labelI18n,
        },
      ]);
    });

    it('never returns a non-required definition — would fail if the required filter were dropped', async () => {
      getGroupsService.main.mockResolvedValue([{ ...associatedGroup, id: GROUP_ID }]);
      getDefinitionsService.main.mockResolvedValue([requiredDefinition, optionalDefinition]);

      const result = await resolver.listRequiredDefinitions(ENTITY_TYPE);

      expect(result.map((definition) => definition.id)).toEqual(['req-def-1']);
    });

    it('excludes soft-deleted definitions even if the repository returns them', async () => {
      getGroupsService.main.mockResolvedValue([{ ...associatedGroup, id: GROUP_ID }]);
      getDefinitionsService.main.mockResolvedValue([
        requiredDefinition,
        { ...requiredDefinition, id: 'req-def-deleted', deletedAt: '2026-07-05T00:00:00.000Z' },
      ]);

      const result = await resolver.listRequiredDefinitions(ENTITY_TYPE);

      expect(result.map((definition) => definition.id)).toEqual(['req-def-1']);
    });

    it('returns an empty array when no group is associated with entityType (fail-closed) — never throws', async () => {
      getGroupsService.main.mockResolvedValue([]);

      const result = await resolver.listRequiredDefinitions(ENTITY_TYPE);

      expect(result).toEqual([]);
      expect(getDefinitionsService.main).not.toHaveBeenCalled();
    });

    it('excludes soft-deleted groups from the associated-groups set', async () => {
      getGroupsService.main.mockResolvedValue([
        { ...associatedGroup, id: GROUP_ID },
        {
          ...associatedGroup,
          id: OTHER_GROUP_ID,
          deletedAt: '2026-07-05T00:00:00.000Z',
        },
      ]);
      getDefinitionsService.main.mockResolvedValue([requiredDefinition]);

      await resolver.listRequiredDefinitions(ENTITY_TYPE);

      expect(getDefinitionsService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ groupId: { in: [GROUP_ID] } }),
        }),
        undefined,
        { repositoryOptions: undefined },
      );
    });
  });

  // ─── cross-entity isolation (task 7.2, pilot: iam/tag) ─────────────────────

  describe('cross-entity isolation — removing IamTag from entityTypes does not affect other entities', () => {
    it('a group associated to BOTH IamTag and IamAccount still resolves for IamAccount after IamTag is removed from entityTypes', async () => {
      // Simulates the group's entity_types going from ['IamTag', 'IamAccount']
      // to ['IamAccount'] (IamTag removed): the array-contains query for
      // 'IamTag' now matches nothing, while the SAME group still matches for
      // 'IamAccount' — the association is per-entityType, not per-group.
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupService.main.mockImplementation((query: { where: { entityTypes: unknown } }) => {
        const contains = (query.where.entityTypes as { contains: string }).contains;
        return Promise.resolve(contains === 'IamAccount' ? associatedGroup : null);
      });

      await expect(resolver.resolveDefinition(DEFINITION_ID, 'IamTag')).rejects.toThrow(
        NotFoundException,
      );
      await expect(resolver.resolveDefinition(DEFINITION_ID, 'IamAccount')).resolves.toBeDefined();
    });
  });

  // ─── listActiveOptionIds (judgment-day Round 1, issue 3) ───────────────────

  describe('listActiveOptionIds', () => {
    it('queries options by definitionId and returns their ids', async () => {
      getOptionsService.main.mockResolvedValue([
        { id: 'opt-1', deletedAt: null },
        { id: 'opt-2', deletedAt: null },
      ]);

      const result = await resolver.listActiveOptionIds(DEFINITION_ID);

      expect(getOptionsService.main).toHaveBeenCalledWith(
        expect.objectContaining({ where: { definitionId: { eq: DEFINITION_ID } } }),
        undefined,
        { repositoryOptions: undefined },
      );
      expect(result).toEqual(['opt-1', 'opt-2']);
    });

    it('excludes soft-deleted options — the base repository does NOT auto-exclude deletedAt', async () => {
      getOptionsService.main.mockResolvedValue([
        { id: 'opt-1', deletedAt: null },
        { id: 'opt-deleted', deletedAt: '2026-07-05T00:00:00.000Z' },
      ]);

      const result = await resolver.listActiveOptionIds(DEFINITION_ID);

      expect(result).toEqual(['opt-1']);
    });

    it('returns an empty array when the definition has no options', async () => {
      getOptionsService.main.mockResolvedValue([]);

      const result = await resolver.listActiveOptionIds(DEFINITION_ID);

      expect(result).toEqual([]);
    });
  });

  // ─── T-164 — key-based resolution (programmatic write path) ────────────────

  describe('resolveDefinitionByKey', () => {
    it('looks the definition up by its immutable key and maps it to the same snapshot resolveDefinition returns', async () => {
      findService.main.mockResolvedValue(rawDefinition);
      findGroupService.main.mockResolvedValue(associatedGroup);

      const result = await resolver.resolveDefinitionByKey('preferred_contact_method', ENTITY_TYPE);

      expect(findService.main).toHaveBeenCalledWith(
        { where: { key: { eq: 'preferred_contact_method' } } },
        undefined,
        { repositoryOptions: undefined },
      );
      expect(result).toEqual(await resolver.resolveDefinition(DEFINITION_ID, ENTITY_TYPE));
    });

    it('rejects an unknown key with statusCode: 404 and the key-specific translation', async () => {
      findService.main.mockResolvedValue(null);

      await expectNotFoundWithStatusCode(resolver.resolveDefinitionByKey('missing', ENTITY_TYPE));
      await expect(resolver.resolveDefinitionByKey('missing', ENTITY_TYPE)).rejects.toMatchObject({
        response: {
          translation: 'tools.error.customFieldDefinitionKeyNotFound',
          placeholders: { key: 'missing' },
        },
      });
      expect(findGroupService.main).not.toHaveBeenCalled();
    });

    it('rejects a soft-deleted definition found by key', async () => {
      findService.main.mockResolvedValue({
        ...rawDefinition,
        deletedAt: '2026-07-05T00:00:00.000Z',
      });

      await expectNotFoundWithStatusCode(
        resolver.resolveDefinitionByKey('preferred_contact_method', ENTITY_TYPE),
      );
    });

    it('rejects a key whose group is not associated with entityType — same fail-closed check as resolveDefinition', async () => {
      findService.main.mockResolvedValue(rawDefinition);
      findGroupService.main.mockResolvedValue(null);

      await expectNotFoundWithStatusCode(
        resolver.resolveDefinitionByKey('preferred_contact_method', 'OtherEntity'),
      );
      expect(findGroupService.main).toHaveBeenCalledWith(
        { where: { id: { eq: GROUP_ID }, entityTypes: { contains: 'OtherEntity' } } },
        undefined,
        { repositoryOptions: undefined },
      );
    });
  });

  describe('listActiveDefinitions', () => {
    it('returns every live definition of the groups associated with entityType, required or not', async () => {
      getGroupsService.main.mockResolvedValue([{ ...associatedGroup, id: GROUP_ID }]);
      getDefinitionsService.main.mockResolvedValue([
        { ...rawDefinition, id: 'def-1', key: 'one', required: true },
        { ...rawDefinition, id: 'def-2', key: 'two', required: false },
        { ...rawDefinition, id: 'def-3', key: 'gone', deletedAt: '2026-07-05T00:00:00.000Z' },
      ]);

      const result = await resolver.listActiveDefinitions(ENTITY_TYPE);

      expect(getDefinitionsService.main).toHaveBeenCalledWith(
        { where: { groupId: { in: [GROUP_ID] } } },
        undefined,
        { repositoryOptions: undefined },
      );
      expect(result.map((definition) => definition.key)).toEqual(['one', 'two']);
    });

    it('orders by definition sort ascending with NULLs last, then by key', async () => {
      getGroupsService.main.mockResolvedValue([associatedGroup]);
      getDefinitionsService.main.mockResolvedValue([
        { ...rawDefinition, id: 'd1', key: 'b_unsorted', sort: null },
        { ...rawDefinition, id: 'd2', key: 'z_second', sort: 2 },
        { ...rawDefinition, id: 'd3', key: 'a_unsorted', sort: null },
        { ...rawDefinition, id: 'd4', key: 'y_second', sort: 2 },
        { ...rawDefinition, id: 'd5', key: 'm_first', sort: 1 },
      ]);

      const result = await resolver.listActiveDefinitions(ENTITY_TYPE);

      expect(result.map((definition) => definition.key)).toEqual([
        'm_first',
        'y_second',
        'z_second',
        'a_unsorted',
        'b_unsorted',
      ]);
    });

    it('returns an empty array when no live group is associated (fail-closed)', async () => {
      getGroupsService.main.mockResolvedValue([
        { ...associatedGroup, deletedAt: '2026-07-05T00:00:00.000Z' },
      ]);

      expect(await resolver.listActiveDefinitions(ENTITY_TYPE)).toEqual([]);
      expect(getDefinitionsService.main).not.toHaveBeenCalled();
    });
  });

  describe('listActiveOptions', () => {
    it('returns the live options of the definition as id, code and labelI18n, ordered by code', async () => {
      getOptionsService.main.mockResolvedValue([
        { id: 'o2', definitionId: DEFINITION_ID, code: 'B', labelI18n: { en: 'Bee' }, rowId: 2 },
        { id: 'o1', definitionId: DEFINITION_ID, code: 'A', labelI18n: null, rowId: 1 },
        {
          id: 'o3',
          definitionId: DEFINITION_ID,
          code: 'GONE',
          labelI18n: { en: 'Gone' },
          deletedAt: '2026-07-05T00:00:00.000Z',
        },
      ]);

      const result = await resolver.listActiveOptions(DEFINITION_ID);

      expect(getOptionsService.main).toHaveBeenCalledWith(
        { where: { definitionId: { eq: DEFINITION_ID } } },
        undefined,
        { repositoryOptions: undefined },
      );
      expect(result).toEqual([
        { id: 'o1', code: 'A', labelI18n: null },
        { id: 'o2', code: 'B', labelI18n: { en: 'Bee' } },
      ]);
    });
  });

  // ─── every lookup runs on the caller's transaction ─────────────────────────

  describe('repositoryOptions', () => {
    const repositoryOptions = { transaction: { name: 'caller-tx' } };
    const handlerMeta = { repositoryOptions };

    beforeEach(() => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findService.main.mockResolvedValue(rawDefinition);
      findGroupService.main.mockResolvedValue(associatedGroup);
      getGroupsService.main.mockResolvedValue([associatedGroup]);
      getDefinitionsService.main.mockResolvedValue([rawDefinition]);
      getOptionsService.main.mockResolvedValue([]);
    });

    it('passes them to every service each method calls — a dropped transaction would take a second pooled connection', async () => {
      await resolver.resolveDefinition(DEFINITION_ID, ENTITY_TYPE, repositoryOptions);
      await resolver.resolveDefinitionByKey(
        'preferred_contact_method',
        ENTITY_TYPE,
        repositoryOptions,
      );
      await resolver.listRequiredDefinitions(ENTITY_TYPE, repositoryOptions);
      await resolver.listActiveDefinitions(ENTITY_TYPE, repositoryOptions);
      await resolver.listActiveOptionIds(DEFINITION_ID, repositoryOptions);
      await resolver.listActiveOptions(DEFINITION_ID, repositoryOptions);

      for (const service of [
        findByIdService,
        findService,
        findGroupService,
        getGroupsService,
        getDefinitionsService,
        getOptionsService,
      ]) {
        expect(service.main).toHaveBeenCalled();
        for (const call of service.main.mock.calls) {
          expect(call[2]).toEqual(handlerMeta);
        }
      }
    });
  });

  // ─── type conformance ───────────────────────────────────────────────────────

  describe('type conformance', () => {
    it('adapter implements IToolsCustomFieldDefinitionReader contract (resolveDefinition present)', () => {
      expect(typeof resolver.resolveDefinition).toBe('function');
    });

    it('adapter implements the listRequiredDefinitions contract (task 5.14/5.15)', () => {
      expect(typeof resolver.listRequiredDefinitions).toBe('function');
    });

    it('adapter implements the listActiveOptionIds contract (issue 3)', () => {
      expect(typeof resolver.listActiveOptionIds).toBe('function');
    });
  });
});
