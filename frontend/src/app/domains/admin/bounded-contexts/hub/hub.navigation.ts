/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 */
import type { NavItem } from '../../layout/sidebar/types';

export const hubNavigation: NavItem[] = [
  {
    title: 'Hub',
    translation: 'navigation.Hub',
    url: '/hub',
    icon: 'lucideLayoutGrid',
    items: [
      {
        title: 'Dashboard',
        translation: 'navigation.HubDashboard',
        url: '/hub/dashboard',
        icon: 'lucideLayoutGrid',
      },
      {
        title: 'Apps',
        translation: 'navigation.Apps',
        url: '/hub/app',
        icon: 'lucideLayoutGrid',
      },
    ],
  },
];
