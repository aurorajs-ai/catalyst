import { iamNavigation } from '../../bounded-contexts/iam';
import type { NavItem, NavUser } from './types';

export const sidebarData = {
  user: {
    name: 'Carlos',
    email: 'carlos@aurora.dev',
    avatar: '/assets/avatar.png',
  } satisfies NavUser,
  navMain: [
    {
      title: 'Dashboard',
      translation: 'navigation.Dashboard',
      url: '/dashboard',
      icon: 'lucideLayoutDashboard',
      items: [
        { title: 'Overview', translation: 'navigation.Overview', url: '/dashboard' },
        { title: 'Analytics', translation: 'navigation.Analytics', url: '/dashboard/analytics' },
      ],
    },
    ...iamNavigation,
  ] satisfies NavItem[],
  navSecondary: [
    {
      title: 'Support',
      translation: 'navigation.Support',
      url: '/support',
      icon: 'lucideLifeBuoy',
    },
    { title: 'Feedback', translation: 'navigation.Feedback', url: '/feedback', icon: 'lucideSend' },
  ] satisfies NavItem[],
  packages: [] satisfies NavItem[],
  projects: [
    {
      title: 'Design Engineering',
      translation: 'navigation.DesignEngineering',
      url: '/projects/design',
      icon: 'lucideFrame',
    },
    {
      title: 'Sales & Marketing',
      translation: 'navigation.SalesAndMarketing',
      url: '/projects/sales',
      icon: 'lucideChartPie',
    },
  ] satisfies NavItem[],
};
