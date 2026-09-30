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
    ],
  },
];
