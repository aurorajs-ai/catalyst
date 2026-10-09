import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import { Crypt } from '@aurorajs.dev/core-back';
import type { ToolsCustomFieldDefinitionSnapshot } from '@bridges/tools/custom-field/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsCustomFieldDefinitionResolverService } from './tools-custom-field-definition-resolver.service.js';
import {
  ToolsCustomFieldValueValidatorService,
  type ToolsCustomFieldValueValidationInput,
} from './tools-custom-field-value-validator.service.js';

const ENTITY_TYPE = 'FixtureCustomFieldChild';
const REPOSITORY_OPTIONS = { transaction: { name: 'caller-tx' } };

function definition(
  id: string,
  type: ToolsCustomFieldDefinitionTypeEnum,
  overrides: Partial<ToolsCustomFieldDefinitionSnapshot> = {},
): ToolsCustomFieldDefinitionSnapshot {
  return {
    id,
    key: `${id}_key`,
    type,
    scale: null,
    required: false,
    searchable: false,
    filterable: false,
    labelI18n: null,
    ...overrides,
  };
}

const TEXT = definition('text', ToolsCustomFieldDefinitionTypeEnum.TEXT);
const NUMBER = definition('number', ToolsCustomFieldDefinitionTypeEnum.NUMBER, { scale: 2 });
const DATE = definition('date', ToolsCustomFieldDefinitionTypeEnum.DATE);
const BOOLEAN = definition('boolean', ToolsCustomFieldDefinitionTypeEnum.BOOLEAN);
const SELECT = definition('select', ToolsCustomFieldDefinitionTypeEnum.SELECT);
const MULTISELECT = definition('multiselect', ToolsCustomFieldDefinitionTypeEnum.MULTISELECT);
const ENCRYPTED = definition('encrypted', ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED);
const REQUIRED = definition('required', ToolsCustomFieldDefinitionTypeEnum.TEXT, {
  required: true,
});

const DEFINITIONS = [TEXT, NUMBER, DATE, BOOLEAN, SELECT, MULTISELECT, ENCRYPTED, REQUIRED];
const ACTIVE_OPTIONS: Record<string, string[]> = {
  select: ['opt-a', 'opt-b'],
  multiselect: ['opt-x', 'opt-y'],
};

const EMPTY_COLUMNS = {
  valueText: null,
  valueNumber: null,
  valueDate: null,
  valueBoolean: null,
  valueOptionId: null,
  valueOptionIds: null,
  valueEncrypted: null,
};

async function rejection(promise: Promise<unknown>): Promise<Record<string, unknown>> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    return (error as BadRequestException).getResponse() as Record<string, unknown>;
  }
  throw new Error('expected a BadRequestException');
}

describe('ToolsCustomFieldValueValidatorService', () => {
  let validator: ToolsCustomFieldValueValidatorService;
  let requiredDefinitions: ToolsCustomFieldDefinitionSnapshot[];

  const reader = {
    resolveDefinition: vi.fn(),
    resolveDefinitionByKey: vi.fn(),
    listRequiredDefinitions: vi.fn(),
    listActiveOptionIds: vi.fn(),
  };

  function input(
    submissions: ToolsCustomFieldValueValidationInput['submissions'],
    persistedDefinitionIds: string[] = [],
  ): ToolsCustomFieldValueValidationInput {
    return {
      entityType: ENTITY_TYPE,
      identifiedBy: 'definitionId',
      submissions,
      persistedDefinitionIds,
      repositoryOptions: REPOSITORY_OPTIONS,
    };
  }

  beforeEach(async () => {
    requiredDefinitions = [];
    reader.resolveDefinition.mockImplementation(async (id: string) => {
      const found = DEFINITIONS.find((candidate) => candidate.id === id);
      if (!found) throw new NotFoundException({ statusCode: 404, message: `not found ${id}` });
      return found;
    });
    reader.resolveDefinitionByKey.mockImplementation(async (key: string) => {
      const found = DEFINITIONS.find((candidate) => candidate.key === key);
      if (!found) throw new NotFoundException({ statusCode: 404, message: `not found ${key}` });
      return found;
    });
    reader.listRequiredDefinitions.mockImplementation(async () => requiredDefinitions);
    reader.listActiveOptionIds.mockImplementation(async (id: string) => ACTIVE_OPTIONS[id] ?? []);

    const module = await Test.createTestingModule({
      providers: [
        ToolsCustomFieldValueValidatorService,
        { provide: ToolsCustomFieldDefinitionResolverService, useValue: reader },
      ],
    }).compile();
    validator = module.get(ToolsCustomFieldValueValidatorService);
  });

  describe('definition resolution', () => {
    it('resolves by definitionId, scoped to the entityType', async () => {
      await validator.buildWritePlan(input([{ identifier: 'text', value: 'a' }]));

      expect(reader.resolveDefinition).toHaveBeenCalledWith(
        'text',
        ENTITY_TYPE,
        REPOSITORY_OPTIONS,
      );
      expect(reader.resolveDefinitionByKey).not.toHaveBeenCalled();
    });

    it('resolves by key when the caller identifies values by key, and plans the row under the definition id', async () => {
      const plan = await validator.buildWritePlan({
        ...input([{ identifier: 'text_key', value: 'a' }]),
        identifiedBy: 'key',
      });

      expect(reader.resolveDefinitionByKey).toHaveBeenCalledWith(
        'text_key',
        ENTITY_TYPE,
        REPOSITORY_OPTIONS,
      );
      expect(plan.upserts).toEqual([{ ...EMPTY_COLUMNS, definitionId: 'text', valueText: 'a' }]);
    });

    it('propagates the reader rejection for an unknown key — nothing is planned', async () => {
      await expect(
        validator.buildWritePlan({
          ...input([{ identifier: 'unknown_key', value: 'a' }]),
          identifiedBy: 'key',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects a duplicated identifier with a 400 before resolving anything', async () => {
      const response = await rejection(
        validator.buildWritePlan(
          input([
            { identifier: 'text', value: 'a' },
            { identifier: 'text', value: 'b' },
          ]),
        ),
      );

      expect(response).toMatchObject({
        statusCode: 400,
        translation: 'tools.error.customFieldValueDuplicateDefinition',
        placeholders: { definitionId: 'text' },
      });
      expect(reader.resolveDefinition).not.toHaveBeenCalled();
    });
  });

  describe('type routing — each type lands in its own column', () => {
    it.each([
      ['TEXT', 'text', 'hello', { valueText: 'hello' }],
      ['TEXT from a number', 'text', 42, { valueText: '42' }],
      ['NUMBER rounded to scale', 'number', 3.14159, { valueNumber: '3.14' }],
      ['NUMBER from a numeric string', 'number', '7', { valueNumber: '7.00' }],
      ['DATE', 'date', '2026-10-08', { valueDate: '2026-10-08' }],
      ['BOOLEAN', 'boolean', false, { valueBoolean: false }],
      ['SELECT', 'select', 'opt-a', { valueOptionId: 'opt-a' }],
      ['MULTISELECT', 'multiselect', ['opt-x', 'opt-y'], { valueOptionIds: ['opt-x', 'opt-y'] }],
    ])('%s', async (_label, definitionId, value, expectedColumns) => {
      const plan = await validator.buildWritePlan(input([{ identifier: definitionId, value }]));

      expect(plan).toEqual({
        upserts: [{ ...EMPTY_COLUMNS, definitionId, ...expectedColumns }],
        deletes: [],
      });
    });

    it('ENCRYPTED: encrypts the string exactly once and stores only the ciphertext', async () => {
      const encrypt = vi.spyOn(Crypt, 'encryptWithAuroraPublicKey').mockReturnValue('cipher');

      const plan = await validator.buildWritePlan(
        input([{ identifier: 'encrypted', value: 'secret' }]),
      );

      expect(encrypt).toHaveBeenCalledTimes(1);
      expect(encrypt).toHaveBeenCalledWith('secret');
      expect(plan.upserts).toEqual([
        { ...EMPTY_COLUMNS, definitionId: 'encrypted', valueEncrypted: 'cipher' },
      ]);
    });

    it.each([
      ['TEXT given an object', 'text', { a: 1 }],
      ['TEXT given an array', 'text', ['a']],
      ['NUMBER given a non-numeric string', 'number', 'abc'],
      ['DATE given an unparseable string', 'date', 'not a date'],
      ['DATE given a Date object', 'date', new Date('2026-10-08T00:00:00Z')],
      ['DATE given a number', 'date', 20261008],
      ['BOOLEAN given a string', 'boolean', 'true'],
      ['SELECT given a number', 'select', 1],
      ['MULTISELECT given a string', 'multiselect', 'opt-x'],
      ['MULTISELECT given a non-string item', 'multiselect', ['opt-x', 2]],
      ['ENCRYPTED given a number', 'encrypted', 123],
    ])(
      'rejects %s with tools.error.customFieldValueInvalidType',
      async (_label, definitionId, value) => {
        const response = await rejection(
          validator.buildWritePlan(input([{ identifier: definitionId, value }])),
        );

        expect(response).toMatchObject({
          statusCode: 400,
          translation: 'tools.error.customFieldValueInvalidType',
          placeholders: { key: `${definitionId}_key` },
        });
      },
    );
  });

  describe('option membership', () => {
    it('rejects a SELECT option that is not active for THIS definition', async () => {
      const response = await rejection(
        validator.buildWritePlan(input([{ identifier: 'select', value: 'opt-x' }])),
      );

      expect(reader.listActiveOptionIds).toHaveBeenCalledWith('select', REPOSITORY_OPTIONS);
      expect(response).toMatchObject({
        translation: 'tools.error.customFieldValueInvalidOption',
        placeholders: { key: 'select_key', optionIds: 'opt-x' },
      });
    });

    it('rejects a MULTISELECT naming only the unknown option ids', async () => {
      const response = await rejection(
        validator.buildWritePlan(input([{ identifier: 'multiselect', value: ['opt-x', 'opt-a'] }])),
      );

      expect(response).toMatchObject({ placeholders: { optionIds: 'opt-a' } });
    });
  });

  describe('empty values delete', () => {
    it.each([
      ['null', null],
      ['undefined', undefined],
      ['an empty array', []],
    ])('%s plans a delete and no upsert', async (_label, value) => {
      const plan = await validator.buildWritePlan(input([{ identifier: 'multiselect', value }]));

      expect(plan).toEqual({ upserts: [], deletes: ['multiselect'] });
    });
  });

  describe('required check over the RESULTING state', () => {
    beforeEach(() => {
      requiredDefinitions = [REQUIRED];
    });

    it('rejects a required definition that is neither persisted nor submitted', async () => {
      const response = await rejection(validator.buildWritePlan(input([])));

      expect(reader.listRequiredDefinitions).toHaveBeenCalledWith(ENTITY_TYPE, REPOSITORY_OPTIONS);
      expect(response).toMatchObject({
        statusCode: 400,
        translation: 'tools.error.customFieldValueRequired',
        placeholders: { keys: 'required_key' },
      });
    });

    it('accepts a required definition that is persisted and not submitted', async () => {
      await expect(validator.buildWritePlan(input([], ['required']))).resolves.toEqual({
        upserts: [],
        deletes: [],
      });
    });

    it('rejects a persisted required definition submitted as null — the delete would leave it missing', async () => {
      const response = await rejection(
        validator.buildWritePlan(input([{ identifier: 'required', value: null }], ['required'])),
      );

      expect(response).toMatchObject({ translation: 'tools.error.customFieldValueRequired' });
    });

    it('accepts a required definition submitted with a value', async () => {
      const plan = await validator.buildWritePlan(input([{ identifier: 'required', value: 'x' }]));

      expect(plan.upserts).toHaveLength(1);
    });
  });

  describe('toTypedValue — the read side of the same type routing', () => {
    const row = {
      ...EMPTY_COLUMNS,
      valueText: 't',
      valueNumber: '12.50',
      valueDate: '2026-10-08',
      valueBoolean: true,
      valueOptionId: 'opt-a',
      valueOptionIds: ['opt-x'],
      valueEncrypted: 'cipher',
    };

    it.each([
      [TEXT, 't'],
      [NUMBER, 12.5],
      [DATE, '2026-10-08'],
      [BOOLEAN, true],
      [SELECT, 'opt-a'],
      [MULTISELECT, ['opt-x']],
      [ENCRYPTED, 'cipher'],
    ])('%o reads its own column, typed', (snapshot, expected) => {
      expect(validator.toTypedValue(snapshot, row)).toEqual(expected);
    });

    it('returns null when the definition type column is empty', () => {
      expect(validator.toTypedValue(NUMBER, { ...EMPTY_COLUMNS, valueText: 'stale' })).toBeNull();
    });
  });
});
