import {
  ToolsCustomFieldDefinitionTypeEnum,
  type ToolsCreateCustomFieldDefinitionInput,
  type ToolsCreateCustomFieldGroupInput,
} from '@api/graphql.js';
import { ToolsCreateCustomFieldDefinitionsHandler } from '@app/tools/custom-field-definition/index.js';
import {
  ToolsCreateCustomFieldGroupHandler,
  ToolsGetCustomFieldGroupsService,
} from '@app/tools/custom-field-group/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsCustomFieldSeederAdapter } from './tools-custom-field-seeder.adapter.js';

const GROUP_ID = '5f6b1b0e-3c1c-4c43-9d0a-0d1f1b8f6a11';

const group: ToolsCreateCustomFieldGroupInput = {
  id: GROUP_ID,
  code: 'fixtureGroup',
  labelI18n: { en: 'Fixture group' },
  isTab: false,
  entityTypes: ['FixtureEntity'],
};

const definitions: ToolsCreateCustomFieldDefinitionInput[] = [
  {
    id: '0a0a0a0a-0000-4000-8000-000000000001',
    key: 'fixtureKey',
    groupId: GROUP_ID,
    type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
    required: false,
    searchable: false,
    filterable: false,
  },
];

describe('ToolsCustomFieldSeederAdapter', () => {
  const TX = { marker: 'TX' };
  let adapter: ToolsCustomFieldSeederAdapter;
  let getGroups: { main: Mock };
  let groupHandler: { main: Mock };
  let definitionsHandler: { main: Mock };
  let db: { transaction: Mock };
  let sequence: string[];

  beforeEach(async () => {
    sequence = [];
    getGroups = { main: vi.fn().mockResolvedValue([]) };
    groupHandler = {
      main: vi.fn().mockImplementation(async () => {
        sequence.push('group');
      }),
    };
    definitionsHandler = {
      main: vi.fn().mockImplementation(async () => {
        sequence.push('definitions');
        return true;
      }),
    };
    db = {
      transaction: vi.fn().mockImplementation(async (callback: (tx: unknown) => Promise<void>) => {
        sequence.push('begin');
        await callback(TX);
        sequence.push('commit');
      }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCustomFieldSeederAdapter,
        { provide: ToolsGetCustomFieldGroupsService, useValue: getGroups },
        { provide: ToolsCreateCustomFieldGroupHandler, useValue: groupHandler },
        { provide: ToolsCreateCustomFieldDefinitionsHandler, useValue: definitionsHandler },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    adapter = moduleRef.get(ToolsCustomFieldSeederAdapter);
  });

  describe('seedGroup when the group does not exist', () => {
    it('creates the group and its definitions inside ONE transaction and returns true', async () => {
      const wrote = await adapter.seedGroup(group, definitions);

      expect(wrote).toBe(true);
      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(sequence).toEqual(['begin', 'group', 'definitions', 'commit']);
    });

    it('hands the transaction handle to both writes through repositoryOptions', async () => {
      await adapter.seedGroup(group, definitions);

      expect(groupHandler.main).toHaveBeenCalledWith(
        group,
        expect.objectContaining({ repositoryOptions: { transaction: TX } }),
      );
      expect(definitionsHandler.main).toHaveBeenCalledWith(
        definitions,
        expect.objectContaining({ repositoryOptions: { transaction: TX } }),
      );
    });

    it('looks the group up by its literal id', async () => {
      await adapter.seedGroup(group, definitions);

      expect(getGroups.main).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: { eq: GROUP_ID } } }),
      );
    });

    it('lets a failing definition write abort the whole seeding (the transaction rolls back)', async () => {
      definitionsHandler.main.mockRejectedValue(new Error('definition insert failed'));

      await expect(adapter.seedGroup(group, definitions)).rejects.toThrow(
        'definition insert failed',
      );
      expect(sequence).not.toContain('commit');
    });
  });

  describe('seedGroup when the group already exists', () => {
    beforeEach(() => {
      getGroups.main.mockResolvedValue([{ id: GROUP_ID }]);
    });

    it('writes nothing, opens no transaction and returns false', async () => {
      const wrote = await adapter.seedGroup(group, definitions);

      expect(wrote).toBe(false);
      expect(db.transaction).not.toHaveBeenCalled();
      expect(groupHandler.main).not.toHaveBeenCalled();
      expect(definitionsHandler.main).not.toHaveBeenCalled();
    });
  });
});
