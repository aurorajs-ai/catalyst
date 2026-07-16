import { businessPartnerPortalNavigation } from './apps/business-partner-portal';
import { commonNavigation } from './apps/common';
import { gapFinderWorkbenchNavigation } from './apps/gap-finder/workbench';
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
  // "Proyectos": el dashboard y los dominios de negocio (proyectos).
  projects: [
    {
      title: 'Dashboard',
      translation: 'navigation.Dashboard',
      url: '/dashboard',
      icon: 'lucideLayoutDashboard',
    },
    ...businessPartnerPortalNavigation,
    ...northwindNavigation,
    ...productionPlanningNavigation,
    ...gapFinderWorkbenchNavigation,
  ] satisfies NavItem[],
  // "Plataforma": módulos transversales de administración de la plataforma.
  navMain: [
    ...hubNavigation,
    ...reportingNavigation,
    ...queueManagerNavigation,
    ...sapIntegrationNavigation,
    ...iamNavigation,
    ...oAuthNavigation,
    ...toolsNavigation,
    ...commonNavigation,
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
