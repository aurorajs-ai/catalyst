/**
 * Supplier-side adapter for the `IAutomationRulesEngineEvaluator` port (add-rules-engine, design.md
 * D6/D7). Zero-leak variant: registered in `AutomationModule.providers`.
 *
 * It owns the I/O around the pure run function: it reads the active rules of the entity on every
 * call (no cache, so an edit applies to the next evaluation), joins the consumer's transaction or
 * opens its own, gives each action a savepoint of that transaction and, after the last action,
 * writes the decision row of the call in that same transaction.
 */
import { AutomationCreateRulesEngineDecisionService } from '@app/automation/rules-engine-decision/application/create/automation-create-rules-engine-decision.service.js';
import { AutomationFindRulesEngineEntityService } from '@app/automation/rules-engine-entity/application/find/automation-find-rules-engine-entity.service.js';
import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/index.js';
import {
  AutomationRulesEngineMoveToStateService,
  AutomationRulesEngineRegistryService,
  automationRulesEngineContentHash,
  automationRulesEngineRun,
  type AutomationRulesEngineRunRule,
} from '@app/automation/shared/index.js';
import {
  DRIZZLE_CONNECTION,
  uuid,
  type DrizzleDatabaseLike,
  type HandlerMeta,
  type RepositoryOptions,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import {
  AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineEvaluationContext,
  type AutomationRulesEngineEvaluationResult,
  type AutomationRulesEngineItem,
  type IAutomationRulesEngineEvaluator,
} from '../ports/index.js';

@Injectable()
export class AutomationRulesEngineEvaluatorAdapter implements IAutomationRulesEngineEvaluator {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly registry: AutomationRulesEngineRegistryService,
    private readonly getRulesService: AutomationGetRulesEngineRulesService,
    private readonly moveToStateService: AutomationRulesEngineMoveToStateService,
    private readonly findEntityService: AutomationFindRulesEngineEntityService,
    private readonly createDecisionService: AutomationCreateRulesEngineDecisionService,
  ) {}

  async evaluate<TItem extends AutomationRulesEngineItem>(
    entityType: string,
    item: TItem,
    options: RepositoryOptions,
    context: AutomationRulesEngineEvaluationContext,
  ): Promise<AutomationRulesEngineEvaluationResult> {
    const entity = this.registry.findEntity(entityType);

    if (!entity) {
      throw new Error(`Rules engine entity "${entityType}" is not registered in this process`);
    }

    const consumerTransaction = options.transaction as DrizzleDatabaseLike | undefined;

    if (consumerTransaction) {
      return this.run(entity, item, options, context, consumerTransaction);
    }

    return (await this.db.transaction!((transaction) =>
      this.run(entity, item, { ...options, transaction }, context, transaction),
    )) as AutomationRulesEngineEvaluationResult;
  }

  private async run<TItem extends AutomationRulesEngineItem>(
    entity: AutomationRulesEngineEntityDeclaration,
    item: TItem,
    options: RepositoryOptions,
    context: AutomationRulesEngineEvaluationContext,
    transaction: DrizzleDatabaseLike,
  ): Promise<AutomationRulesEngineEvaluationResult> {
    const handlerMeta: HandlerMeta = { timezone: process.env.TZ, repositoryOptions: options };
    const rows = await this.getRulesService.main(
      {
        where: { isActive: { eq: true }, entity: { entityType: { eq: entity.entityType } } },
        relations: {
          conditions: { relations: { field: true, operator: true } },
          actions: { relations: { actionType: true } },
        },
      },
      {},
      handlerMeta,
    );

    const rules: AutomationRulesEngineRunRule[] = rows.map((rule) => ({
      id: rule.id,
      rowId: rule.rowId,
      definitionId: rule.definitionId,
      definitionRowId: rule.definitionRowId,
      name: rule.name,
      priority: rule.priority,
      isStopsEvaluation: rule.isStopsEvaluation,
      conditions: (rule.conditions ?? []).map((condition) => ({
        id: condition!.id,
        rowId: condition!.rowId,
        fieldCode: condition!.field!.code,
        operatorCode: condition!.operator!.code,
        value: condition!.value ?? null,
        values: condition!.values ?? null,
      })),
      actions: (rule.actions ?? []).map((action) => ({
        id: action!.id,
        rowId: action!.rowId,
        actionTypeCode: action!.actionType!.code,
        sort: action!.sort,
        parameters: (action!.parameters ?? {}) as Record<string, unknown>,
      })),
    }));

    const { stateMachines } = entity;
    // One state id per bound field and run, advanced by each successful move of that field, so a
    // second move starts where the first one left (design D9).
    const runState = stateMachines
      ? Object.fromEntries(
          stateMachines.map((binding) => [binding.field, binding.readStateId(item)]),
        )
      : undefined;

    const result = await automationRulesEngineRun({
      entityType: entity.entityType,
      item,
      rules,
      options,
      findField: (code) => entity.fields.find((field) => field.code === code),
      findOperator: (code) => this.registry.findOperator(code),
      findAction: (code) => {
        if (code === AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE) {
          return stateMachines && runState
            ? {
                execute: (context) =>
                  this.moveToStateService.main({
                    entityType: entity.entityType,
                    item,
                    parameters: context.parameters,
                    options: context.options,
                    stateBindings: stateMachines,
                    runState,
                  }),
              }
            : undefined;
        }

        return entity.actions.find((action) => action.code === code);
      },
      runInSavepoint: (callback) =>
        transaction.transaction!((savepoint) =>
          callback({ ...options, transaction: savepoint }),
        ) as ReturnType<typeof callback>,
    });

    await this.recordDecision(entity.entityType, item.id, rules, result, context, handlerMeta);

    return result;
  }

  /**
   * Writes the decision row of the call with the run's options, so it commits or rolls back with the
   * actions it describes. A failed insert fails the evaluation: nothing catches it. The entity row is
   * read here, not taken from the rules, because an entity with no active rule still gets a decision.
   *
   * @rule BR-AUTOMATION-RULES-ENGINE-035 (one decision per call, written after the last action in
   * the evaluation's transaction, for every consumer and also when no rule matched)
   */
  private async recordDecision(
    entityType: string,
    itemId: string,
    rules: AutomationRulesEngineRunRule[],
    result: AutomationRulesEngineEvaluationResult,
    context: AutomationRulesEngineEvaluationContext,
    handlerMeta: HandlerMeta,
  ): Promise<void> {
    const entityRow = await this.findEntityService.main(
      { where: { entityType: { eq: entityType } } },
      {},
      handlerMeta,
    );

    await this.createDecisionService.main(
      {
        id: uuid(),
        entityId: entityRow.id,
        itemId,
        accountId: context.accountId,
        contentHash: automationRulesEngineContentHash(rules),
        stoppedAtRuleId: result.stoppedAtRuleId,
        facts: result.facts,
        // The condition and action ids are left out: every save of a definition recreates them.
        rules: result.rules.map((rule) => ({
          ruleId: rule.ruleId,
          definitionId: rule.definitionId,
          definitionRowId: rule.definitionRowId,
          ruleName: rule.ruleName,
          priority: rule.priority,
          isMatched: rule.isMatched,
          conditions: rule.conditions.map((condition) => ({
            fieldCode: condition.fieldCode,
            operatorCode: condition.operatorCode,
            value: condition.value,
            values: condition.values,
            outcome: condition.outcome,
            ...(condition.error ? { error: condition.error } : {}),
          })),
          actions: rule.actions.map((action) => ({
            actionTypeCode: action.actionTypeCode,
            sort: action.sort,
            parameters: action.parameters,
            status: action.status,
            ...(action.output ? { output: action.output } : {}),
            ...(action.error ? { error: action.error } : {}),
          })),
        })),
      },
      handlerMeta,
    );
  }
}
