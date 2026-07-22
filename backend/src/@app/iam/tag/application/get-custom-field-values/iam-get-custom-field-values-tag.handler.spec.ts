// TDD — tasks 5.16/5.17 (design.md D6 lifecycle / FIX F5): soft-deleting a definition with
// persisted values, or disassociating its group from the entity, RETAINS the value row and
// merely stops it from surfacing (never destroys it); re-associating/re-activating re-surfaces it.
// This handler drives that behaviour entirely through `resolveDefinition`'s existing NotFoundException
// (Group 4) — no new adapter logic needed, just correct consumption here: skip on NotFound, don't
// propagate it for the whole list.
import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql';
import { IAM_CUSTOM_FIELD_DEFINITION_READER } from '@bridges/iam/custom-field';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { IamDrizzleTagCustomFieldValueRepository } from '../../infrastructure/drizzle/iam-drizzle-tag-custom-field-value.repository';
import { IamGetCustomFieldValuesTagHandler } from './iam-get-custom-field-values-tag.handler';

const TAG_ID = '11111111-1111-1111-1111-111111111111';
const VISIBLE_DEFINITION_ID = '22222222-2222-2222-2222-222222222222';
const HIDDEN_DEFINITION_ID = '33333333-3333-3333-3333-333333333333';

const visibleRow = {
  id: 'row-1',
  rowId: 1,
  tagId: TAG_ID,
  definitionId: VISIBLE_DEFINITION_ID,
  valueText: 'hello',
  valueNumber: null,
  valueDate: null,
  valueBoolean: null,
  valueOptionId: null,
  valueOptionIds: null,
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: null,
};

const hiddenRow = {
  ...visibleRow,
  id: 'row-2',
  rowId: 2,
  definitionId: HIDDEN_DEFINITION_ID,
  valueText: 'orphaned but retained',
};

const visibleDefinition = {
  id: VISIBLE_DEFINITION_ID,
  key: 'notes',
  type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
  scale: null,
  required: false,
  searchable: true,
  filterable: true,
  labelI18n: null,
};

describe('IamGetCustomFieldValuesTagHandler', () => {
  let handler: IamGetCustomFieldValuesTagHandler;

  const definitionReader = { resolveDefinition: jest.fn(), listRequiredDefinitions: jest.fn() };
  const repository = { get: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamGetCustomFieldValuesTagHandler,
        { provide: IAM_CUSTOM_FIELD_DEFINITION_READER, useValue: definitionReader },
        { provide: IamDrizzleTagCustomFieldValueRepository, useValue: repository },
      ],
    }).compile();

    handler = module.get(IamGetCustomFieldValuesTagHandler);
  });

  it('fetches value rows scoped to tagId', async () => {
    repository.get.mockResolvedValue([]);

    await handler.main(TAG_ID);

    expect(repository.get).toHaveBeenCalledWith(
      expect.objectContaining({
        queryStatement: expect.objectContaining({ where: { tagId: { eq: TAG_ID } } }),
      }),
    );
  });

  it('surfaces a value whose definition resolves normally, with the resolved definition attached', async () => {
    repository.get.mockResolvedValue([visibleRow]);
    definitionReader.resolveDefinition.mockResolvedValue(visibleDefinition);

    const result = await handler.main(TAG_ID);

    expect(result).toEqual([{ ...visibleRow, definition: visibleDefinition }]);
  });

  // ─── 5.16/5.17 — retain + hide ──────────────────────────────────────────────

  it('hides (omits) a value whose definition is soft-deleted, but does not throw for the rest of the list', async () => {
    repository.get.mockResolvedValue([visibleRow, hiddenRow]);
    definitionReader.resolveDefinition.mockImplementation((definitionId: string) => {
      if (definitionId === HIDDEN_DEFINITION_ID) {
        return Promise.reject(new NotFoundException('soft-deleted definition'));
      }
      return Promise.resolve(visibleDefinition);
    });

    const result = await handler.main(TAG_ID);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ ...visibleRow, definition: visibleDefinition });
  });

  it('hides (omits) a value whose group was disassociated from the entity (same NotFoundException path)', async () => {
    repository.get.mockResolvedValue([hiddenRow]);
    definitionReader.resolveDefinition.mockRejectedValue(
      new NotFoundException('group not associated with entityType'),
    );

    const result = await handler.main(TAG_ID);

    expect(result).toEqual([]);
    // the underlying row was never deleted — the repository is never asked to remove anything
    expect(repository.get).toHaveBeenCalledTimes(1);
  });

  it('re-surfaces a previously hidden value once its definition resolves again (re-association/re-activation)', async () => {
    repository.get.mockResolvedValue([hiddenRow]);
    definitionReader.resolveDefinition.mockResolvedValue(visibleDefinition);

    const result = await handler.main(TAG_ID);

    expect(result).toEqual([{ ...hiddenRow, definition: visibleDefinition }]);
  });

  it('propagates a non-NotFound error from the port instead of silently hiding the value', async () => {
    repository.get.mockResolvedValue([visibleRow]);
    definitionReader.resolveDefinition.mockRejectedValue(new Error('unexpected failure'));

    await expect(handler.main(TAG_ID)).rejects.toThrow('unexpected failure');
  });
});
