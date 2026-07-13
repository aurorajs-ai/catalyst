/**
 * Tasks 5.4-5.7 (design.md D2 point 1, spec `custom-field-value-generation`, BR-TOOLS-CUSTOM-FIELD-002).
 *
 * Pure routing function: given a resolved `IamCustomFieldDefinition` (from
 * `ICustomFieldDefinitionReader`) and an incoming raw value, produces the exact typed-column
 * payload for `iam_tag_custom_field_value` — exactly ONE `value_*` column set, every other one
 * `null` on that row (spec: "Un valor NO SHALL persistirse en más de una columna de valor
 * simultáneamente").
 *
 * `NUMBER` values are rounded to `definition.scale` decimal places BEFORE being handed to
 * `@ApplySchema`/the repository — the decimal type-handler gotcha (`catalyst-field-schema`):
 * it validates the digit count of `value.toString()` without rounding, so an unrounded float
 * (e.g. `100 / 3`) throws "exceeds precision" instead of persisting `33.33`.
 */
import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql';
import { IamCustomFieldDefinition } from '@bridges/iam/custom-field';
import { BadRequestException } from '@nestjs/common';

export interface IamTagCustomFieldValueColumns {
  valueText: string | null;
  valueNumber: string | null;
  valueDate: string | null;
  valueBoolean: boolean | null;
  valueOptionId: string | null;
  valueOptionIds: string[] | null;
}

const EMPTY_COLUMNS: IamTagCustomFieldValueColumns = {
  valueText: null,
  valueNumber: null,
  valueDate: null,
  valueBoolean: null,
  valueOptionId: null,
  valueOptionIds: null,
};

export function routeCustomFieldValueToColumn(
  definition: IamCustomFieldDefinition,
  value: unknown,
): IamTagCustomFieldValueColumns {
  if (value === null || value === undefined) {
    return { ...EMPTY_COLUMNS };
  }

  switch (definition.type) {
    case ToolsCustomFieldDefinitionTypeEnum.TEXT:
      return { ...EMPTY_COLUMNS, valueText: String(value) };

    case ToolsCustomFieldDefinitionTypeEnum.NUMBER: {
      const numeric = typeof value === 'number' ? value : Number(value);
      if (Number.isNaN(numeric)) {
        throw new BadRequestException(
          `Custom field "${definition.key}" expects a numeric value, received: ${String(value)}`,
        );
      }
      const scale = definition.scale ?? 0;
      return { ...EMPTY_COLUMNS, valueNumber: numeric.toFixed(scale) };
    }

    case ToolsCustomFieldDefinitionTypeEnum.DATE:
      return { ...EMPTY_COLUMNS, valueDate: String(value) };

    case ToolsCustomFieldDefinitionTypeEnum.BOOLEAN:
      return { ...EMPTY_COLUMNS, valueBoolean: Boolean(value) };

    case ToolsCustomFieldDefinitionTypeEnum.SELECT:
      return { ...EMPTY_COLUMNS, valueOptionId: String(value) };

    case ToolsCustomFieldDefinitionTypeEnum.MULTISELECT:
      return {
        ...EMPTY_COLUMNS,
        valueOptionIds: Array.isArray(value) ? value.map(String) : [String(value)],
      };

    default:
      throw new BadRequestException(
        `Custom field "${definition.key}" has an unsupported type: ${String(definition.type)}`,
      );
  }
}
