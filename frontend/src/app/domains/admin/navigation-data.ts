import { hubNavigation } from './bounded-contexts/hub';
import { iamNavigation } from './bounded-contexts/iam';
import { northwindNavigation } from './bounded-contexts/northwind';
import { oAuthNavigation } from './bounded-contexts/o-auth';
import { queueManagerNavigation } from './bounded-contexts/queue-manager';
import { sapIntegrationNavigation } from './bounded-contexts/sap-integration';
import type { NavItem } from './layout/sidebar/types';

export const navigationData = () => ({
  navMain: [
    {
      title: 'Dashboard',
      translation: 'navigation.Dashboard',
      url: '/dashboard',
      icon: 'lucideLayoutDashboard',
    },
    ...hubNavigation,
    ...iamNavigation,
    ...oAuthNavigation,
    ...northwindNavigation,
    ...sapIntegrationNavigation,
    ...queueManagerNavigation,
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
});
