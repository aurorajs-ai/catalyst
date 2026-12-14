/**
 * @aurora-catalyst-generated
 * @source blueprint/automation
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
        title: 'StateMachine',
        translation: 'navigation.StateMachine',
        url: '/automation/state-machine',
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
        ],
      },
      {
        title: 'RulesEngine',
        translation: 'navigation.RulesEngine',
        url: '/automation/rules-engine',
        icon: 'lucideTableProperties',
        permission: 'automation.access',
        items: [
          {
            title: 'RulesEngineDefinitions',
            translation: 'navigation.RulesEngineDefinitions',
            url: '/automation/rules-engine-definition',
            icon: 'lucideTableProperties',
            permission: 'automation.rulesEngineDefinition.access',
          },
          {
            title: 'RulesEngineEntities',
            translation: 'navigation.RulesEngineEntitiesMenu',
            url: '/automation/rules-engine-entity',
            icon: 'lucideBoxes',
            permission: 'automation.rulesEngineEntity.access',
          },
          {
            title: 'RulesEngineFields',
            translation: 'navigation.RulesEngineFieldsMenu',
            url: '/automation/rules-engine-field',
            icon: 'lucideTextCursorInput',
            permission: 'automation.rulesEngineField.access',
          },
          {
            title: 'RulesEngineOperators',
            translation: 'navigation.RulesEngineOperatorsMenu',
            url: '/automation/rules-engine-operator',
            icon: 'lucideEqual',
            permission: 'automation.rulesEngineOperator.access',
          },
          {
            title: 'RulesEngineActionTypes',
            translation: 'navigation.RulesEngineActionTypesMenu',
            url: '/automation/rules-engine-action-type',
            icon: 'lucideZap',
            permission: 'automation.rulesEngineActionType.access',
          },
          {
            title: 'RulesEngineDecisions',
            translation: 'navigation.RulesEngineDecisions',
            url: '/automation/rules-engine-decision',
            icon: 'lucideScale',
            permission: 'automation.rulesEngineDecision.access',
          },
        ],
      },
    ],
  },
];
