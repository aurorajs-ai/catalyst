// TDD — tasks 5.4-5.7 (design.md D2 point 1, BR-TOOLS-CUSTOM-FIELD-002)
import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql';
import { IamCustomFieldDefinition } from '@bridges/iam/custom-field';
import { routeCustomFieldValueToColumn } from './route-custom-field-value-to-column';

const buildDefinition = (
  overrides: Partial<IamCustomFieldDefinition>,
): IamCustomFieldDefinition => ({
  id: 'def-1',
  key: 'test_field',
  type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
  scale: null,
  required: false,
  searchable: true,
  filterable: true,
  labelI18n: null,
  ...overrides,
});

describe('routeCustomFieldValueToColumn', () => {
  // ─── 5.4 — type -> column routing, exactly one column set ─────────────────

  it('routes a TEXT value into valueText and leaves every other value column null', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.TEXT }),
      'hello world',
    );

    expect(result).toEqual({
      valueText: 'hello world',
      valueNumber: null,
      valueDate: null,
      valueBoolean: null,
      valueOptionId: null,
      valueOptionIds: null,
    });
  });

  // Fresh-context review finding — TEXT did `String(value)` unconditionally, so a plain object
  // (or array) silently persisted the literal string "[object Object]" instead of rejecting.
  it('rejects a non-primitive (object) value for a TEXT definition', () => {
    expect(() =>
      routeCustomFieldValueToColumn(
        buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.TEXT }),
        { foo: 1 },
      ),
    ).toThrow();
  });

  it('rejects a non-primitive (array) value for a TEXT definition', () => {
    expect(() =>
      routeCustomFieldValueToColumn(
        buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.TEXT }),
        [1, 2],
      ),
    ).toThrow();
  });

  it('keeps coercing numbers/booleans to a meaningful string for a TEXT definition (unchanged today behavior)', () => {
    expect(
      routeCustomFieldValueToColumn(
        buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.TEXT }),
        42,
      ).valueText,
    ).toBe('42');
    expect(
      routeCustomFieldValueToColumn(
        buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.TEXT }),
        true,
      ).valueText,
    ).toBe('true');
  });

  it('routes a BOOLEAN value into valueBoolean and leaves every other value column null', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.BOOLEAN }),
      true,
    );

    expect(result.valueBoolean).toBe(true);
    expect(result.valueText).toBeNull();
    expect(result.valueNumber).toBeNull();
    expect(result.valueDate).toBeNull();
    expect(result.valueOptionId).toBeNull();
    expect(result.valueOptionIds).toBeNull();
  });

  it('routes a DATE value into valueDate and leaves every other value column null', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.DATE }),
      '2026-07-11',
    );

    expect(result.valueDate).toBe('2026-07-11');
    expect(result.valueText).toBeNull();
    expect(result.valueNumber).toBeNull();
    expect(result.valueBoolean).toBeNull();
    expect(result.valueOptionId).toBeNull();
    expect(result.valueOptionIds).toBeNull();
  });

  // Fresh-context review finding — DATE had no parseability guard (unlike NUMBER's NaN check),
  // so an unparseable value would flow straight to Postgres as a raw string and blow up as a
  // 500 at INSERT time instead of a clean 400 at the routing boundary.
  it('rejects an unparseable string for a DATE definition', () => {
    expect(() =>
      routeCustomFieldValueToColumn(
        buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.DATE }),
        'not-a-date',
      ),
    ).toThrow();
  });

  it('rejects a non-date-like value (boolean) for a DATE definition', () => {
    expect(() =>
      routeCustomFieldValueToColumn(
        buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.DATE }),
        true,
      ),
    ).toThrow();
  });

  it('keeps a valid ISO date string unchanged (String(value), no Date/ISO normalization)', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.DATE }),
      '2026-07-11T00:00:00.000Z',
    );

    expect(result.valueDate).toBe('2026-07-11T00:00:00.000Z');
  });

  it('routes a SELECT value into valueOptionId', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.SELECT }),
      'option-uuid-1',
    );

    expect(result.valueOptionId).toBe('option-uuid-1');
    expect(result.valueOptionIds).toBeNull();
  });

  it('routes a MULTISELECT value into valueOptionIds', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.MULTISELECT }),
      ['option-uuid-1', 'option-uuid-2'],
    );

    expect(result.valueOptionIds).toEqual(['option-uuid-1', 'option-uuid-2']);
    expect(result.valueOptionId).toBeNull();
  });

  // ─── 5.6/5.7 — NUMBER rounds to scale BEFORE persisting (BR-TOOLS-CUSTOM-FIELD-002) ─

  it('rounds 100/3 to "33.33" for a scale: 2 definition', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.NUMBER, scale: 2 }),
      100 / 3,
    );

    expect(result.valueNumber).toBe('33.33');
  });

  it('leaves 10.5 unchanged as "10.50" for a scale: 2 definition (pad, do not truncate)', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.NUMBER, scale: 2 }),
      10.5,
    );

    expect(result.valueNumber).toBe('10.50');
  });

  it('rounds to 0 decimals when scale is null (defaults to integer)', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.NUMBER, scale: null }),
      7.8,
    );

    expect(result.valueNumber).toBe('8');
  });

  it('rejects a non-numeric value for a NUMBER definition', () => {
    expect(() =>
      routeCustomFieldValueToColumn(
        buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.NUMBER, scale: 2 }),
        'not-a-number',
      ),
    ).toThrow();
  });

  // ─── null/undefined handling ────────────────────────────────────────────────

  it('returns every column null when the value is null (clearing an existing value)', () => {
    const result = routeCustomFieldValueToColumn(
      buildDefinition({ type: ToolsCustomFieldDefinitionTypeEnum.TEXT }),
      null,
    );

    expect(result).toEqual({
      valueText: null,
      valueNumber: null,
      valueDate: null,
      valueBoolean: null,
      valueOptionId: null,
      valueOptionIds: null,
    });
  });
});
