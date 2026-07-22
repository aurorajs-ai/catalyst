// TDD — tasks 5.4/5.5 (routing), 5.12/5.13 (invalid/inactive definitionId rejects explicitly),
// 5.14/5.15 (F3 — required at value-submission boundary), option-membership validation + the
// single-transaction upsert batch (judgment-day Round 1, issues 3/4).
import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { IAM_CUSTOM_FIELD_DEFINITION_READER } from '@bridges/iam/custom-field';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { IamDrizzleTagCustomFieldValueRepository } from '../../infrastructure/drizzle/iam-drizzle-tag-custom-field-value.repository';
import { IamSubmitCustomFieldValuesTagHandler } from './iam-submit-custom-field-values-tag.handler';

const TAG_ID = '11111111-1111-1111-1111-111111111111';
const TEXT_DEFINITION_ID = '22222222-2222-2222-2222-222222222222';
const REQUIRED_DEFINITION_ID = '33333333-3333-3333-3333-333333333333';
const SELECT_DEFINITION_ID = '44444444-4444-4444-4444-444444444444';
const MULTISELECT_DEFINITION_ID = '55555555-5555-5555-5555-555555555555';

const textDefinition = {
  id: TEXT_DEFINITION_ID,
  key: 'notes',
  type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
  scale: null,
  required: false,
  searchable: true,
  filterable: true,
  labelI18n: null,
};

const requiredDefinition = {
  id: REQUIRED_DEFINITION_ID,
  key: 'preferred_contact_method',
  type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
  scale: null,
  required: true,
  searchable: true,
  filterable: false,
  labelI18n: null,
};

const selectDefinition = {
  id: SELECT_DEFINITION_ID,
  key: 'status',
  type: ToolsCustomFieldDefinitionTypeEnum.SELECT,
  scale: null,
  required: false,
  searchable: true,
  filterable: true,
  labelI18n: null,
};

const multiselectDefinition = {
  id: MULTISELECT_DEFINITION_ID,
  key: 'regions',
  type: ToolsCustomFieldDefinitionTypeEnum.MULTISELECT,
  scale: null,
  required: false,
  searchable: true,
  filterable: true,
  labelI18n: null,
};

const requiredMultiselectDefinition = {
  ...multiselectDefinition,
  required: true,
};

describe('IamSubmitCustomFieldValuesTagHandler', () => {
  let handler: IamSubmitCustomFieldValuesTagHandler;

  const definitionReader = {
    resolveDefinition: jest.fn(),
    listRequiredDefinitions: jest.fn(),
    listActiveOptionIds: jest.fn(),
  };
  const repository = { upsertByTagAndDefinition: jest.fn() };
  const db = {
    transaction: jest.fn((callback: (tx: unknown) => Promise<unknown>) => callback('tx-handle')),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    definitionReader.listRequiredDefinitions.mockResolvedValue([]);
    definitionReader.resolveDefinition.mockResolvedValue(textDefinition);
    definitionReader.listActiveOptionIds.mockResolvedValue([]);
    db.transaction.mockImplementation((callback: (tx: unknown) => Promise<unknown>) =>
      callback('tx-handle'),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamSubmitCustomFieldValuesTagHandler,
        { provide: IAM_CUSTOM_FIELD_DEFINITION_READER, useValue: definitionReader },
        { provide: IamDrizzleTagCustomFieldValueRepository, useValue: repository },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    handler = module.get(IamSubmitCustomFieldValuesTagHandler);
  });

  // ─── 5.4/5.5 — routing through to the repository ───────────────────────────

  it('resolves each submitted definition scoped to entityType "IamTag" and upserts the routed value', async () => {
    definitionReader.resolveDefinition.mockResolvedValue(textDefinition);

    await handler.main({
      tagId: TAG_ID,
      values: [{ definitionId: TEXT_DEFINITION_ID, value: 'hello' }],
    });

    expect(definitionReader.resolveDefinition).toHaveBeenCalledWith(TEXT_DEFINITION_ID, 'IamTag');
    expect(repository.upsertByTagAndDefinition).toHaveBeenCalledWith(
      expect.objectContaining({
        tagId: TAG_ID,
        definitionId: TEXT_DEFINITION_ID,
        valueText: 'hello',
        valueNumber: null,
        valueDate: null,
        valueBoolean: null,
        valueOptionId: null,
        valueOptionIds: null,
      }),
      // Every upsert joins the single transaction opened around the batch (issue 4).
      { repositoryOptions: { transaction: 'tx-handle' } },
    );
  });

  // ─── 5.12/5.13 — unknown/deactivated definitionId rejects explicitly ───────

  it("propagates the port's NotFoundException for an unknown/deactivated definitionId — never a silent default", async () => {
    definitionReader.resolveDefinition.mockRejectedValue(
      new NotFoundException('ToolsCustomFieldDefinition not found'),
    );

    await expect(
      handler.main({ tagId: TAG_ID, values: [{ definitionId: 'missing-id', value: 'x' }] }),
    ).rejects.toThrow(NotFoundException);

    expect(repository.upsertByTagAndDefinition).not.toHaveBeenCalled();
  });

  // ─── 5.14/5.15 — required enforcement at the submission boundary (F3) ──────

  it('rejects a submission that omits a required definition of an associated group', async () => {
    definitionReader.listRequiredDefinitions.mockResolvedValue([requiredDefinition]);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: TEXT_DEFINITION_ID, value: 'hello' }],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(repository.upsertByTagAndDefinition).not.toHaveBeenCalled();
  });

  it('rejects a submission that sends null for a required definition', async () => {
    definitionReader.listRequiredDefinitions.mockResolvedValue([requiredDefinition]);
    definitionReader.resolveDefinition.mockResolvedValue(requiredDefinition);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: REQUIRED_DEFINITION_ID, value: null }],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('accepts a submission that omits a non-required (required: false) definition', async () => {
    definitionReader.listRequiredDefinitions.mockResolvedValue([]);
    definitionReader.resolveDefinition.mockResolvedValue(textDefinition);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: TEXT_DEFINITION_ID, value: 'hello' }],
      }),
    ).resolves.toBe(true);
  });

  it('accepts a submission that provides a non-null value for every required definition', async () => {
    definitionReader.listRequiredDefinitions.mockResolvedValue([requiredDefinition]);
    definitionReader.resolveDefinition.mockResolvedValue(requiredDefinition);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: REQUIRED_DEFINITION_ID, value: 'phone' }],
      }),
    ).resolves.toBe(true);

    expect(repository.upsertByTagAndDefinition).toHaveBeenCalledTimes(1);
  });

  // Fresh-context review finding — an empty array must NOT satisfy a required MULTISELECT: the
  // missing-check only tested `!submitted || value === null || value === undefined`, which lets
  // `value: []` (an empty selection) through as if it were a legitimate, present value.
  it('rejects a submission that sends [] for a required MULTISELECT definition', async () => {
    definitionReader.listRequiredDefinitions.mockResolvedValue([requiredMultiselectDefinition]);
    definitionReader.resolveDefinition.mockResolvedValue(requiredMultiselectDefinition);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: MULTISELECT_DEFINITION_ID, value: [] }],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(repository.upsertByTagAndDefinition).not.toHaveBeenCalled();
  });

  it('accepts a submission that sends [] for a non-required MULTISELECT definition (clears the selection)', async () => {
    definitionReader.listRequiredDefinitions.mockResolvedValue([]);
    definitionReader.resolveDefinition.mockResolvedValue(multiselectDefinition);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: MULTISELECT_DEFINITION_ID, value: [] }],
      }),
    ).resolves.toBe(true);

    expect(repository.upsertByTagAndDefinition).toHaveBeenCalledWith(
      expect.objectContaining({ valueOptionIds: [] }),
      expect.anything(),
    );
  });

  it('checks the required set BEFORE writing anything — no partial writes on rejection', async () => {
    definitionReader.listRequiredDefinitions.mockResolvedValue([requiredDefinition]);
    definitionReader.resolveDefinition.mockResolvedValue(textDefinition);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: TEXT_DEFINITION_ID, value: 'hello' }],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(repository.upsertByTagAndDefinition).not.toHaveBeenCalled();
  });

  // ─── option-membership validation (judgment-day Round 1, issue 3) ──────────

  it('rejects a SELECT value whose option id does not belong to the definition — before any write', async () => {
    definitionReader.resolveDefinition.mockResolvedValue(selectDefinition);
    definitionReader.listActiveOptionIds.mockResolvedValue(['opt-1', 'opt-2']);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: SELECT_DEFINITION_ID, value: 'opt-from-another-definition' }],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(definitionReader.listActiveOptionIds).toHaveBeenCalledWith(SELECT_DEFINITION_ID);
    expect(repository.upsertByTagAndDefinition).not.toHaveBeenCalled();
  });

  it('accepts a SELECT value whose option id belongs to the definition', async () => {
    definitionReader.resolveDefinition.mockResolvedValue(selectDefinition);
    definitionReader.listActiveOptionIds.mockResolvedValue(['opt-1', 'opt-2']);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: SELECT_DEFINITION_ID, value: 'opt-1' }],
      }),
    ).resolves.toBe(true);

    expect(repository.upsertByTagAndDefinition).toHaveBeenCalledTimes(1);
  });

  it('rejects a MULTISELECT submission when ANY option id is outside the active set', async () => {
    definitionReader.resolveDefinition.mockResolvedValue(multiselectDefinition);
    definitionReader.listActiveOptionIds.mockResolvedValue(['opt-1', 'opt-2']);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: MULTISELECT_DEFINITION_ID, value: ['opt-1', 'not-a-member'] }],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(repository.upsertByTagAndDefinition).not.toHaveBeenCalled();
  });

  it('accepts a MULTISELECT submission when every option id belongs to the definition', async () => {
    definitionReader.resolveDefinition.mockResolvedValue(multiselectDefinition);
    definitionReader.listActiveOptionIds.mockResolvedValue(['opt-1', 'opt-2']);

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [{ definitionId: MULTISELECT_DEFINITION_ID, value: ['opt-1', 'opt-2'] }],
      }),
    ).resolves.toBe(true);

    expect(repository.upsertByTagAndDefinition).toHaveBeenCalledTimes(1);
  });

  it('does not consult option membership for a non-SELECT/MULTISELECT definition', async () => {
    definitionReader.resolveDefinition.mockResolvedValue(textDefinition);

    await handler.main({
      tagId: TAG_ID,
      values: [{ definitionId: TEXT_DEFINITION_ID, value: 'hello' }],
    });

    expect(definitionReader.listActiveOptionIds).not.toHaveBeenCalled();
  });

  // ─── single-transaction upsert batch (judgment-day Round 1, issue 4) ───────

  it('wraps every upsert of a multi-value submission in a single db transaction', async () => {
    definitionReader.resolveDefinition.mockImplementation((definitionId: string) =>
      Promise.resolve(definitionId === TEXT_DEFINITION_ID ? textDefinition : requiredDefinition),
    );

    await handler.main({
      tagId: TAG_ID,
      values: [
        { definitionId: TEXT_DEFINITION_ID, value: 'hello' },
        { definitionId: REQUIRED_DEFINITION_ID, value: 'phone' },
      ],
    });

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(repository.upsertByTagAndDefinition).toHaveBeenCalledTimes(2);
    // Every upsert call joins the SAME transaction handle — proof the loop runs
    // inside one callback-scoped transaction, not N independent writes.
    for (const call of repository.upsertByTagAndDefinition.mock.calls) {
      expect(call[1]).toEqual({ repositoryOptions: { transaction: 'tx-handle' } });
    }
  });

  it('rolls back without partial writes when a mid-loop upsert fails inside the transaction', async () => {
    definitionReader.resolveDefinition.mockImplementation((definitionId: string) =>
      Promise.resolve(definitionId === TEXT_DEFINITION_ID ? textDefinition : requiredDefinition),
    );
    repository.upsertByTagAndDefinition
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('db exploded'));

    await expect(
      handler.main({
        tagId: TAG_ID,
        values: [
          { definitionId: TEXT_DEFINITION_ID, value: 'hello' },
          { definitionId: REQUIRED_DEFINITION_ID, value: 'phone' },
        ],
      }),
    ).rejects.toThrow('db exploded');

    // The whole batch ran inside the ONE transaction callback that threw —
    // db.transaction is the boundary responsible for rolling everything back.
    expect(db.transaction).toHaveBeenCalledTimes(1);
  });
});
