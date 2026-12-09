/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { projectNavigation, projectNavigationIcons } from '../../project.composition';
import type { NavItem } from './layout/sidebar/types';

export const navigationData = () => ({
  // "Projects": the dashboard and business domains (projects).
  projects: [...projectNavigation.projects] satisfies NavItem[],
  // "Platform": cross-functional modules for platform administration.
  navMain: [...projectNavigation.navMain] satisfies NavItem[],
  navSecondary: [...projectNavigation.navSecondary] satisfies NavItem[],
  packages: [...projectNavigation.packages] satisfies NavItem[],
});

export const navigationIcons = {
  ...projectNavigationIcons,
};
