import { automationNavigation } from './apps/automation';
import { automationIcons } from './apps/automation/automation-icons.providers';
import { businessPartnerPortalNavigation } from './apps/business-partner-portal';
import { businessPartnerPortalIcons } from './apps/business-partner-portal/business-partner-portal-icons.providers';
import { commonNavigation } from './apps/common';
import { commonIcons } from './apps/common/common-icons.providers';
import { dashboardNavigation } from './apps/dashboard';
import { dashboardIcons } from './apps/dashboard/dashboard-icons.providers';
import { fiscalNavigation } from './apps/fiscal';
import { fiscalIcons } from './apps/fiscal/fiscal-icons.providers';
import { fixtureNavigation } from './apps/fixture';
import { fixtureIcons } from './apps/fixture/fixture-icons.providers';
import { hubNavigation } from './apps/hub';
import { hubIcons } from './apps/hub/hub-icons.providers';
import { iamNavigation } from './apps/iam';
import { iamIcons } from './apps/iam/iam-icons.providers';
import { northwindNavigation } from './apps/northwind';
import { northwindIcons } from './apps/northwind/northwind-icons.providers';
import { oAuthNavigation } from './apps/o-auth';
import { oAuthIcons } from './apps/o-auth/o-auth-icons.providers';
import { productionPlanningNavigation } from './apps/production-planning';
import { productionPlanningIcons } from './apps/production-planning/production-planning-icons.providers';
import { queueManagerNavigation } from './apps/queue-manager';
import { queueManagerIcons } from './apps/queue-manager/queue-manager-icons.providers';
import { reportingNavigation } from './apps/reporting';
import { reportingIcons } from './apps/reporting/reporting-icons.providers';
import { sapIntegrationNavigation } from './apps/sap-integration';
import { sapIntegrationIcons } from './apps/sap-integration/sap-integration-icons.providers';
import { toolsNavigation } from './apps/tools';
import { toolsIcons } from './apps/tools/tools-icons.providers';
import type { NavItem } from './layout/sidebar/types';

export const navigationData = () => ({
  // "Projects": the dashboard and business domains (projects).
  projects: [
    ...dashboardNavigation,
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
  navSecondary: [] satisfies NavItem[],
  packages: [] satisfies NavItem[],
});

export const navigationIcons = {
  ...dashboardIcons,
  // TODO, cambiar iconos: lucideGamepadDirectional llega vía hubIcons (declararlo aquí además duplica la clave: TS2783)
  ...hubIcons,
  ...iamIcons,
  ...oAuthIcons,
  ...northwindIcons,
  ...reportingIcons,
  ...sapIntegrationIcons,
  ...queueManagerIcons,
  ...toolsIcons,
  ...businessPartnerPortalIcons,
  ...productionPlanningIcons,
  ...commonIcons,
  ...fixtureIcons,
  ...fiscalIcons,
  ...automationIcons,
};
