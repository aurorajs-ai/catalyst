import type { NavItem } from '../../layout/sidebar/types';

export const dashboardNavigation: NavItem[] = [
  {
    title: 'Dashboard',
    translation: 'navigation.Dashboard',
    url: '/dashboard',
    icon: 'lucideLayoutDashboard',
    permission: 'dashboard.layout.access',
  },
];
