import { automationNavigation } from './apps/automation';
import { businessPartnerPortalNavigation } from './apps/business-partner-portal';
import { commonNavigation } from './apps/common';
import { fiscalNavigation } from './apps/fiscal';
import { fixtureNavigation } from './apps/fixture';
import { hubNavigation } from './apps/hub';
import { iamNavigation } from './apps/iam';
import { northwindNavigation } from './apps/northwind';
import { oAuthNavigation } from './apps/o-auth';
import { productionPlanningNavigation } from './apps/production-planning';
import { queueManagerNavigation } from './apps/queue-manager';
import { reportingNavigation } from './apps/reporting';
import { sapIntegrationNavigation } from './apps/sap-integration';
import { toolsNavigation } from './apps/tools';
import type { NavItem } from './layout/sidebar/types';

export const navigationData = () => ({
  // "Projects": the dashboard and business domains (projects).
  projects: [
    {
      title: 'Dashboard',
      translation: 'navigation.Dashboard',
      url: '/dashboard',
      icon: 'lucideLayoutDashboard',
      permission: 'dashboard.layout.access',
    },
    ...businessPartnerPortalNavigation,
    ...northwindNavigation,
    ...productionPlanningNavigation,
  ] satisfies NavItem[],
  // "Platform": cross-functional modules for platform administration.
  navMain: [
    ...hubNavigation,
    ...reportingNavigation,
    ...queueManagerNavigation,
    ...sapIntegrationNavigation,
    ...iamNavigation,
    ...oAuthNavigation,
    ...toolsNavigation,
    ...commonNavigation,
    ...fixtureNavigation,
    ...fiscalNavigation,
    ...automationNavigation,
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
});
