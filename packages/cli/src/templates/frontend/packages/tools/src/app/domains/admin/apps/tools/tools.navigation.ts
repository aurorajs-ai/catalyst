/**
 * @aurora-catalyst-generated
 * @source blueprint/tools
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
        title: 'Mailboxes',
        translation: 'navigation.Mailboxes',
        url: '/tools/mailbox',
        icon: 'lucideMailbox',
        permission: 'tools.mailbox.access',
      },
      {
        title: 'FileStorages',
        translation: 'navigation.FileStorages',
        url: '/tools/file-storage',
        icon: 'lucideFolderOutput',
        permission: 'tools.fileStorage.access',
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
        title: 'Assistant',
        translation: 'navigation.Assistant',
        url: '/tools/assistant',
        icon: 'lucideBot',
        permission: 'tools.assistant.access',
        items: [
          {
            title: 'AssistantUsagePolicies',
            translation: 'navigation.AssistantUsagePolicies',
            url: '/tools/assistant-usage-policy',
            icon: 'lucideGauge',
            permission: 'tools.assistantUsagePolicy.access',
          },
          {
            title: 'AssistantUsages',
            translation: 'navigation.AssistantUsages',
            url: '/tools/assistant-usage',
            icon: 'lucideActivity',
            permission: 'tools.assistantUsage.access',
          },
          {
            title: 'AssistantConversations',
            translation: 'navigation.AssistantConversations',
            url: '/tools/assistant-conversation',
            icon: 'lucideMessagesSquare',
            permission: 'tools.assistantConversation.access',
          },
        ],
      },
      {
        title: 'TableViews',
        translation: 'navigation.TableViews',
        url: '/tools/table-view',
        icon: 'lucideTableProperties',
        permission: 'tools.tableView.access',
      },
    ],
  },
];
