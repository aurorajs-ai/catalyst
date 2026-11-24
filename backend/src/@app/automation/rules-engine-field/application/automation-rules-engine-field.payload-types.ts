/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import {
  AutomationCreateRulesEngineFieldInput,
  AutomationRulesEngineFieldValueTypeEnum,
  AutomationUpdateRulesEngineFieldByIdInput,
  AutomationUpdateRulesEngineFieldsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for AutomationRulesEngineField — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type AutomationCreateRulesEngineFieldPayload = AutomationCreateRulesEngineFieldInput & {
  valueType?: AutomationRulesEngineFieldValueTypeEnum;
  isLine?: boolean;
};

export type AutomationUpdateRulesEngineFieldByIdPayload =
  AutomationUpdateRulesEngineFieldByIdInput & {
    valueType?: AutomationRulesEngineFieldValueTypeEnum;
    isLine?: boolean;
  };

export type AutomationUpdateRulesEngineFieldsPayload = AutomationUpdateRulesEngineFieldsInput & {
  valueType?: AutomationRulesEngineFieldValueTypeEnum;
  isLine?: boolean;
};
