// TDD — RED phase for ToolsCustomFieldDefinitionReaderAdapter
//
// Covers design.md D1 (zero-leak cross-BC read port) + tasks 4.2 and 4.6:
// - resolveDefinition() maps the tools-internal definition into the
//   consumer-shaped DTO (id/key/type/scale/required/searchable/filterable/
//   labelI18N) using canonical @api/graphql types (no `as unknown as`).
// - A missing/soft-deleted definition rejects (NotFoundException), same style
//   as IIamClientReader.findByIdWithApplications (o-auth-client-reader.adapter.ts).
// - A definition whose custom_field_group is NOT associated (via
//   custom_field_group_entity) with the requesting entityType rejects too,
//   even though the definition itself exists (task 4.6).

import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql';
import {
  ToolsFindCustomFieldDefinitionByIdService,
  ToolsGetCustomFieldDefinitionsService,
} from '@app/tools/custom-field-definition';
import {
  ToolsFindCustomFieldGroupEntityService,
  ToolsGetCustomFieldGroupEntitiesService,
} from '@app/tools/custom-field-group-entity';
import { ToolsGetCustomFieldOptionsService } from '@app/tools/custom-field-option';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ToolsCustomFieldDefinitionReaderAdapter } from './tools-custom-field-definition-reader.adapter';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const DEFINITION_ID = '5b6f9b3a-1c1f-4a9e-8b3a-1c1f4a9e8b3a';
const GROUP_ID = '9a1e2b3c-4d5e-6f70-8192-a3b4c5d6e7f8';
const ENTITY_TYPE = 'IamTag';

const rawDefinition = {
  id: DEFINITION_ID,
  rowId: 1,
  key: 'preferred_contact_method',
  groupId: GROUP_ID,
  labelI18N: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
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

const associatedGroupEntity = {
  id: 'group-entity-uuid',
  groupId: GROUP_ID,
  entityType: ENTITY_TYPE,
};

describe('ToolsCustomFieldDefinitionReaderAdapter', () => {
  let adapter: ToolsCustomFieldDefinitionReaderAdapter;

  const findByIdService = { main: jest.fn() };
  const findGroupEntityService = { main: jest.fn() };
  const getGroupEntitiesService = { main: jest.fn() };
  const getDefinitionsService = { main: jest.fn() };
  const getOptionsService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsCustomFieldDefinitionReaderAdapter,
        { provide: ToolsFindCustomFieldDefinitionByIdService, useValue: findByIdService },
        { provide: ToolsFindCustomFieldGroupEntityService, useValue: findGroupEntityService },
        { provide: ToolsGetCustomFieldGroupEntitiesService, useValue: getGroupEntitiesService },
        { provide: ToolsGetCustomFieldDefinitionsService, useValue: getDefinitionsService },
        { provide: ToolsGetCustomFieldOptionsService, useValue: getOptionsService },
      ],
    }).compile();

    adapter = module.get(ToolsCustomFieldDefinitionReaderAdapter);
  });

  // ─── 4.2 — consumer-shaped DTO mapping ─────────────────────────────────────

  describe('resolveDefinition — DTO mapping', () => {
    it('maps the tools-internal definition to the minimal consumer-shaped DTO — would fail if it leaked groupId/searchText/rowId or any other supplier-only field', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupEntityService.main.mockResolvedValue(associatedGroupEntity);

      const result = await adapter.resolveDefinition(DEFINITION_ID, ENTITY_TYPE);

      expect(result).toEqual({
        id: DEFINITION_ID,
        key: 'preferred_contact_method',
        type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
        scale: null,
        required: true,
        searchable: true,
        filterable: false,
        labelI18N: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
      });
    });

    it('queries the definition by id via ToolsFindCustomFieldDefinitionByIdService', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupEntityService.main.mockResolvedValue(associatedGroupEntity);

      await adapter.resolveDefinition(DEFINITION_ID, ENTITY_TYPE);

      expect(findByIdService.main).toHaveBeenCalledWith(DEFINITION_ID);
    });

    it('throws NotFoundException when the definition does not exist — never assumes a default', async () => {
      findByIdService.main.mockResolvedValue(null);

      await expect(adapter.resolveDefinition(DEFINITION_ID, ENTITY_TYPE)).rejects.toThrow(
        NotFoundException,
      );
      expect(findGroupEntityService.main).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the definition is soft-deleted (deletedAt set) — the base repository does NOT auto-exclude soft-deleted rows, so this check would silently return stale/inactive metadata if removed', async () => {
      findByIdService.main.mockResolvedValue({
        ...rawDefinition,
        deletedAt: '2026-07-05T00:00:00.000Z',
      });

      await expect(adapter.resolveDefinition(DEFINITION_ID, ENTITY_TYPE)).rejects.toThrow(
        NotFoundException,
      );
      expect(findGroupEntityService.main).not.toHaveBeenCalled();
    });
  });

  // ─── 4.6 — group-entity association check ──────────────────────────────────

  describe('resolveDefinition — group-entity association (task 4.6)', () => {
    it('checks the association by groupId + entityType via ToolsFindCustomFieldGroupEntityService', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupEntityService.main.mockResolvedValue(associatedGroupEntity);

      await adapter.resolveDefinition(DEFINITION_ID, ENTITY_TYPE);

      expect(findGroupEntityService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            groupId: { eq: GROUP_ID },
            entityType: { eq: ENTITY_TYPE },
          }),
        }),
      );
    });

    it('rejects when the definition exists but its group is NOT associated with entityType — would pass silently if the association check were missing', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupEntityService.main.mockResolvedValue(null);

      await expect(
        adapter.resolveDefinition(DEFINITION_ID, 'BusinessPartnerPortalBusinessPartner'),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects when the group-entity association was soft-deleted (disassociated) — the base repository does NOT auto-exclude soft-deleted rows either, same gotcha as the definition itself', async () => {
      findByIdService.main.mockResolvedValue(rawDefinition);
      findGroupEntityService.main.mockResolvedValue({
        ...associatedGroupEntity,
        deletedAt: '2026-07-05T00:00:00.000Z',
      });

      await expect(adapter.resolveDefinition(DEFINITION_ID, ENTITY_TYPE)).rejects.toThrow(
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

    it('resolves the groups associated with entityType, then the required definitions among them', async () => {
      getGroupEntitiesService.main.mockResolvedValue([
        { ...associatedGroupEntity, groupId: GROUP_ID },
      ]);
      getDefinitionsService.main.mockResolvedValue([requiredDefinition]);

      const result = await adapter.listRequiredDefinitions(ENTITY_TYPE);

      expect(getGroupEntitiesService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ entityType: { eq: ENTITY_TYPE } }),
        }),
      );
      expect(getDefinitionsService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            groupId: { in: [GROUP_ID] },
            required: { eq: true },
          }),
        }),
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
          labelI18N: rawDefinition.labelI18N,
        },
      ]);
    });

    it('never returns a non-required definition — would fail if the required filter were dropped', async () => {
      getGroupEntitiesService.main.mockResolvedValue([
        { ...associatedGroupEntity, groupId: GROUP_ID },
      ]);
      getDefinitionsService.main.mockResolvedValue([requiredDefinition, optionalDefinition]);

      const result = await adapter.listRequiredDefinitions(ENTITY_TYPE);

      expect(result.map((definition) => definition.id)).toEqual(['req-def-1']);
    });

    it('excludes soft-deleted definitions even if the repository returns them', async () => {
      getGroupEntitiesService.main.mockResolvedValue([
        { ...associatedGroupEntity, groupId: GROUP_ID },
      ]);
      getDefinitionsService.main.mockResolvedValue([
        requiredDefinition,
        { ...requiredDefinition, id: 'req-def-deleted', deletedAt: '2026-07-05T00:00:00.000Z' },
      ]);

      const result = await adapter.listRequiredDefinitions(ENTITY_TYPE);

      expect(result.map((definition) => definition.id)).toEqual(['req-def-1']);
    });

    it('returns an empty array when no group is associated with entityType — never throws', async () => {
      getGroupEntitiesService.main.mockResolvedValue([]);

      const result = await adapter.listRequiredDefinitions(ENTITY_TYPE);

      expect(result).toEqual([]);
      expect(getDefinitionsService.main).not.toHaveBeenCalled();
    });

    it('excludes soft-deleted (disassociated) group-entity rows from the associated-groups set', async () => {
      getGroupEntitiesService.main.mockResolvedValue([
        { ...associatedGroupEntity, groupId: GROUP_ID },
        {
          ...associatedGroupEntity,
          groupId: OTHER_GROUP_ID,
          deletedAt: '2026-07-05T00:00:00.000Z',
        },
      ]);
      getDefinitionsService.main.mockResolvedValue([requiredDefinition]);

      await adapter.listRequiredDefinitions(ENTITY_TYPE);

      expect(getDefinitionsService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ groupId: { in: [GROUP_ID] } }),
        }),
      );
    });
  });

  // ─── listActiveOptionIds (judgment-day Round 1, issue 3) ───────────────────

  describe('listActiveOptionIds', () => {
    it('queries options by definitionId and returns their ids', async () => {
      getOptionsService.main.mockResolvedValue([
        { id: 'opt-1', deletedAt: null },
        { id: 'opt-2', deletedAt: null },
      ]);

      const result = await adapter.listActiveOptionIds(DEFINITION_ID);

      expect(getOptionsService.main).toHaveBeenCalledWith(
        expect.objectContaining({ where: { definitionId: { eq: DEFINITION_ID } } }),
      );
      expect(result).toEqual(['opt-1', 'opt-2']);
    });

    it('excludes soft-deleted options — the base repository does NOT auto-exclude deletedAt', async () => {
      getOptionsService.main.mockResolvedValue([
        { id: 'opt-1', deletedAt: null },
        { id: 'opt-deleted', deletedAt: '2026-07-05T00:00:00.000Z' },
      ]);

      const result = await adapter.listActiveOptionIds(DEFINITION_ID);

      expect(result).toEqual(['opt-1']);
    });

    it('returns an empty array when the definition has no options', async () => {
      getOptionsService.main.mockResolvedValue([]);

      const result = await adapter.listActiveOptionIds(DEFINITION_ID);

      expect(result).toEqual([]);
    });
  });

  // ─── type conformance ───────────────────────────────────────────────────────

  describe('type conformance', () => {
    it('adapter implements IIamCustomFieldDefinitionReader contract (resolveDefinition present)', () => {
      expect(typeof adapter.resolveDefinition).toBe('function');
    });

    it('adapter implements the listRequiredDefinitions contract (task 5.14/5.15)', () => {
      expect(typeof adapter.listRequiredDefinitions).toBe('function');
    });

    it('adapter implements the listActiveOptionIds contract (issue 3)', () => {
      expect(typeof adapter.listActiveOptionIds).toBe('function');
    });
  });
});
