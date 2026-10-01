/**
 * @aurora-catalyst-generated
 * @source cliter/automation
 */
import { automationRulesEngineActionTypeTable } from '@app/automation/rules-engine-action-type/index.js';
import { automationRulesEngineActionTable } from '@app/automation/rules-engine-action/index.js';
import { automationRulesEngineConditionTable } from '@app/automation/rules-engine-condition/index.js';
import { automationRulesEngineDestinationCodeMailboxTable } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { automationRulesEngineDestinationCodeTable } from '@app/automation/rules-engine-destination-code/index.js';
import { automationRulesEngineEntityTable } from '@app/automation/rules-engine-entity/index.js';
import { automationRulesEngineFieldTable } from '@app/automation/rules-engine-field/index.js';
import { automationRulesEngineMailboxTable } from '@app/automation/rules-engine-mailbox/index.js';
import { automationRulesEngineOperatorTable } from '@app/automation/rules-engine-operator/index.js';
import { automationRulesEngineRuleTable } from '@app/automation/rules-engine-rule/index.js';
import { automationStateMachineCategoryTable } from '@app/automation/state-machine-category/index.js';
import { automationStateMachineHistoryTable } from '@app/automation/state-machine-history/index.js';
import { automationStateMachineMachineTable } from '@app/automation/state-machine-machine/index.js';
import { automationStateMachineStateTable } from '@app/automation/state-machine-state/index.js';
import { automationStateMachineTransitionRoleTable } from '@app/automation/state-machine-transition-role/index.js';
import { automationStateMachineTransitionTable } from '@app/automation/state-machine-transition/index.js';
import { defineRelations } from 'drizzle-orm';

export const automationSchema = {
  automationStateMachineMachine: automationStateMachineMachineTable,
  automationStateMachineCategory: automationStateMachineCategoryTable,
  automationStateMachineState: automationStateMachineStateTable,
  automationStateMachineTransition: automationStateMachineTransitionTable,
  automationStateMachineTransitionRole: automationStateMachineTransitionRoleTable,
  automationStateMachineHistory: automationStateMachineHistoryTable,
  automationRulesEngineEntity: automationRulesEngineEntityTable,
  automationRulesEngineField: automationRulesEngineFieldTable,
  automationRulesEngineOperator: automationRulesEngineOperatorTable,
  automationRulesEngineActionType: automationRulesEngineActionTypeTable,
  automationRulesEngineMailbox: automationRulesEngineMailboxTable,
  automationRulesEngineDestinationCode: automationRulesEngineDestinationCodeTable,
  automationRulesEngineDestinationCodeMailbox: automationRulesEngineDestinationCodeMailboxTable,
  automationRulesEngineRule: automationRulesEngineRuleTable,
  automationRulesEngineCondition: automationRulesEngineConditionTable,
  automationRulesEngineAction: automationRulesEngineActionTable,
};

export const automationRelations = defineRelations(automationSchema, (r) => ({
  automationStateMachineMachine: {},
  automationStateMachineCategory: {
    machine: r.one.automationStateMachineMachine({
      from: r.automationStateMachineCategory.machineId,
      to: r.automationStateMachineMachine.id,
    }),
  },
  automationStateMachineState: {
    machine: r.one.automationStateMachineMachine({
      from: r.automationStateMachineState.machineId,
      to: r.automationStateMachineMachine.id,
    }),
    category: r.one.automationStateMachineCategory({
      from: r.automationStateMachineState.categoryId,
      to: r.automationStateMachineCategory.id,
    }),
  },
  automationStateMachineTransition: {
    machine: r.one.automationStateMachineMachine({
      from: r.automationStateMachineTransition.machineId,
      to: r.automationStateMachineMachine.id,
    }),
    fromState: r.one.automationStateMachineState({
      from: r.automationStateMachineTransition.fromStateId,
      to: r.automationStateMachineState.id,
    }),
    toState: r.one.automationStateMachineState({
      from: r.automationStateMachineTransition.toStateId,
      to: r.automationStateMachineState.id,
    }),
  },
  automationStateMachineTransitionRole: {
    stateMachineTransition: r.one.automationStateMachineTransition({
      from: r.automationStateMachineTransitionRole.stateMachineTransitionId,
      to: r.automationStateMachineTransition.id,
    }),
  },
  automationStateMachineHistory: {
    machine: r.one.automationStateMachineMachine({
      from: r.automationStateMachineHistory.machineId,
      to: r.automationStateMachineMachine.id,
    }),
    fromState: r.one.automationStateMachineState({
      from: r.automationStateMachineHistory.fromStateId,
      to: r.automationStateMachineState.id,
    }),
    toState: r.one.automationStateMachineState({
      from: r.automationStateMachineHistory.toStateId,
      to: r.automationStateMachineState.id,
    }),
  },
  automationRulesEngineEntity: {},
  automationRulesEngineField: {
    entity: r.one.automationRulesEngineEntity({
      from: r.automationRulesEngineField.entityId,
      to: r.automationRulesEngineEntity.id,
    }),
  },
  automationRulesEngineOperator: {},
  automationRulesEngineActionType: {
    entity: r.one.automationRulesEngineEntity({
      from: r.automationRulesEngineActionType.entityId,
      to: r.automationRulesEngineEntity.id,
    }),
  },
  automationRulesEngineMailbox: {},
  automationRulesEngineDestinationCode: {
    mailboxes: r.many.automationRulesEngineMailbox({
      from: r.automationRulesEngineDestinationCode.id.through(
        r.automationRulesEngineDestinationCodeMailbox.rulesEngineDestinationCodeId,
      ),
      to: r.automationRulesEngineMailbox.id.through(
        r.automationRulesEngineDestinationCodeMailbox.mailboxId,
      ),
    }),
  },
  automationRulesEngineDestinationCodeMailbox: {
    rulesEngineDestinationCode: r.one.automationRulesEngineDestinationCode({
      from: r.automationRulesEngineDestinationCodeMailbox.rulesEngineDestinationCodeId,
      to: r.automationRulesEngineDestinationCode.id,
    }),
    mailbox: r.one.automationRulesEngineMailbox({
      from: r.automationRulesEngineDestinationCodeMailbox.mailboxId,
      to: r.automationRulesEngineMailbox.id,
    }),
  },
  automationRulesEngineRule: {
    entity: r.one.automationRulesEngineEntity({
      from: r.automationRulesEngineRule.entityId,
      to: r.automationRulesEngineEntity.id,
    }),
    conditions: r.many.automationRulesEngineCondition({
      from: r.automationRulesEngineRule.id,
      to: r.automationRulesEngineCondition.ruleId,
    }),
    actions: r.many.automationRulesEngineAction({
      from: r.automationRulesEngineRule.id,
      to: r.automationRulesEngineAction.ruleId,
    }),
  },
  automationRulesEngineCondition: {
    rule: r.one.automationRulesEngineRule({
      from: r.automationRulesEngineCondition.ruleId,
      to: r.automationRulesEngineRule.id,
    }),
    field: r.one.automationRulesEngineField({
      from: r.automationRulesEngineCondition.fieldId,
      to: r.automationRulesEngineField.id,
    }),
    operator: r.one.automationRulesEngineOperator({
      from: r.automationRulesEngineCondition.operatorId,
      to: r.automationRulesEngineOperator.id,
    }),
  },
  automationRulesEngineAction: {
    rule: r.one.automationRulesEngineRule({
      from: r.automationRulesEngineAction.ruleId,
      to: r.automationRulesEngineRule.id,
    }),
    actionType: r.one.automationRulesEngineActionType({
      from: r.automationRulesEngineAction.actionTypeId,
      to: r.automationRulesEngineActionType.id,
    }),
  },
}));
