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
    ],
  },
];
