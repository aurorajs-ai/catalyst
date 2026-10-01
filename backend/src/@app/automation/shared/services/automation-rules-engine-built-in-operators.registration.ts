import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineOperatorDeclaration,
  type IAutomationRulesEngineRegistrar,
} from '@bridges/automation/rules-engine/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import {
  automationRulesEngineEquals,
  automationRulesEngineExists,
  automationRulesEngineNotEquals,
  automationRulesEngineNotExists,
} from '../functions/automation-rules-engine-operators.function.js';

const BUILT_IN_OPERATORS: AutomationRulesEngineOperatorDeclaration[] = [
  { code: 'EXISTS', label: 'Exists', requiresValue: false, evaluate: automationRulesEngineExists },
  {
    code: 'NOT_EXISTS',
    label: 'Does not exist',
    requiresValue: false,
    evaluate: automationRulesEngineNotExists,
  },
  { code: 'EQUALS', label: 'Equals', requiresValue: true, evaluate: automationRulesEngineEquals },
  {
    code: 'NOT_EQUALS',
    label: 'Does not equal',
    requiresValue: true,
    evaluate: automationRulesEngineNotEquals,
  },
];

/**
 * Registers the four PRD operators at bootstrap through the same registrar port a consumer uses for
 * a new operator (design D5), so the engine has no operator hard-wired into the evaluator.
 */
@Injectable()
export class AutomationRulesEngineBuiltInOperatorsRegistration implements OnApplicationBootstrap {
  constructor(
    @Inject(AUTOMATION_RULES_ENGINE_REGISTRAR)
    private readonly registrar: IAutomationRulesEngineRegistrar,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    for (const operator of BUILT_IN_OPERATORS) {
      await this.registrar.registerOperator(operator);
    }
  }
}
