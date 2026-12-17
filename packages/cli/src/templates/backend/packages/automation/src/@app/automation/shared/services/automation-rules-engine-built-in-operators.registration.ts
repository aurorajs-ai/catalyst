import { WithSystemContext } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineOperatorDeclaration,
  type AutomationRulesEngineValueType,
  type IAutomationRulesEngineRegistrar,
} from '@bridges/automation/rules-engine/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import {
  automationRulesEngineEquals,
  automationRulesEngineExists,
  automationRulesEngineIn,
  automationRulesEngineNotEquals,
  automationRulesEngineNotExists,
  automationRulesEngineNotIn,
} from '../functions/automation-rules-engine-operators.function.js';

/** What every built-in operator compares; EQUALS and NOT_EQUALS also take a yes/no fact. */
const COMPARABLE_VALUE_TYPES: AutomationRulesEngineValueType[] = [
  'TEXT',
  'NUMBER',
  'OPTIONS',
  'REFERENCE',
];

const BUILT_IN_OPERATORS: AutomationRulesEngineOperatorDeclaration[] = [
  {
    code: 'EXISTS',
    label: 'Exists',
    valueKind: 'NONE',
    valueTypes: COMPARABLE_VALUE_TYPES,
    evaluate: automationRulesEngineExists,
  },
  {
    code: 'NOT_EXISTS',
    label: 'Does not exist',
    valueKind: 'NONE',
    valueTypes: COMPARABLE_VALUE_TYPES,
    evaluate: automationRulesEngineNotExists,
  },
  {
    code: 'EQUALS',
    label: 'Equals',
    valueKind: 'SINGLE',
    valueTypes: [...COMPARABLE_VALUE_TYPES, 'BOOLEAN'],
    evaluate: automationRulesEngineEquals,
  },
  {
    code: 'NOT_EQUALS',
    label: 'Does not equal',
    valueKind: 'SINGLE',
    valueTypes: [...COMPARABLE_VALUE_TYPES, 'BOOLEAN'],
    evaluate: automationRulesEngineNotEquals,
  },
  {
    code: 'IN',
    label: 'Is one of',
    valueKind: 'LIST',
    valueTypes: COMPARABLE_VALUE_TYPES,
    evaluate: automationRulesEngineIn,
  },
  {
    code: 'NOT_IN',
    label: 'Is none of',
    valueKind: 'LIST',
    valueTypes: COMPARABLE_VALUE_TYPES,
    evaluate: automationRulesEngineNotIn,
  },
];

/**
 * Registers the six built-in operators at bootstrap through the same registrar port a consumer uses for
 * a new operator (design D5), so the engine has no operator hard-wired into the evaluator.
 */
@Injectable()
export class AutomationRulesEngineBuiltInOperatorsRegistration implements OnApplicationBootstrap {
  constructor(
    @Inject(AUTOMATION_RULES_ENGINE_REGISTRAR)
    private readonly registrar: IAutomationRulesEngineRegistrar,
  ) {}

  @WithSystemContext('automation.seeder')
  async onApplicationBootstrap(): Promise<void> {
    for (const operator of BUILT_IN_OPERATORS) {
      await this.registrar.registerOperator(operator);
    }
  }
}
