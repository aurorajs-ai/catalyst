/**
 * Supplier-side adapter for the `IAutomationRulesEngineEvaluator` port (add-rules-engine, design.md
 * D6/D7). Zero-leak variant: registered in `AutomationModule.providers`.
 *
 * It owns the I/O around the pure run function: it reads the active rules of the entity on every
 * call (no cache, so an edit applies to the next evaluation), joins the consumer's transaction or
 * opens its own, and gives each action a savepoint of that transaction.
 */
import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/index.js';
import {
  AutomationRulesEngineDestinationResolverService,
  AutomationRulesEngineMoveToStateService,
  AutomationRulesEngineRegistryService,
  automationRulesEngineRun,
  type AutomationRulesEngineRunRule,
} from '@app/automation/shared/index.js';
import {
  DRIZZLE_CONNECTION,
  type DrizzleDatabaseLike,
  type RepositoryOptions,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import type {
  AutomationRulesEngineEntityDeclaration,
  AutomationRulesEngineEvaluationResult,
  AutomationRulesEngineItem,
  IAutomationRulesEngineEvaluator,
} from '../ports/index.js';
import { AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE } from './automation-rules-engine-move-to-state.constant.js';

@Injectable()
export class AutomationRulesEngineEvaluatorAdapter implements IAutomationRulesEngineEvaluator {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly registry: AutomationRulesEngineRegistryService,
    private readonly getRulesService: AutomationGetRulesEngineRulesService,
    private readonly destinationResolver: AutomationRulesEngineDestinationResolverService,
    private readonly moveToStateService: AutomationRulesEngineMoveToStateService,
  ) {}

  async evaluate<TItem extends AutomationRulesEngineItem>(
    entityType: string,
    item: TItem,
    options: RepositoryOptions,
  ): Promise<AutomationRulesEngineEvaluationResult> {
    const entity = this.registry.findEntity(entityType);

    if (!entity) {
      throw new Error(`Rules engine entity "${entityType}" is not registered in this process`);
    }

    const consumerTransaction = options.transaction as DrizzleDatabaseLike | undefined;

    if (consumerTransaction) {
      return this.run(entity, item, options, consumerTransaction);
    }

    return (await this.db.transaction!((transaction) =>
      this.run(entity, item, { ...options, transaction }, transaction),
    )) as AutomationRulesEngineEvaluationResult;
  }

  private async run<TItem extends AutomationRulesEngineItem>(
    entity: AutomationRulesEngineEntityDeclaration,
    item: TItem,
    options: RepositoryOptions,
    transaction: DrizzleDatabaseLike,
  ): Promise<AutomationRulesEngineEvaluationResult> {
    const rows = await this.getRulesService.main(
      {
        where: { isActive: { eq: true }, entity: { entityType: { eq: entity.entityType } } },
        relations: {
          conditions: { relations: { field: true, operator: true } },
          actions: { relations: { actionType: true } },
        },
      },
      {},
      { timezone: process.env.TZ, repositoryOptions: options },
    );

    const rules: AutomationRulesEngineRunRule[] = rows.map((rule) => ({
      id: rule.id,
      rowId: rule.rowId,
      name: rule.name,
      priority: rule.priority,
      conditions: (rule.conditions ?? []).map((condition) => ({
        id: condition!.id,
        rowId: condition!.rowId,
        fieldCode: condition!.field!.code,
        operatorCode: condition!.operator!.code,
        value: condition!.value ?? null,
      })),
      actions: (rule.actions ?? []).map((action) => ({
        id: action!.id,
        rowId: action!.rowId,
        actionTypeCode: action!.actionType!.code,
        sort: action!.sort,
        parameters: (action!.parameters ?? {}) as Record<string, unknown>,
      })),
    }));

    const { stateMachine } = entity;
    // One state id per run, advanced by each successful move, so a second move starts where the
    // first one left (design D9).
    const runState = stateMachine ? { stateId: stateMachine.readStateId(item) } : undefined;

    return automationRulesEngineRun({
      entityType: entity.entityType,
      item,
      rules,
      options,
      findField: (code) => entity.fields.find((field) => field.code === code),
      findOperator: (code) => this.registry.findOperator(code),
      findAction: (code) => {
        if (code === AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE) {
          return stateMachine && runState
            ? {
                execute: (context) =>
                  this.moveToStateService.main({
                    entityType: entity.entityType,
                    item,
                    parameters: context.parameters,
                    options: context.options,
                    stateBinding: stateMachine,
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
      createDestinations: (facts, actionOptions) => ({
        findByCode: (code) => this.destinationResolver.findByCode(code, actionOptions),
        findByField: (fieldCode) =>
          this.destinationResolver.findByField(fieldCode, facts, actionOptions),
      }),
    });
  }
}
