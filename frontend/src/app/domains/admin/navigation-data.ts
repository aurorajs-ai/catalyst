/**
 * @aurora-catalyst-generated
 * @source cliter/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { projectNavigation, projectNavigationIcons } from '../../project.composition';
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
import { hubNavigation } from './apps/hub';
import { hubIcons } from './apps/hub/hub-icons.providers';
import { iamNavigation } from './apps/iam';
import { iamIcons } from './apps/iam/iam-icons.providers';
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
    ...productionPlanningNavigation,
    ...businessPartnerPortalNavigation,
    ...projectNavigation.projects,
  ] satisfies NavItem[],
  // "Platform": cross-functional modules for platform administration.
  navMain: [
    ...queueManagerNavigation,
    ...toolsNavigation,
    ...iamNavigation,
    ...oAuthNavigation,
    ...automationNavigation,
    ...commonNavigation,
    ...fiscalNavigation,
    ...hubNavigation,
    ...reportingNavigation,
    ...sapIntegrationNavigation,
    ...projectNavigation.navMain,
  ] satisfies NavItem[],
  navSecondary: [...projectNavigation.navSecondary] satisfies NavItem[],
  packages: [...projectNavigation.packages] satisfies NavItem[],
});

export const navigationIcons = {
  ...queueManagerIcons,
  ...toolsIcons,
  ...iamIcons,
  ...oAuthIcons,
  ...automationIcons,
  ...commonIcons,
  ...dashboardIcons,
  ...fiscalIcons,
  ...hubIcons,
  ...productionPlanningIcons,
  ...reportingIcons,
  ...sapIntegrationIcons,
  ...businessPartnerPortalIcons,
  ...projectNavigationIcons,
};
