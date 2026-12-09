import { expect } from 'chai';

import {
  FRONTEND_COMPOSITION_PATHS,
  generateFrontendComposition,
} from '../../../src/generator/domain/frontend-composition.js';
import {
  type PackageManifest,
  parsePackageManifests,
} from '../../../src/generator/domain/package-manifest.js';

const HEADER = `/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
`;

const ROUTES = 'src/app/domains/admin/routes.ts';
const NAVIGATION = 'src/app/domains/admin/navigation-data.ts';
const WIDGETS = 'src/app/aurora-widget.providers.ts';
const PORTS = 'src/app/aurora-port.providers.ts';

function routes(packageRoutes: string): string {
  return `${HEADER}import { Routes } from '@angular/router';
import { authenticationGuard } from '@aurora';
import { projectRoutes } from '../../project.composition';

export default [
  {
    path: '',
    canActivate: [authenticationGuard],
    canActivateChild: [authenticationGuard],
    loadComponent: () => import('./layout/layout.component'),
    children: [
      // The project's routes come first, so one of them can claim '/' (a landing redirect).
      ...projectRoutes,
      // The scaffold ships a placeholder home page at '/'. Replace it by generating
      // your first bounded context with the Aurora Catalyst CLI.
      {
        path: '',
        loadComponent: () => import('./home/home.component'),
      },
${packageRoutes}      {
        path: 'manual',
        loadComponent: () => import('../../../@aurora/modules/manual/manual.page'),
      },
      {
        path: 'manual/:chapterId',
        loadComponent: () => import('../../../@aurora/modules/manual/manual.page'),
      },
    ],
  },
] satisfies Routes;
`;
}

const WIDGETS_DOC = `/**
 * Composition-root aggregator of every bounded context's Aurora widget providers.
 *
 * Widgets are a FRAMEWORK primitive: the registry token and \`AuroraWidgetDef\` contract live in
 * \`@aurora\`, so this aggregator is named for the framework (\`aurora-widget\`), not for the dashboard.
 * \`aurora.provider.ts\` registers the whole set with a single \`...auroraWidgetProviders\`.
 *
 * It lives at the app root because aggregating across BCs is a composition concern: inside a BC it
 * would couple that BC to the others, inside \`@aurora\` it would invert the framework->app
 * dependency (HR-PORTS-001).
 */
`;

const PORTS_DOC = `/**
 * One provider per framework port that the scaffold or a package binds. The scaffold's default
 * adapter stays until a package binds the token. The project's own providers come from
 * \`project.composition.ts\` last, so they win (Angular resolves a token to its last provider).
 */
`;

function source(name: string, content: Record<string, unknown>) {
  return {
    content: { kind: 'framework', label: name, name, ...content },
    file: `blueprint/packages/${name}.yaml`,
  };
}

function manifestSet(): PackageManifest[] {
  return parsePackageManifests([
    source('reporting', {
      frontend: {
        bindings: [
          {
            adapter: {
              from: './domains/admin/apps/reporting/custom-field/adapters',
              name: 'CustomFieldCatalogReportingAdapter',
            },
            token: {
              from: '@aurora/components/custom-field-capture-form/custom-field-catalog.service',
              name: 'CustomFieldCatalogService',
            },
          },
        ],
        navigation: { projects: ['reporting'] },
        paths: ['src/app/domains/admin/apps/reporting'],
        routes: ['reporting'],
        widgets: ['reporting'],
      },
      requires: ['identity'],
    }),
    source('identity', {
      frontend: {
        bindings: [
          {
            adapter: {
              from: './domains/admin/apps/iam/account/adapters',
              name: 'CurrentAccountIamAdapter',
            },
            token: { from: '@aurora/modules/authentication', name: 'CurrentAccountService' },
          },
        ],
        navigation: { navMain: ['iam'] },
        paths: ['src/app/domains/admin/apps/iam'],
        routes: ['iam'],
        widgets: ['iam'],
      },
    }),
  ]);
}

describe('generateFrontendComposition', () => {
  describe('empty package set', () => {
    const files = generateFrontendComposition([]);

    it('emits exactly the four frontend composition files', () => {
      expect(Object.keys(files)).to.have.members([...FRONTEND_COMPOSITION_PATHS]);
      expect(FRONTEND_COMPOSITION_PATHS).to.have.lengthOf(4);
    });

    it('generates routes.ts', () => {
      expect(files[ROUTES]).to.equal(routes(''));
    });

    it('generates navigation-data.ts', () => {
      expect(files[NAVIGATION]).to.equal(`${HEADER}import { projectNavigation, projectNavigationIcons } from '../../project.composition';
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
`);
    });

    it('generates aurora-widget.providers.ts', () => {
      expect(files[WIDGETS]).to.equal(`${HEADER}import type { EnvironmentProviders } from '@angular/core';
import { projectWidgetProviders } from './project.composition';
${WIDGETS_DOC}export const auroraWidgetProviders: EnvironmentProviders[] = [...projectWidgetProviders];
`);
    });

    it('generates aurora-port.providers.ts binding the anonymous current account, the sessionStorage layout store and no views store', () => {
      expect(files[PORTS]).to.equal(`${HEADER}import type { EnvironmentProviders, Provider } from '@angular/core';
import { DataTableLayoutStore } from '@aurora/components/data-table/services/data-table-layout-store';
import { DataTableViewsStore } from '@aurora/components/data-table/services/data-table-views-store';
import { NoDataTableViewsStore } from '@aurora/components/data-table/services/no-data-table-views-store';
import { SessionStorageDataTableLayoutStore } from '@aurora/components/data-table/services/session-storage-data-table-layout-store';
import {
  AnonymousCurrentAccountAdapter,
  CurrentAccountService,
} from '@aurora/modules/authentication';
import { projectProviders } from './project.composition';
${PORTS_DOC}export const auroraPortProviders: Array<EnvironmentProviders | Provider> = [
  { provide: CurrentAccountService, useClass: AnonymousCurrentAccountAdapter },
  { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
  { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
  ...projectProviders,
];
`);
    });
  });

  describe('two-package set', () => {
    const files = generateFrontendComposition(manifestSet());

    it('generates routes.ts with the required package first and long entries wrapped', () => {
      expect(files[ROUTES]).to.equal(
        routes(`      {
        path: 'iam',
        loadChildren: () => import('./apps/iam/iam.routes').then((m) => m.iamRoutes),
      },
      {
        path: 'reporting',
        loadChildren: () =>
          import('./apps/reporting/reporting.routes').then((m) => m.reportingRoutes),
      },
`),
      );
    });

    it('generates navigation-data.ts with each section and the icons of every navigation entry', () => {
      expect(files[NAVIGATION]).to.equal(`${HEADER}import { projectNavigation, projectNavigationIcons } from '../../project.composition';
import { iamNavigation } from './apps/iam';
import { iamIcons } from './apps/iam/iam-icons.providers';
import { reportingNavigation } from './apps/reporting';
import { reportingIcons } from './apps/reporting/reporting-icons.providers';
import type { NavItem } from './layout/sidebar/types';

export const navigationData = () => ({
  // "Projects": the dashboard and business domains (projects).
  projects: [...reportingNavigation, ...projectNavigation.projects] satisfies NavItem[],
  // "Platform": cross-functional modules for platform administration.
  navMain: [...iamNavigation, ...projectNavigation.navMain] satisfies NavItem[],
  navSecondary: [...projectNavigation.navSecondary] satisfies NavItem[],
  packages: [...projectNavigation.packages] satisfies NavItem[],
});

export const navigationIcons = {
  ...iamIcons,
  ...reportingIcons,
  ...projectNavigationIcons,
};
`);
    });

    it('generates aurora-widget.providers.ts', () => {
      expect(files[WIDGETS]).to.equal(`${HEADER}import type { EnvironmentProviders } from '@angular/core';
import { iamWidgetProviders } from './domains/admin/apps/iam/widgets/iam.widgets';
import { reportingWidgetProviders } from './domains/admin/apps/reporting/widgets/reporting.widgets';
import { projectWidgetProviders } from './project.composition';
${WIDGETS_DOC}export const auroraWidgetProviders: EnvironmentProviders[] = [
  ...iamWidgetProviders,
  ...reportingWidgetProviders,
  ...projectWidgetProviders,
];
`);
    });

    it('generates aurora-port.providers.ts with the manifest adapter replacing the default', () => {
      expect(files[PORTS]).to.equal(`${HEADER}import type { EnvironmentProviders, Provider } from '@angular/core';
import { CustomFieldCatalogService } from '@aurora/components/custom-field-capture-form/custom-field-catalog.service';
import { DataTableLayoutStore } from '@aurora/components/data-table/services/data-table-layout-store';
import { DataTableViewsStore } from '@aurora/components/data-table/services/data-table-views-store';
import { NoDataTableViewsStore } from '@aurora/components/data-table/services/no-data-table-views-store';
import { SessionStorageDataTableLayoutStore } from '@aurora/components/data-table/services/session-storage-data-table-layout-store';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { CurrentAccountIamAdapter } from './domains/admin/apps/iam/account/adapters';
import { CustomFieldCatalogReportingAdapter } from './domains/admin/apps/reporting/custom-field/adapters';
import { projectProviders } from './project.composition';
${PORTS_DOC}export const auroraPortProviders: Array<EnvironmentProviders | Provider> = [
  { provide: CurrentAccountService, useClass: CurrentAccountIamAdapter },
  { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
  { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
  { provide: CustomFieldCatalogService, useClass: CustomFieldCatalogReportingAdapter },
  ...projectProviders,
];
`);
      expect(files[PORTS]).to.not.include('AnonymousCurrentAccountAdapter');
    });

    it('is byte-identical for any input order of the same set', () => {
      const manifests = manifestSet();

      expect(generateFrontendComposition([...manifests].reverse())).to.deep.equal(
        generateFrontendComposition(manifests),
      );
    });
  });

  it('expands a provider object that does not fit in one line', () => {
    const [manifest] = parsePackageManifests([
      source('tools', {
        frontend: {
          bindings: [
            {
              adapter: {
                from: './domains/admin/apps/tools/custom-field-definition/data-access/adapter',
                name: 'CustomFieldCatalogToolsAdapterWithAVeryLongName',
              },
              token: {
                from: '@aurora/components/custom-field-capture-form/custom-field-catalog.service',
                name: 'CustomFieldCatalogServiceWithAVeryLongTokenName',
              },
            },
          ],
          paths: ['src/app/domains/admin/apps/tools'],
        },
      }),
    ]);

    expect(generateFrontendComposition([manifest])[PORTS]).to.include(`  {
    provide: CustomFieldCatalogServiceWithAVeryLongTokenName,
    useClass: CustomFieldCatalogToolsAdapterWithAVeryLongName,
  },
`);
  });
});
