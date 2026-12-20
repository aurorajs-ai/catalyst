/**
 * Pure generators of the frontend composition files of an installed project: a function of the
 * manifests of the resolved package set, byte-identical for the same set. They share the import and
 * wrapping helpers of the backend generators; developer registrations enter through
 * `src/app/project.composition.ts`, spread last. Specifiers carry no `.js` extension, as in every
 * file under `src/app/`.
 */

import type {
  PackageManifest,
  PackageManifestBinding,
} from './package-manifest.ts';

import { toCamelCase, toKebabCase } from '../utils/string-utils.ts';
import { orderPackageManifests } from './backend-composition.ts';
import {
  arrayProperty,
  arrayStatement,
  HEADER_WITH_DEVELOPER_COUNTERPART,
  ImportBlock,
  INDENT,
  inlineObjectElement,
  PRINT_WIDTH,
  unique,
} from './composition-format.ts';

export const FRONTEND_COMPOSITION_PATHS = [
  'src/app/domains/admin/routes.ts',
  'src/app/domains/admin/navigation-data.ts',
  'src/app/aurora-widget.providers.ts',
  'src/app/aurora-port.providers.ts',
] as const;

export type FrontendCompositionPath =
  (typeof FRONTEND_COMPOSITION_PATHS)[number];

/** Generated file content keyed by its path relative to `frontend/`. */
export type FrontendCompositionFiles = Record<FrontendCompositionPath, string>;

/**
 * The scaffold's default adapter of a port: rendered until a manifest of the set binds the token.
 * A port without a default (such as `CustomFieldCatalogService`) has no provider without a binding.
 */
const DEFAULT_BINDINGS: PackageManifestBinding[] = [
  {
    adapter: {
      from: '@aurora/modules/authentication',
      name: 'AnonymousCurrentAccountAdapter',
    },
    token: {
      from: '@aurora/modules/authentication',
      name: 'CurrentAccountService',
    },
  },
  {
    adapter: {
      from: '@aurora/components/data-table/services/session-storage-data-table-layout-store',
      name: 'SessionStorageDataTableLayoutStore',
    },
    token: {
      from: '@aurora/components/data-table/services/data-table-layout-store',
      name: 'DataTableLayoutStore',
    },
  },
  {
    adapter: {
      from: '@aurora/components/data-table/services/no-data-table-views-store',
      name: 'NoDataTableViewsStore',
    },
    token: {
      from: '@aurora/components/data-table/services/data-table-views-store',
      name: 'DataTableViewsStore',
    },
  },
];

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

function routeConstant(boundedContext: string): string {
  return `${toCamelCase(boundedContext)}Routes`;
}

/** `loadChildren: ...` wrapped the way Prettier wraps a lazy route at the route-entry indent. */
function loadChildrenProperty(indent: string, boundedContext: string): string {
  const kebab = toKebabCase(boundedContext);
  const importCall = `import('./apps/${kebab}/${kebab}.routes')`;
  const then = `.then((m) => m.${routeConstant(boundedContext)})`;
  const oneLine = `${indent}loadChildren: () => ${importCall}${then},`;

  if (oneLine.length <= PRINT_WIDTH) return `${oneLine}\n`;

  const inner = `${indent}${INDENT}`;
  const twoLines = `${inner}${importCall}${then},`;

  if (twoLines.length <= PRINT_WIDTH)
    return `${indent}loadChildren: () =>\n${twoLines}\n`;

  const argument = `(m) => m.${routeConstant(boundedContext)}`;

  return `${indent}loadChildren: () =>\n${inner}${importCall}.then(\n${inner}${INDENT}${argument},\n${inner}),\n`;
}

/**
 * `routes.ts`: the project's routes first, so they win any path ('/' included), then the lazy route
 * of every declared bounded context.
 */
export function generateRoutes(manifests: PackageManifest[]): string {
  const imports = new ImportBlock();
  const boundedContexts = unique(
    orderPackageManifests(manifests).flatMap(
      (manifest) => manifest.frontend.routes,
    ),
  );

  imports.add('@angular/router', 'Routes');
  imports.add('@aurora', 'authenticationGuard');
  imports.add('../../project.composition', 'projectRoutes');

  const entries = boundedContexts
    .map(
      (boundedContext) =>
        `      {\n        path: '${toKebabCase(boundedContext)}',\n${loadChildrenProperty('        ', boundedContext)}      },\n`,
    )
    .join('');

  return `${HEADER_WITH_DEVELOPER_COUNTERPART}${imports.render()}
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
${entries}      {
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

const section = (
  key: string,
  boundedContexts: string[],
  projectKey: string,
): string =>
  arrayProperty(
    INDENT,
    key,
    [
      ...boundedContexts.map(
        (boundedContext) => `...${toCamelCase(boundedContext)}Navigation`,
      ),
      `...projectNavigation.${projectKey}`,
    ],
    ' satisfies NavItem[]',
  );

/** `navigation-data.ts`: each sidebar section and the icons of every navigation entry. */
export function generateNavigationData(manifests: PackageManifest[]): string {
  const ordered = orderPackageManifests(manifests);
  const imports = new ImportBlock();
  const sectionContexts = (section: 'navMain' | 'projects'): string[] =>
    unique(ordered.flatMap((manifest) => manifest.frontend.navigation[section]));
  const iconContexts = unique(
    ordered.flatMap((manifest) => [
      ...manifest.frontend.navigation.projects,
      ...manifest.frontend.navigation.navMain,
    ]),
  );

  imports.add(
    '../../project.composition',
    'projectNavigation',
  );
  imports.add('../../project.composition', 'projectNavigationIcons');
  imports.add('./layout/sidebar/types', 'NavItem', true);

  for (const boundedContext of iconContexts) {
    const kebab = toKebabCase(boundedContext);
    const camel = toCamelCase(boundedContext);

    imports.add(`./apps/${kebab}`, `${camel}Navigation`);
    imports.add(`./apps/${kebab}/${kebab}-icons.providers`, `${camel}Icons`);
  }

  const icons = [
    ...iconContexts.map(
      (boundedContext) => `${INDENT}...${toCamelCase(boundedContext)}Icons,\n`,
    ),
    `${INDENT}...projectNavigationIcons,\n`,
  ].join('');

  return `${HEADER_WITH_DEVELOPER_COUNTERPART}${imports.render()}
export const navigationData = () => ({
  // "Projects": the dashboard and business domains (projects).
${section('projects', sectionContexts('projects'), 'projects')}  // "Platform": cross-functional modules for platform administration.
${section('navMain', sectionContexts('navMain'), 'navMain')}${section('navSecondary', [], 'navSecondary')}${section('packages', [], 'packages')}});

export const navigationIcons = {
${icons}};
`;
}

/** `aurora-widget.providers.ts`: the widget providers of every declared bounded context. */
export function generateWidgetProviders(manifests: PackageManifest[]): string {
  const imports = new ImportBlock();
  const boundedContexts = unique(
    orderPackageManifests(manifests).flatMap(
      (manifest) => manifest.frontend.widgets,
    ),
  );

  imports.add('@angular/core', 'EnvironmentProviders', true);
  imports.add('./project.composition', 'projectWidgetProviders');

  for (const boundedContext of boundedContexts) {
    imports.add(
      `./domains/admin/apps/${boundedContext}/widgets/${boundedContext}.widgets`,
      `${toCamelCase(boundedContext)}WidgetProviders`,
    );
  }

  const items = [
    ...boundedContexts.map(
      (boundedContext) => `...${toCamelCase(boundedContext)}WidgetProviders`,
    ),
    '...projectWidgetProviders',
  ];

  return `${HEADER_WITH_DEVELOPER_COUNTERPART}${imports.render()}${WIDGETS_DOC}${arrayStatement('export const auroraWidgetProviders: EnvironmentProviders[] = ', items)}`;
}

/** The bindings to render: each default unless a manifest binds its token, then the other bindings. */
function resolveBindings(manifests: PackageManifest[]): PackageManifestBinding[] {
  const declared = manifests.flatMap((manifest) => manifest.frontend.bindings);
  const declaredByToken = new Map(
    declared.map((binding) => [binding.token.name, binding]),
  );
  const defaults = DEFAULT_BINDINGS.map(
    (binding) => declaredByToken.get(binding.token.name) ?? binding,
  );
  const defaultTokens = new Set(
    DEFAULT_BINDINGS.map((binding) => binding.token.name),
  );

  return [
    ...defaults,
    ...declared.filter((binding) => !defaultTokens.has(binding.token.name)),
  ];
}

/** `aurora-port.providers.ts`: one provider per bound framework port, defaults included. */
export function generatePortProviders(manifests: PackageManifest[]): string {
  const imports = new ImportBlock();
  const bindings = resolveBindings(orderPackageManifests(manifests));

  imports.add('@angular/core', 'EnvironmentProviders', true);
  imports.add('@angular/core', 'Provider', true);
  imports.add('./project.composition', 'projectProviders');

  for (const { adapter, token } of bindings) {
    imports.add(token.from, token.name);
    imports.add(adapter.from, adapter.name);
  }

  const providers = bindings
    .map(({ adapter, token }) =>
      inlineObjectElement(INDENT, [
        ['provide', token.name],
        ['useClass', adapter.name],
      ]),
    )
    .join('');

  return `${HEADER_WITH_DEVELOPER_COUNTERPART}${imports.render()}${PORTS_DOC}export const auroraPortProviders: Array<EnvironmentProviders | Provider> = [
${providers}${INDENT}...projectProviders,
];
`;
}

/** Every frontend composition file for the package set, keyed by its path relative to `frontend/`. */
export function generateFrontendComposition(
  manifests: PackageManifest[],
): FrontendCompositionFiles {
  return {
    'src/app/aurora-port.providers.ts': generatePortProviders(manifests),
    'src/app/aurora-widget.providers.ts': generateWidgetProviders(manifests),
    'src/app/domains/admin/navigation-data.ts': generateNavigationData(manifests),
    'src/app/domains/admin/routes.ts': generateRoutes(manifests),
  };
}
