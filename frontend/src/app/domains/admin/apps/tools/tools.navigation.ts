/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import type { NavItem } from '../../layout/sidebar/types';

export const toolsNavigation: NavItem[] = [
  {
    title: 'Tools',
    translation: 'navigation.Tools',
    url: '/tools',
    icon: 'lucideToolCase',
    permission: 'tools.access',
    items: [
      {
        title: 'KeyValues',
        translation: 'navigation.KeyValues',
        url: '/tools/key-value',
        icon: 'lucideBraces',
        permission: 'tools.keyValue.access',
      },
      {
        title: 'Procedures',
        translation: 'navigation.Procedures',
        url: '/tools/procedure',
        icon: 'lucideDatabaseBackup',
        permission: 'tools.procedure.access',
      },
      {
        title: 'Migrations',
        translation: 'navigation.Migrations',
        url: '/tools/migration',
        icon: 'lucideDatabaseZap',
        permission: 'tools.migration.access',
      },
      {
        title: 'CustomFields',
        translation: 'navigation.CustomFields',
        url: '/tools/custom-field',
        icon: 'lucideTextCursorInput',
        permission: 'tools.customField.access',
        items: [
          {
            title: 'CustomFieldGroups',
            translation: 'navigation.CustomFieldGroups',
            url: '/tools/custom-field-group',
            icon: 'lucideFolderTree',
            permission: 'tools.customFieldGroup.access',
          },
          {
            title: 'CustomFieldDefinitions',
            translation: 'navigation.CustomFieldDefinitions',
            url: '/tools/custom-field-definition',
            icon: 'lucideListChecks',
            permission: 'tools.customFieldDefinition.access',
          },
          {
            title: 'CustomFieldOptions',
            translation: 'navigation.CustomFieldOptions',
            url: '/tools/custom-field-option',
            icon: 'lucideList',
            permission: 'tools.customFieldOption.access',
          },
          {
            title: 'CustomFieldEntities',
            translation: 'navigation.CustomFieldEntities',
            url: '/tools/custom-field-entity',
            icon: 'lucideDatabase',
            permission: 'tools.customFieldEntity.access',
          },
        ],
      },
      {
        title: 'StateMachineMachines',
        translation: 'navigation.StateMachineMachines',
        url: '/tools/state-machine-machine',
        icon: 'lucideWorkflow',
        permission: 'tools.stateMachineMachine.access',
      },
      {
        title: 'StateMachineCategories',
        translation: 'navigation.StateMachineCategories',
        url: '/tools/state-machine-category',
        icon: 'lucideTags',
        permission: 'tools.stateMachineCategory.access',
      },
      {
        title: 'StateMachineStates',
        translation: 'navigation.StateMachineStates',
        url: '/tools/state-machine-state',
        icon: 'lucideCircleDot',
        permission: 'tools.stateMachineState.access',
      },
      {
        title: 'StateMachineTransitions',
        translation: 'navigation.StateMachineTransitions',
        url: '/tools/state-machine-transition',
        icon: 'lucideArrowRightLeft',
        permission: 'tools.stateMachineTransition.access',
      },
      {
        title: 'StateMachineHistories',
        translation: 'navigation.StateMachineHistories',
        url: '/tools/state-machine-history',
        icon: 'lucideHistory',
        permission: 'tools.stateMachineHistory.access',
      },
    ],
  },
];
