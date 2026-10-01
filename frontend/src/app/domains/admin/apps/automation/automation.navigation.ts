/**
 * @aurora-catalyst-generated
 * @source cliter/automation
 */
import type { NavItem } from '../../layout/sidebar/types';

export const automationNavigation: NavItem[] = [
  {
    title: 'Automation',
    translation: 'navigation.Automation',
    url: '/automation',
    icon: 'lucideWorkflow',
    permission: 'automation.access',
    items: [
      {
        title: 'StateMachineMachines',
        translation: 'navigation.StateMachineMachines',
        url: '/automation/state-machine-machine',
        icon: 'lucideWorkflow',
        permission: 'automation.stateMachineMachine.access',
      },
      {
        title: 'StateMachineCategories',
        translation: 'navigation.StateMachineCategories',
        url: '/automation/state-machine-category',
        icon: 'lucideTags',
        permission: 'automation.stateMachineCategory.access',
      },
      {
        title: 'StateMachineStates',
        translation: 'navigation.StateMachineStates',
        url: '/automation/state-machine-state',
        icon: 'lucideCircleDot',
        permission: 'automation.stateMachineState.access',
      },
      {
        title: 'StateMachineTransitions',
        translation: 'navigation.StateMachineTransitions',
        url: '/automation/state-machine-transition',
        icon: 'lucideArrowRightLeft',
        permission: 'automation.stateMachineTransition.access',
      },
      {
        title: 'StateMachineHistories',
        translation: 'navigation.StateMachineHistories',
        url: '/automation/state-machine-history',
        icon: 'lucideHistory',
        permission: 'automation.stateMachineHistory.access',
      },
      {
        title: 'RulesEngineEntities',
        translation: 'navigation.RulesEngineEntities',
        url: '/automation/rules-engine-entity',
        icon: 'lucideBoxes',
        permission: 'automation.rulesEngineEntity.access',
      },
      {
        title: 'RulesEngineFields',
        translation: 'navigation.RulesEngineFields',
        url: '/automation/rules-engine-field',
        icon: 'lucideTextCursorInput',
        permission: 'automation.rulesEngineField.access',
      },
      {
        title: 'RulesEngineOperators',
        translation: 'navigation.RulesEngineOperators',
        url: '/automation/rules-engine-operator',
        icon: 'lucideEqual',
        permission: 'automation.rulesEngineOperator.access',
      },
      {
        title: 'RulesEngineActionTypes',
        translation: 'navigation.RulesEngineActionTypes',
        url: '/automation/rules-engine-action-type',
        icon: 'lucideZap',
        permission: 'automation.rulesEngineActionType.access',
      },
      {
        title: 'RulesEngineConditions',
        translation: 'navigation.RulesEngineConditions',
        url: '/automation/rules-engine-condition',
        icon: 'lucideListFilter',
        permission: 'automation.rulesEngineCondition.access',
      },
      {
        title: 'RulesEngineActions',
        translation: 'navigation.RulesEngineActions',
        url: '/automation/rules-engine-action',
        icon: 'lucideZap',
        permission: 'automation.rulesEngineAction.access',
      },
      {
        title: 'RulesEngineMailboxes',
        translation: 'navigation.RulesEngineMailboxes',
        url: '/automation/rules-engine-mailbox',
        icon: 'lucideAtSign',
        permission: 'automation.rulesEngineMailbox.access',
      },
      {
        title: 'RulesEngineDestinationCodes',
        translation: 'navigation.RulesEngineDestinationCodes',
        url: '/automation/rules-engine-destination-code',
        icon: 'lucideContact',
        permission: 'automation.rulesEngineDestinationCode.access',
      },
      {
        title: 'RulesEngineRules',
        translation: 'navigation.RulesEngineRules',
        url: '/automation/rules-engine-rule',
        icon: 'lucideScale',
        permission: 'automation.rulesEngineRule.access',
      },
    ],
  },
];
