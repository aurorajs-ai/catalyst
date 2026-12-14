/**
 * The developer-owned `project.composition.ts` of each stack as `catalyst new` ships it: empty. The
 * packager writes these into the scaffold (`scripts/packager/lib/scaffold-composition.mjs`); no
 * render writes them afterwards, so they are NOT part of `generateBackendComposition` or
 * `generateFrontendComposition`. A project's own copy, the monorepo's included, fills up from here.
 */

const BACKEND_PROJECT_COMPOSITION = `/**
 * The developer-owned composition file of the backend: the ONE place where this project registers
 * its own wiring. Generated composition files (\`app.module.ts\`, \`bridges.module.ts\`,
 * \`aurora-drizzle-schema.ts\`, \`aurora-field-schemas.ts\`) import these exports and spread them after
 * the entries of the installed packages, so an install never rewrites what you put here.
 *
 * Belongs here: the modules of your bounded contexts, their Drizzle schema and relations (their
 * cross-bounded-context relations included), their aggregate field schemas and the bridge
 * providers they need. \`catalyst generate\` registers your modules here.
 * Does NOT belong here: anything owned by a package (\`catalyst add\` registers it for you).
 */
import type { FieldSchema } from '@aurorajs.dev/core-back';
import type { ModuleMetadata } from '@nestjs/common';

/** Modules spread last into \`AppModule.imports\`. */
export const projectModules: NonNullable<ModuleMetadata['imports']> = [];

/** Drizzle tables of your bounded contexts, spread last into \`auroraDrizzleSchema\`. */
export const projectDrizzleSchema = {};

/** Drizzle relations of your bounded contexts, spread last into \`auroraDrizzleRelations\`. */
export const projectDrizzleRelations = {};

/** Field schemas by aggregate name, spread last into \`auroraFieldSchemas\`. */
export const projectFieldSchemas: Record<string, FieldSchema[]> = {};

/**
 * MCP module entries (\`hasMcp: true\`) of your modules, spread last into \`auroraMcpModules\`.
 * \`catalyst generate\` registers and removes them.
 */
export const projectMcpModules: Array<
  Record<'aggregateName' | 'description' | 'id' | 'paginateOperation' | 'permission', string>
> = [];

/** Entries spread last into the matching array of \`BridgesModule\`. */
export const projectBridges: Required<Pick<ModuleMetadata, 'imports' | 'providers' | 'exports'>> = {
  imports: [],
  providers: [],
  exports: [],
};
`;

const FRONTEND_PROJECT_COMPOSITION = `/**
 * The developer-owned composition file of the frontend: the ONE place where this project registers
 * its own wiring. Generated composition files (\`routes.ts\`, \`navigation-data.ts\`,
 * \`aurora-widget.providers.ts\`, \`aurora-port.providers.ts\`) import these exports. The routes come
 * before the package routes, so one of yours can claim a path ('/' included); every other export is
 * spread after the entries of the installed packages. An install never rewrites what you put here.
 *
 * Belongs here: the routes of your bounded contexts, their navigation entries and icons, their
 * widget providers and any extra application provider (a port binding of your own, for example).
 * \`catalyst generate\` registers your bounded contexts here.
 * Does NOT belong here: anything generated or owned by a package (\`catalyst add\` registers it
 * for you), and the cross-bounded-context logic itself, which stays in its own module.
 */
import type { EnvironmentProviders, Provider } from '@angular/core';
import type { Routes } from '@angular/router';
import type { NavItem } from './domains/admin/layout/sidebar/types';

/** Lazy routes mounted under the admin layout, before the package routes. */
export const projectRoutes: Routes = [];

/** Sidebar entries per section, spread last in the matching section of \`navigationData\`. */
export const projectNavigation: Record<
  'projects' | 'navMain' | 'navSecondary' | 'packages',
  NavItem[]
> = {
  projects: [],
  navMain: [],
  navSecondary: [],
  packages: [],
};

/** Icons of the entries above, merged into \`navigationIcons\` (\`provideIcons\` input). */
export const projectNavigationIcons: Record<string, string> = {};

/** Widget providers of your bounded contexts, merged into \`auroraWidgetProviders\`. */
export const projectWidgetProviders: EnvironmentProviders[] = [];

/** Extra application providers, spread last in \`auroraPortProviders\` so they win a token. */
export const projectProviders: Array<EnvironmentProviders | Provider> = [];
`;

/** The empty developer-owned composition file of each stack, keyed by its path relative to the stack. */
export const EMPTY_PROJECT_COMPOSITION = {
  backend: { 'src/project.composition.ts': BACKEND_PROJECT_COMPOSITION },
  frontend: { 'src/app/project.composition.ts': FRONTEND_PROJECT_COMPOSITION },
} as const;
