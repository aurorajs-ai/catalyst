import { businessPartnerPortalNavigation } from './bounded-contexts/business-partner-portal';
import { gapFinderWorkbenchNavigation } from './bounded-contexts/gap-finder/workbench';
import { hubNavigation } from './bounded-contexts/hub';
import { iamNavigation } from './bounded-contexts/iam';
import { northwindNavigation } from './bounded-contexts/northwind';
import { oAuthNavigation } from './bounded-contexts/o-auth';
import { queueManagerNavigation } from './bounded-contexts/queue-manager';
import { reportingNavigation } from './bounded-contexts/reporting';
import { sapIntegrationNavigation } from './bounded-contexts/sap-integration';
import { toolsNavigation } from './bounded-contexts/tools';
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
