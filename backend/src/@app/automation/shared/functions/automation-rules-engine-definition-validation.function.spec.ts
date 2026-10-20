import {
  AutomationRulesEngineDefinitionColumnKindEnum,
  type AutomationSaveRulesEngineDefinitionInput,
} from '@api/graphql.js';
import { BadRequestException } from '@nestjs/common';
import {
  automationRulesEngineValidateDefinition,
  type AutomationRulesEngineValidationCatalog,
} from './automation-rules-engine-definition-validation.function.js';

const CONDITION = AutomationRulesEngineDefinitionColumnKindEnum.CONDITION;
const ACTION = AutomationRulesEngineDefinitionColumnKindEnum.ACTION;

/**
 * Save-time validation of columns and cells (specs/rules-engine-decision-tables: "Columns and cells
 * are validated before any write"). Every rejection is a translated 400, so each case asserts the
 * translation key: a test that only expected "some error" would stay green when the wrong rule fires.
 */
describe('automationRulesEngineValidateDefinition', () => {
  const findOptionCodes = vi.fn<AutomationRulesEngineValidationCatalog['findOptionCodes']>();

  const catalog = (): AutomationRulesEngineValidationCatalog => ({
    entityId: 'entity-1',
    fields: new Map([
      ['f-code', { id: 'f-code', entityId: 'entity-1', code: 'CODE', valueType: 'TEXT' }],
      ['f-qty', { id: 'f-qty', entityId: 'entity-1', code: 'QTY', valueType: 'NUMBER' }],
      ['f-state', { id: 'f-state', entityId: 'entity-1', code: 'STATE', valueType: 'OPTIONS' }],
      [
        'f-partner',
        { id: 'f-partner', entityId: 'entity-1', code: 'PARTNER', valueType: 'REFERENCE' },
      ],
      ['f-foreign', { id: 'f-foreign', entityId: 'entity-2', code: 'CODE', valueType: 'TEXT' }],
      ['f-flag', { id: 'f-flag', entityId: 'entity-1', code: 'IS_URGENT', valueType: 'BOOLEAN' }],
    ]),
    // Like the built-ins: only EQUALS (and NOT_EQUALS) declares BOOLEAN.
    operators: new Map([
      [
        'op-equals',
        {
          id: 'op-equals',
          code: 'EQUALS',
          valueKind: 'SINGLE',
          valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE', 'BOOLEAN'],
        },
      ],
      [
        'op-exists',
        {
          id: 'op-exists',
          code: 'EXISTS',
          valueKind: 'NONE',
          valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'],
        },
      ],
      [
        'op-in',
        {
          id: 'op-in',
          code: 'IN',
          valueKind: 'LIST',
          valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'],
        },
      ],
    ]),
    actionTypes: new Map([
      [
        't-hold',
        {
          id: 't-hold',
          entityId: 'entity-1',
          code: 'HOLD',
          parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
        },
      ],
      [
        't-forward',
        {
          id: 't-forward',
          entityId: 'entity-1',
          code: 'FORWARD',
          parameters: [
            { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true },
            { code: 'note', label: 'Note', type: 'TEXT', required: false },
            { code: 'body', label: 'Body', type: 'MULTILINE_TEXT', required: false },
          ],
        },
      ],
      [
        't-associate',
        {
          id: 't-associate',
          entityId: 'entity-1',
          code: 'ASSOCIATE_PARTNER',
          parameters: [
            { code: 'partnerCode', label: 'Partner', type: 'REFERENCE', required: true },
          ],
        },
      ],
      ['t-fail', { id: 't-fail', entityId: 'entity-1', code: 'FAIL', parameters: null }],
      ['t-foreign', { id: 't-foreign', entityId: 'entity-2', code: 'HOLD', parameters: null }],
    ]),
    persistedColumnKinds: new Map([['c-code', CONDITION]]),
    findOptionCodes,
  });

  /** A valid definition; each test breaks exactly one thing of it. */
  const payload = (): AutomationSaveRulesEngineDefinitionInput => ({
    id: 'def-1',
    entityId: 'entity-1',
    name: 'Routing',
    columns: [
      { id: 'c-code', kind: CONDITION, fieldId: 'f-code', operatorId: 'op-equals' },
      { id: 'c-exists', kind: CONDITION, fieldId: 'f-code', operatorId: 'op-exists' },
      { id: 'c-hold', kind: ACTION, actionTypeId: 't-hold' },
    ],
    rows: [
      {
        id: 'r-1',
        isActive: true,
        isStopsEvaluation: false,
        cells: [
          { columnId: 'c-code', value: 'A-1' },
          { columnId: 'c-hold', parameters: { days: 7 } },
        ],
      },
    ],
  });

  const expectRejection = async (
    desired: AutomationSaveRulesEngineDefinitionInput,
    key: string,
    params?: Record<string, unknown>,
  ): Promise<void> => {
    const rejection = automationRulesEngineValidateDefinition(desired, catalog());

    await expect(rejection).rejects.toBeInstanceOf(BadRequestException);
    await expect(rejection).rejects.toMatchObject({
      response: {
        translation: `automation.error.${key}`,
        ...(params ? { params: expect.objectContaining(params) } : {}),
      },
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    findOptionCodes.mockImplementation(async (target, codes) => {
      const known =
        target.type === 'field'
          ? ['NEW', 'DONE']
          : target.parameterCode === 'partnerCode'
            ? ['P1']
            : [];

      return codes.filter((code) => known.includes(code));
    });
  });

  it('accepts a valid definition', async () => {
    await expect(
      automationRulesEngineValidateDefinition(payload(), catalog()),
    ).resolves.toBeUndefined();
  });

  describe('definition and ids', () => {
    it('rejects a blank name and a name longer than 128 characters', async () => {
      await expectRejection({ ...payload(), name: '   ' }, 'rulesEngineDefinitionNameInvalid');
      await expectRejection(
        { ...payload(), name: 'x'.repeat(129) },
        'rulesEngineDefinitionNameInvalid',
      );
    });

    it('rejects a repeated column id or row id', async () => {
      const columns = payload();
      columns.columns[1]!.id = 'c-code';
      const rows = payload();
      rows.rows.push({ id: 'r-1', isActive: true, isStopsEvaluation: false, cells: [] });

      await expectRejection(columns, 'rulesEngineDefinitionIdDuplicated', { id: 'c-code' });
      await expectRejection(rows, 'rulesEngineDefinitionIdDuplicated', { id: 'r-1' });
    });
  });

  describe('columns', () => {
    it('rejects a condition column whose field or operator does not exist', async () => {
      const field = payload();
      field.columns[0]!.fieldId = 'missing';
      const operator = payload();
      operator.columns[0]!.operatorId = 'missing';

      await expectRejection(field, 'rulesEngineDefinitionColumnTargetUnknown', {
        columnId: 'c-code',
        target: 'field',
      });
      await expectRejection(operator, 'rulesEngineDefinitionColumnTargetUnknown', {
        columnId: 'c-code',
        target: 'operator',
      });
    });

    it('rejects a stored column whose kind changes: the kind is fixed at creation', async () => {
      const desired = payload();
      desired.columns[0] = { id: 'c-code', kind: ACTION, actionTypeId: 't-hold' };
      desired.rows[0]!.cells = [];

      await expectRejection(desired, 'rulesEngineDefinitionColumnKindChanged', {
        columnId: 'c-code',
      });
    });

    it('rejects a condition column without field or operator', async () => {
      const desired = payload();
      desired.columns[0]!.fieldId = null;

      await expectRejection(desired, 'rulesEngineDefinitionColumnTargetUnknown', {
        target: 'field',
      });
    });

    it('rejects a field or an action type of another entity', async () => {
      const field = payload();
      field.columns[0]!.fieldId = 'f-foreign';
      const actionType = payload();
      actionType.columns[2]!.actionTypeId = 't-foreign';

      await expectRejection(field, 'rulesEngineDefinitionColumnTargetUnknown', {
        target: 'field',
      });
      await expectRejection(actionType, 'rulesEngineDefinitionColumnTargetUnknown', {
        target: 'actionType',
      });
    });

    it('rejects an action column whose action type does not exist', async () => {
      const desired = payload();
      desired.columns[2]!.actionTypeId = 'missing';

      await expectRejection(desired, 'rulesEngineDefinitionColumnTargetUnknown', {
        target: 'actionType',
      });
    });

    it('rejects references that do not belong to the kind of the column', async () => {
      const conditionWithAction = payload();
      conditionWithAction.columns[0]!.actionTypeId = 't-hold';
      const actionWithField = payload();
      actionWithField.columns[2]!.fieldId = 'f-code';
      const actionWithAllowedValues = payload();
      actionWithAllowedValues.columns[2]!.allowedValues = ['7'];

      for (const desired of [conditionWithAction, actionWithField, actionWithAllowedValues]) {
        await expectRejection(desired, 'rulesEngineDefinitionColumnKindMismatch');
      }
    });

    it('rejects allowed values on an operator that takes no value', async () => {
      const desired = payload();
      desired.columns[1]!.allowedValues = ['1'];

      await expectRejection(desired, 'rulesEngineDefinitionAllowedValuesForbidden', {
        columnId: 'c-exists',
      });
    });

    it('rejects allowed values on an OPTIONS or REFERENCE field', async () => {
      const options = payload();
      options.columns[0]!.fieldId = 'f-state';
      options.columns[0]!.allowedValues = ['NEW'];
      const reference = payload();
      reference.columns[0]!.fieldId = 'f-partner';
      reference.columns[0]!.allowedValues = ['P1'];

      await expectRejection(options, 'rulesEngineDefinitionAllowedValuesForbidden');
      await expectRejection(reference, 'rulesEngineDefinitionAllowedValuesForbidden');
    });

    it('rejects allowed values that are empty, blank or duplicated', async () => {
      for (const allowedValues of [[], ['1', ' '], ['1', ''], ['1', '2', '1']]) {
        const desired = payload();
        desired.columns[0]!.allowedValues = allowedValues;

        await expectRejection(desired, 'rulesEngineDefinitionAllowedValuesInvalid', {
          columnId: 'c-code',
        });
      }
    });

    it('rejects an allowed value that is not a string', async () => {
      const desired = payload();
      desired.columns[0]!.allowedValues = ['1', 2 as unknown as string];

      await expectRejection(desired, 'rulesEngineDefinitionAllowedValuesInvalid');
    });

    it('accepts allowed values on a column of a LIST operator: only NONE forbids them', async () => {
      const desired = payload();
      desired.columns.push({
        id: 'c-in',
        kind: CONDITION,
        fieldId: 'f-code',
        operatorId: 'op-in',
        allowedValues: ['A-1', 'B-2'],
      });

      await expect(
        automationRulesEngineValidateDefinition(desired, catalog()),
      ).resolves.toBeUndefined();
    });

    it('accepts allowed values on a TEXT or NUMBER field', async () => {
      const desired = payload();
      desired.columns[0]!.allowedValues = ['A-1', 'B-2'];

      await expect(
        automationRulesEngineValidateDefinition(desired, catalog()),
      ).resolves.toBeUndefined();
    });

    it('rejects allowed values on a BOOLEAN column: its field takes no free value', async () => {
      const desired = payload();
      desired.columns[0]!.fieldId = 'f-flag';
      desired.columns[0]!.allowedValues = ['true'];

      await expectRejection(desired, 'rulesEngineDefinitionAllowedValuesForbidden', {
        columnId: 'c-code',
      });
    });

    describe('operator and field type (BR-AUTOMATION-RULES-ENGINE-026)', () => {
      it('rejects a condition column whose operator does not declare its field type, naming column, operator and type', async () => {
        const desired = payload();
        desired.columns[0]!.fieldId = 'f-flag';
        desired.columns[0]!.operatorId = 'op-in';

        await expectRejection(desired, 'rulesEngineDefinitionOperatorTypeMismatch', {
          columnId: 'c-code',
          operatorCode: 'IN',
          valueType: 'BOOLEAN',
        });
      });

      it('rejects it even when no row fills a cell of that column', async () => {
        const desired = payload();
        desired.columns[0]!.fieldId = 'f-flag';
        desired.columns[0]!.operatorId = 'op-exists';
        desired.rows[0]!.cells = [{ columnId: 'c-hold', parameters: { days: 7 } }];

        await expectRejection(desired, 'rulesEngineDefinitionOperatorTypeMismatch', {
          columnId: 'c-code',
          operatorCode: 'EXISTS',
          valueType: 'BOOLEAN',
        });
      });

      it('rejects it before any options resolver is asked and before the allowed values are judged', async () => {
        const desired = payload();
        desired.columns[0]!.fieldId = 'f-flag';
        desired.columns[0]!.operatorId = 'op-in';
        desired.columns[0]!.allowedValues = ['true'];
        desired.columns.push({
          id: 'c-state',
          kind: CONDITION,
          fieldId: 'f-state',
          operatorId: 'op-equals',
        });
        desired.rows[0]!.cells.push({ columnId: 'c-state', value: 'GONE' });

        await expectRejection(desired, 'rulesEngineDefinitionOperatorTypeMismatch', {
          columnId: 'c-code',
        });
        expect(findOptionCodes).not.toHaveBeenCalled();
      });

      it('accepts IN and EXISTS on a TEXT field, and EQUALS on a BOOLEAN field', async () => {
        const desired = payload();
        desired.columns.push(
          { id: 'c-in', kind: CONDITION, fieldId: 'f-code', operatorId: 'op-in' },
          { id: 'c-flag', kind: CONDITION, fieldId: 'f-flag', operatorId: 'op-equals' },
        );

        await expect(
          automationRulesEngineValidateDefinition(desired, catalog()),
        ).resolves.toBeUndefined();
      });
    });
  });

  describe('cells', () => {
    it('rejects a cell of a column that is not in the definition', async () => {
      const desired = payload();
      desired.rows[0]!.cells.push({ columnId: 'column-of-another-definition', value: 'x' });

      await expectRejection(desired, 'rulesEngineDefinitionCellColumnUnknown', {
        rowId: 'r-1',
        columnId: 'column-of-another-definition',
      });
    });

    it('rejects two cells of a row on the same column', async () => {
      const desired = payload();
      desired.rows[0]!.cells.push({ columnId: 'c-code', value: 'B-2' });

      await expectRejection(desired, 'rulesEngineDefinitionCellDuplicated', {
        rowId: 'r-1',
        columnId: 'c-code',
      });
    });

    it('rejects a value in an action cell and parameters in a condition cell', async () => {
      const actionWithValue = payload();
      actionWithValue.rows[0]!.cells[1]!.value = 'x';
      const conditionWithParameters = payload();
      conditionWithParameters.rows[0]!.cells[0]!.parameters = { days: 1 };

      await expectRejection(actionWithValue, 'rulesEngineDefinitionCellKindMismatch');
      await expectRejection(conditionWithParameters, 'rulesEngineDefinitionCellKindMismatch');
    });

    describe('condition cells (BR-AUTOMATION-RULES-ENGINE-023 guard)', () => {
      it('rejects a missing value when the operator requires one', async () => {
        const desired = payload();
        desired.rows[0]!.cells[0]!.value = null;

        await expectRejection(desired, 'rulesEngineConditionValueRequired', {
          operatorCode: 'EQUALS',
        });
      });

      it('rejects an empty string as a missing value', async () => {
        const desired = payload();
        desired.rows[0]!.cells[0]!.value = '';

        await expectRejection(desired, 'rulesEngineConditionValueRequired');
      });

      it('rejects a value when the operator takes none', async () => {
        const desired = payload();
        desired.rows[0]!.cells.push({ columnId: 'c-exists', value: 'x' });

        await expectRejection(desired, 'rulesEngineConditionValueForbidden', {
          operatorCode: 'EXISTS',
        });
      });

      it('accepts a present cell without value for an operator that takes none', async () => {
        const desired = payload();
        desired.rows[0]!.cells.push({ columnId: 'c-exists' });

        await expect(
          automationRulesEngineValidateDefinition(desired, catalog()),
        ).resolves.toBeUndefined();
      });

      it('accepts an absent cell: it means any value and produces no condition', async () => {
        const desired = payload();
        desired.rows[0]!.cells = desired.rows[0]!.cells.filter(
          (cell) => cell.columnId !== 'c-code',
        );

        await expect(
          automationRulesEngineValidateDefinition(desired, catalog()),
        ).resolves.toBeUndefined();
      });
    });

    describe('list cells (guard BR-AUTOMATION-RULES-ENGINE-023, validation BR-AUTOMATION-RULES-ENGINE-025)', () => {
      /** A definition whose only condition column is `<field> IN`, with one row filling it. */
      const listPayload = (
        values: string[] | null | undefined,
        fieldId = 'f-code',
        allowedValues?: string[],
      ): AutomationSaveRulesEngineDefinitionInput => ({
        id: 'def-1',
        entityId: 'entity-1',
        name: 'Routing',
        columns: [
          {
            id: 'c-in',
            kind: CONDITION,
            fieldId,
            operatorId: 'op-in',
            ...(allowedValues ? { allowedValues } : {}),
          },
        ],
        rows: [
          {
            id: 'r-1',
            isActive: true,
            isStopsEvaluation: false,
            cells: [{ columnId: 'c-in', values }],
          },
        ],
      });

      it('accepts a list of values for a LIST operator', async () => {
        await expect(
          automationRulesEngineValidateDefinition(listPayload(['A-1', 'B-2']), catalog()),
        ).resolves.toBeUndefined();
      });

      it('rejects a value on a LIST operator', async () => {
        const desired = listPayload(['A-1']);
        desired.rows[0]!.cells[0]!.value = 'A-1';

        await expectRejection(desired, 'rulesEngineConditionValueForbidden', {
          operatorCode: 'IN',
        });
      });

      it.each([[null], [undefined], [[]]])(
        'rejects %j as the values of a LIST operator: a list needs one element',
        async (values) => {
          await expectRejection(listPayload(values), 'rulesEngineConditionValuesRequired', {
            operatorCode: 'IN',
          });
        },
      );

      it('rejects values on a SINGLE and on a NONE operator', async () => {
        const single = payload();
        single.rows[0]!.cells[0]!.values = ['A-1'];
        const none = payload();
        none.rows[0]!.cells.push({ columnId: 'c-exists', values: ['A-1'] });

        await expectRejection(single, 'rulesEngineConditionValuesForbidden', {
          operatorCode: 'EQUALS',
        });
        await expectRejection(none, 'rulesEngineConditionValuesForbidden', {
          operatorCode: 'EXISTS',
        });
      });

      it('rejects values that are not a list: a REST client may send a string, which Postgres reads as an array', async () => {
        // REST has no type pipe: a JSON string must not pass as "no list" nor be read char by char.
        const notAList: string[] = JSON.parse('"{X}"');
        const single = payload();
        single.rows[0]!.cells[0]!.values = notAList;

        await expectRejection(single, 'rulesEngineConditionValuesForbidden', {
          operatorCode: 'EQUALS',
        });
        await expectRejection(listPayload(notAList), 'rulesEngineConditionValuesRequired', {
          operatorCode: 'IN',
        });
      });

      it('rejects an element longer than the stored column, naming column and element', async () => {
        const element = 'x'.repeat(256);

        await expectRejection(listPayload(['A-1', element]), 'rulesEngineDefinitionValueTooLong', {
          columnId: 'c-in',
        });
      });

      it.each([
        ['TEXT', 'f-code', ['A-1', '']],
        ['NUMBER', 'f-qty', ['10', '']],
        ['OPTIONS', 'f-state', ['NEW', '']],
      ])(
        'rejects an empty element in the values of a %s field, naming the column',
        async (_type, fieldId, values) => {
          await expectRejection(listPayload(values, fieldId), 'rulesEngineDefinitionValueBlank', {
            columnId: 'c-in',
          });
        },
      );

      it('rejects an element that is not a number for a NUMBER field, naming it', async () => {
        await expectRejection(
          listPayload(['10', 'abc'], 'f-qty'),
          'rulesEngineDefinitionValueNotNumber',
          { columnId: 'c-in', value: 'abc' },
        );
        await expect(
          automationRulesEngineValidateDefinition(listPayload(['10', '-2.5'], 'f-qty'), catalog()),
        ).resolves.toBeUndefined();
      });

      it('rejects an element outside the allowed values of the column, naming it', async () => {
        await expectRejection(
          listPayload(['1', '3'], 'f-code', ['1', '2']),
          'rulesEngineDefinitionValueNotAllowed',
          { columnId: 'c-in', value: '3' },
        );
        await expect(
          automationRulesEngineValidateDefinition(
            listPayload(['1', '2'], 'f-code', ['1', '2']),
            catalog(),
          ),
        ).resolves.toBeUndefined();
      });

      it('checks every OPTIONS element against the resolver, one check each', async () => {
        await expect(
          automationRulesEngineValidateDefinition(
            listPayload(['NEW', 'DONE'], 'f-state'),
            catalog(),
          ),
        ).resolves.toBeUndefined();
        expect(findOptionCodes.mock.calls).toEqual([
          [{ type: 'field', fieldCode: 'STATE' }, ['NEW']],
          [{ type: 'field', fieldCode: 'STATE' }, ['DONE']],
        ]);

        await expectRejection(
          listPayload(['NEW', 'GONE'], 'f-state'),
          'rulesEngineDefinitionValueUnknownOption',
          { columnId: 'c-in', value: 'GONE' },
        );
      });

      it('checks every REFERENCE element against the resolver', async () => {
        await expectRejection(
          listPayload(['A', 'B'], 'f-partner'),
          'rulesEngineDefinitionValueUnknownOption',
          { value: 'A' },
        );
      });
    });

    describe('condition values', () => {
      it('rejects a value that is not a number for a NUMBER field', async () => {
        for (const value of ['abc', '1,5', 'Infinity', ' ']) {
          const desired = payload();
          desired.columns[0]!.fieldId = 'f-qty';
          desired.rows[0]!.cells[0]!.value = value;

          await expect(
            automationRulesEngineValidateDefinition(desired, catalog()),
          ).rejects.toBeInstanceOf(BadRequestException);
        }

        const desired = payload();
        desired.columns[0]!.fieldId = 'f-qty';
        desired.rows[0]!.cells[0]!.value = 'abc';
        await expectRejection(desired, 'rulesEngineDefinitionValueNotNumber', {
          columnId: 'c-code',
          value: 'abc',
        });
      });

      it('accepts a finite number for a NUMBER field', async () => {
        const desired = payload();
        desired.columns[0]!.fieldId = 'f-qty';
        desired.rows[0]!.cells[0]!.value = '-12.5';

        await expect(
          automationRulesEngineValidateDefinition(desired, catalog()),
        ).resolves.toBeUndefined();
      });

      it.each(['true', 'false'])('accepts the BOOLEAN value %j', async (value) => {
        const desired = payload();
        desired.columns[0]!.fieldId = 'f-flag';
        desired.rows[0]!.cells[0]!.value = value;

        await expect(
          automationRulesEngineValidateDefinition(desired, catalog()),
        ).resolves.toBeUndefined();
      });

      it.each(['yes', '1', 'TRUE', 'False', ' true'])(
        'rejects the BOOLEAN value %j, naming column and value',
        async (value) => {
          const desired = payload();
          desired.columns[0]!.fieldId = 'f-flag';
          desired.rows[0]!.cells[0]!.value = value;

          await expectRejection(desired, 'rulesEngineDefinitionValueNotBoolean', {
            columnId: 'c-code',
            value,
          });
        },
      );

      it('rejects a value outside the allowed list, naming the column and the value', async () => {
        const desired = payload();
        desired.columns[0]!.allowedValues = ['1', '2'];
        desired.rows[0]!.cells[0]!.value = '3';

        await expectRejection(desired, 'rulesEngineDefinitionValueNotAllowed', {
          columnId: 'c-code',
          value: '3',
        });
      });

      it('accepts a value inside the allowed list', async () => {
        const desired = payload();
        desired.columns[0]!.allowedValues = ['1', '2'];
        desired.rows[0]!.cells[0]!.value = '2';

        await expect(
          automationRulesEngineValidateDefinition(desired, catalog()),
        ).resolves.toBeUndefined();
      });

      it('rejects a value longer than the stored column', async () => {
        const desired = payload();
        desired.rows[0]!.cells[0]!.value = 'x'.repeat(256);

        await expectRejection(desired, 'rulesEngineDefinitionValueTooLong', { columnId: 'c-code' });
      });

      it('checks an OPTIONS or REFERENCE value against the field resolver, by code', async () => {
        const desired = payload();
        desired.columns[0]!.fieldId = 'f-state';
        desired.rows[0]!.cells[0]!.value = 'NEW';

        await expect(
          automationRulesEngineValidateDefinition(desired, catalog()),
        ).resolves.toBeUndefined();
        expect(findOptionCodes).toHaveBeenCalledWith({ type: 'field', fieldCode: 'STATE' }, [
          'NEW',
        ]);

        desired.rows[0]!.cells[0]!.value = 'GONE';
        await expectRejection(desired, 'rulesEngineDefinitionValueUnknownOption', {
          columnId: 'c-code',
          value: 'GONE',
        });
      });
    });

    describe('action cells', () => {
      it('rejects values in an action cell', async () => {
        const desired = payload();
        desired.rows[0]!.cells[1]!.values = ['x'];

        await expectRejection(desired, 'rulesEngineDefinitionCellKindMismatch', {
          columnId: 'c-hold',
        });
      });

      const withParameters = (
        actionTypeId: string,
        parameters: unknown,
      ): AutomationSaveRulesEngineDefinitionInput => {
        const desired = payload();
        desired.columns[2]!.actionTypeId = actionTypeId;
        desired.rows[0]!.cells[1]!.parameters = parameters;

        return desired;
      };

      it('rejects a missing required parameter', async () => {
        await expectRejection(
          withParameters('t-hold', {}),
          'rulesEngineDefinitionParameterRequired',
          {
            columnId: 'c-hold',
            parameterCode: 'days',
          },
        );
        await expectRejection(
          withParameters('t-hold', null),
          'rulesEngineDefinitionParameterRequired',
        );
        await expectRejection(
          withParameters('t-associate', { partnerCode: '' }),
          'rulesEngineDefinitionParameterRequired',
        );
      });

      it('rejects an unknown parameter key', async () => {
        await expectRejection(
          withParameters('t-hold', { days: 7, hours: 2 }),
          'rulesEngineDefinitionParameterUnknown',
          { parameterCode: 'hours' },
        );
        await expectRejection(
          withParameters('t-fail', { anything: 1 }),
          'rulesEngineDefinitionParameterUnknown',
        );
      });

      it('rejects parameters that are not an object', async () => {
        for (const parameters of ['days', 7, [7]]) {
          await expectRejection(
            withParameters('t-hold', parameters),
            'rulesEngineDefinitionParametersInvalid',
          );
        }
      });

      it('accepts an action without parameters carrying none', async () => {
        for (const parameters of [null, {}]) {
          await expect(
            automationRulesEngineValidateDefinition(
              withParameters('t-fail', parameters),
              catalog(),
            ),
          ).resolves.toBeUndefined();
        }
      });

      it('requires a NUMBER parameter to be a finite number', async () => {
        for (const days of ['7', Number.NaN, Number.POSITIVE_INFINITY, true]) {
          await expectRejection(
            withParameters('t-hold', { days }),
            'rulesEngineDefinitionParameterInvalid',
            { parameterCode: 'days', type: 'NUMBER' },
          );
        }
      });

      it('requires a TEXT parameter to be a string', async () => {
        await expectRejection(
          withParameters('t-forward', { recipients: ['a@contoso.com'], note: 5 }),
          'rulesEngineDefinitionParameterInvalid',
          { parameterCode: 'note', type: 'TEXT' },
        );
      });

      it('accepts a MULTILINE_TEXT parameter with line breaks', async () => {
        await expect(
          automationRulesEngineValidateDefinition(
            withParameters('t-forward', {
              recipients: ['a@contoso.com'],
              body: 'Hello,\n\nThe invoice is attached.\n\nRegards',
            }),
            catalog(),
          ),
        ).resolves.toBeUndefined();
      });

      it('requires a MULTILINE_TEXT parameter to be a string', async () => {
        await expectRejection(
          withParameters('t-forward', { recipients: ['a@contoso.com'], body: 42 }),
          'rulesEngineDefinitionParameterInvalid',
          { parameterCode: 'body', type: 'MULTILINE_TEXT' },
        );
      });

      it('rejects an invalid email, naming the parameter', async () => {
        await expectRejection(
          withParameters('t-forward', { recipients: ['1@contoso.com', 'not-an-email'] }),
          'rulesEngineDefinitionParameterInvalid',
          { parameterCode: 'recipients', type: 'EMAIL_LIST' },
        );
      });

      it('rejects an email list that is empty, duplicated, not an array or holds a non-string', async () => {
        for (const recipients of [
          [],
          ['a@contoso.com', 'a@contoso.com'],
          'a@contoso.com',
          ['a@contoso.com', 7],
        ]) {
          await expectRejection(
            withParameters('t-forward', { recipients }),
            'rulesEngineDefinitionParameterInvalid',
            { parameterCode: 'recipients' },
          );
        }
      });

      it('accepts a list of distinct valid emails and an optional TEXT parameter', async () => {
        await expect(
          automationRulesEngineValidateDefinition(
            withParameters('t-forward', {
              recipients: ['a@contoso.com', 'b@contoso.com'],
              note: 'urgent',
            }),
            catalog(),
          ),
        ).resolves.toBeUndefined();
      });

      it('rejects a REFERENCE code the resolver does not return', async () => {
        await expectRejection(
          withParameters('t-associate', { partnerCode: 'NOPE' }),
          'rulesEngineDefinitionParameterUnknownOption',
          { parameterCode: 'partnerCode', value: 'NOPE' },
        );
        expect(findOptionCodes).toHaveBeenCalledWith(
          { type: 'parameter', actionTypeCode: 'ASSOCIATE_PARTNER', parameterCode: 'partnerCode' },
          ['NOPE'],
        );
      });

      it('accepts a REFERENCE code the resolver returns', async () => {
        await expect(
          automationRulesEngineValidateDefinition(
            withParameters('t-associate', { partnerCode: 'P1' }),
            catalog(),
          ),
        ).resolves.toBeUndefined();
      });
    });
  });

  it('asks the resolvers nothing before the cheap checks have passed', async () => {
    const desired = payload();
    desired.columns[0]!.fieldId = 'f-state';
    desired.rows[0]!.cells[0]!.value = 'NEW';
    desired.rows[0]!.cells.push({ columnId: 'c-hold', parameters: { days: 1 } });

    await expectRejection(desired, 'rulesEngineDefinitionCellDuplicated');
    expect(findOptionCodes).not.toHaveBeenCalled();
  });
});
