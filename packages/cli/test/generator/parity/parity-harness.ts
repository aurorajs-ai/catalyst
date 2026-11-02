/**
 * Parity harness: installs a package set on a fresh scaffold with today's imperative installers,
 * renders the same set with the pure composition generators, and compares the EFFECTIVE
 * composition entry by entry (see `composition-extractors.ts`), never the text.
 *
 * The imperative side runs the real installers (`generator/packages/installers/**`) against a temp
 * copy of the scaffold, with the injection the installer suites use: `exec` records instead of
 * running prettier or ts-node, and `install` records the `pnpm add` specifiers instead of running
 * pnpm, so no process, network or lockfile is touched. The generated side is the scaffold plus the
 * generators' output, read straight from memory.
 *
 * Every call declares its own expected differences (`exceptions`); there is no global ignore.
 * `DEVELOPER_COMPOSITION_SPREADS` is the one shared list, and a call opts into it by spreading it.
 */

import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { FrontPackageInstallerContext } from '../../../src/generator/packages/front-package-installer.js';
import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import {
  generateBackendComposition,
  orderPackageManifests,
} from '../../../src/generator/domain/backend-composition.js';
import { API_CONTAINER, APP_CONTAINER, PACKAGES } from '../../../src/generator/domain/config.js';
import { generateFrontendComposition } from '../../../src/generator/domain/frontend-composition.js';
import { envValuesToWrite } from '../../../src/generator/domain/package-env.js';
import { renderPackageJson } from '../../../src/generator/domain/package-json-composition.js';
import { loadPackageManifests } from '../../../src/generator/domain/package-manifest-loader.js';
import { type PackageManifest } from '../../../src/generator/domain/package-manifest.js';
import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import { copyDirRecursive } from '../../../src/generator/handlers/handler-utils.js';
import {
  barrelExports,
  decoratorArrayEntries,
  dependencyEntries,
  envEntries,
  navigationEntries,
  navigationIconEntries,
  nestedObjectEntries,
  objectEntries,
  portBindingEntries,
  routeEntries,
  useGuardsEntries,
  variableArrayEntries,
  widgetProviderEntries,
} from './composition-extractors.js';
import {
  classifyDifferences,
  compareEntries,
  type ParityEntry,
  type ParityException,
  type ParityReport,
} from './parity-report.js';

export { formatReport, type ParityException, type ParityReport } from './parity-report.js';

const TEMPLATES = fileURLToPath(new URL('../../../src/templates', import.meta.url));
const MANIFESTS = fileURLToPath(new URL('../../../../../cliter/packages', import.meta.url));

const DEVELOPER_BACKEND = 'developer counterpart project.composition.ts (D14)';
const DEVELOPER_FRONTEND = 'developer counterpart project.composition.ts (D16)';

/**
 * The lines the generated composition files take from the developer-owned `project.composition.ts`.
 * The imperative scaffold has no such file, so these exist only on the generated side. A call that
 * compares a whole set spreads this list into its `exceptions`.
 */
const developerSpread = (
  file: string,
  category: string,
  entry: string,
  reason: string,
): ParityException => ({ category, entry, file, presentIn: 'generated', reason });

const NAVIGATION_DATA = 'frontend/src/app/domains/admin/navigation-data.ts';
const BRIDGES_MODULE = 'backend/src/@bridges/bridges.module.ts';
const DRIZZLE_SCHEMA = 'backend/src/@config/drizzle/aurora-drizzle-schema.ts';

export const DEVELOPER_COMPOSITION_SPREADS: ParityException[] = [
  developerSpread('backend/src/app.module.ts', 'imports', '...projectModules', DEVELOPER_BACKEND),
  developerSpread(BRIDGES_MODULE, 'imports', '...projectBridges.imports', DEVELOPER_BACKEND),
  developerSpread(BRIDGES_MODULE, 'providers', '...projectBridges.providers', DEVELOPER_BACKEND),
  developerSpread(BRIDGES_MODULE, 'exports', '...projectBridges.exports', DEVELOPER_BACKEND),
  developerSpread(DRIZZLE_SCHEMA, 'schema', '...projectDrizzleSchema', DEVELOPER_BACKEND),
  developerSpread(DRIZZLE_SCHEMA, 'relations', '...projectDrizzleRelations', DEVELOPER_BACKEND),
  developerSpread(
    'backend/src/@config/drizzle/aurora-field-schemas.ts',
    'field-schemas',
    '...projectFieldSchemas',
    DEVELOPER_BACKEND,
  ),
  developerSpread(
    'frontend/src/app/domains/admin/routes.ts',
    'routes',
    '...projectRoutes',
    DEVELOPER_FRONTEND,
  ),
  developerSpread(
    'frontend/src/app/aurora-widget.providers.ts',
    'widget-providers',
    '...projectWidgetProviders',
    DEVELOPER_FRONTEND,
  ),
  developerSpread(NAVIGATION_DATA, 'navigation-icons', '...projectNavigationIcons', DEVELOPER_FRONTEND),
  ...['projects', 'navMain', 'navSecondary', 'packages'].map((section) =>
    developerSpread(
      NAVIGATION_DATA,
      `navigation.${section}`,
      `...projectNavigation.${section}`,
      DEVELOPER_FRONTEND,
    ),
  ),
];

export interface ParityOptions {
  /** Differences this call expects, each named and justified. */
  exceptions?: ParityException[];
  /** Manifest names of the set, e.g. `['tools']`; the empty set is the bare scaffold. */
  packages: string[];
}

interface Installs {
  backend: { dev: string[]; runtime: string[] };
  execCalls: string[];
}

function selectManifests(names: string[]): PackageManifest[] {
  const all = loadPackageManifests(MANIFESTS);
  const unknown = names.filter((name) => !all.some((manifest) => manifest.name === name));

  if (unknown.length > 0) throw new Error(`Unknown package manifest(s): ${unknown.join(', ')}`);

  return orderPackageManifests(all.filter((manifest) => names.includes(manifest.name)));
}

function newProject(): Project {
  return new Project({
    compilerOptions: { allowJs: true, skipLibCheck: true },
    manipulationSettings: {
      indentationText: IndentationText.TwoSpaces,
      newLineKind: NewLineKind.LineFeed,
      quoteKind: QuoteKind.Single,
      usePrefixAndSuffixTextForRename: false,
      useTrailingCommas: false,
    },
    skipAddingFilesFromTsConfig: true,
  });
}

function codeWriterFor(srcDirectory: string, apiDirectory: string) {
  return (boundedContextName: string): CodeWriter =>
    new CodeWriter({
      aggregateName: '',
      apiDirectory,
      appDirectory: APP_CONTAINER,
      boundedContextName,
      hasI18n: false,
      moduleName: '',
      moduleNames: '',
      srcDirectory,
    });
}

async function loadInstaller<T>(relative: string): Promise<T | undefined> {
  const file = fileURLToPath(
    new URL(`../../../src/generator/packages/installers/${relative}.ts`, import.meta.url),
  );

  if (!fs.existsSync(file)) return undefined;

  const module = (await import(`../../../src/generator/packages/installers/${relative}.js`)) as {
    default: T;
  };

  return module.default;
}

/** Fresh scaffold, then every manifest of the set installed by the real installers, in `requires` order. */
async function installImperatively(root: string, manifests: PackageManifest[]): Promise<Installs> {
  const backendDir = join(root, 'backend');
  const frontendDir = join(root, 'frontend');
  const installs: Installs = { backend: { dev: [], runtime: [] }, execCalls: [] };

  copyDirRecursive(join(TEMPLATES, 'backend', 'application'), backendDir);
  copyDirRecursive(join(TEMPLATES, 'frontend', 'application'), frontendDir);

  const envFile = join(TEMPLATES, 'backend', 'env', '.env');

  if (fs.existsSync(envFile)) fs.copyFileSync(envFile, join(backendDir, '.env'));

  const originalCwd = process.cwd();

  // The installers' CodeWriter joins `process.cwd()` and `srcDirectory`, as `catalyst add` does.
  process.chdir(root);

  try {
    /* eslint-disable no-await-in-loop -- packages install one after another: each wires on top of the last */
    for (const manifest of manifests) {
      const definition = PACKAGES.find((candidate) => candidate.packageFolder === manifest.name);

      if (!definition) throw new Error(`No PACKAGES entry for manifest "${manifest.name}"`);

      const folders = definition.templateTrees ?? [definition.packageFolder];

      if (definition.halves.includes('back')) {
        for (const folder of folders) {
          copyDirRecursive(join(TEMPLATES, 'backend', 'packages', folder), backendDir);
        }

        const installer = await loadInstaller<(ctx: PackageInstallerContext) => Promise<unknown>>(
          definition.packageFolder,
        );
        const project = newProject();

        await installer?.({
          codeWriterFor: codeWriterFor('backend/src', API_CONTAINER),
          cwd: backendDir,
          async exec(cmd, args) {
            installs.execCalls.push([cmd, ...args].join(' '));
          },
          async install(specifiers, options) {
            installs.backend[options?.dev ? 'dev' : 'runtime'].push(...specifiers);
          },
          project,
          sourceFile: (...segments) =>
            project.addSourceFileAtPath(join(backendDir, 'src', ...segments)),
        });
      }

      if (definition.halves.includes('front')) {
        for (const folder of folders) {
          copyDirRecursive(join(TEMPLATES, 'frontend', 'packages', folder), frontendDir);
        }

        const installer = await loadInstaller<
          (ctx: FrontPackageInstallerContext) => Promise<unknown>
        >(`front/${definition.packageFolder}`);
        const project = newProject();

        await installer?.({
          codeWriterFor: codeWriterFor('frontend/src', API_CONTAINER.replace('@', '')),
          cwd: frontendDir,
          async exec(cmd, args) {
            installs.execCalls.push([cmd, ...args].join(' '));
          },
          project,
          sourceFile: (...segments) =>
            project.addSourceFileAtPath(join(frontendDir, 'src', ...segments)),
          srcDirectory: 'frontend/src',
        });
      }
    }
    /* eslint-enable no-await-in-loop */
  } finally {
    process.chdir(originalCwd);
  }

  return installs;
}

type Reader = (file: string, optional?: boolean) => string;

function scaffoldFile(file: string): string {
  const [half, ...rest] = file.split('/');

  return join(TEMPLATES, half, 'application', ...rest);
}

function readText(path: string, file: string, optional: boolean): string {
  if (fs.existsSync(path)) return fs.readFileSync(path, 'utf8');
  if (optional) return '';

  throw new Error(`Parity: expected ${file} on this side, but it does not exist`);
}

/** The effective entries of every composition file, through `read`, which resolves one side's files. */
function collectEntries(
  read: Reader,
  dependencyEntriesOf: (file: string) => ParityEntry[],
): ParityEntry[] {
  const entries: ParityEntry[] = [];
  const add = (file: string, category: string, values: string[]): void => {
    for (const entry of values) entries.push({ category, entry, file });
  };

  const appModule = 'backend/src/app.module.ts';

  add(appModule, 'imports', decoratorArrayEntries(read(appModule), 'AppModule', 'imports'));

  const bridges = 'backend/src/@bridges/bridges.module.ts';

  for (const property of ['imports', 'providers', 'exports']) {
    add(bridges, property, decoratorArrayEntries(read(bridges), 'BridgesModule', property));
  }

  const providersBarrel = 'backend/src/@bridges/providers/index.ts';

  add(providersBarrel, 'exports', barrelExports(read(providersBarrel, true)));

  const drizzle = 'backend/src/@config/drizzle/aurora-drizzle-schema.ts';

  add(drizzle, 'schema', objectEntries(read(drizzle), 'auroraDrizzleSchema'));
  add(drizzle, 'relations', objectEntries(read(drizzle), 'auroraDrizzleRelations'));
  add(drizzle, 'crossBcRelations', nestedObjectEntries(read(drizzle), 'crossBcRelations'));

  const fieldSchemas = 'backend/src/@config/drizzle/aurora-field-schemas.ts';

  add(fieldSchemas, 'field-schemas', objectEntries(read(fieldSchemas), 'auroraFieldSchemas'));

  const authentication = 'backend/src/@config/authentication/authentication.composition.ts';

  add(authentication, 'authentication.guards', variableArrayEntries(read(authentication), 'authenticationGuards'));
  add(
    authentication,
    'authentication.providers',
    variableArrayEntries(read(authentication), 'authenticationLocalProviders'),
  );

  const authDecorator = 'backend/src/@aurora/decorators/auth.decorator.ts';

  add(authDecorator, 'auth.useGuards', useGuardsEntries(read(authDecorator)));

  const authModule = 'backend/src/@aurora/modules/authentication/authentication.module.ts';

  add(authModule, 'providers', decoratorArrayEntries(read(authModule), 'AuthenticationModule', 'providers'));

  const bullmq = 'backend/src/@config/bullmq/index.ts';

  add(bullmq, 'exports', barrelExports(read(bullmq)));

  const routes = 'frontend/src/app/domains/admin/routes.ts';

  add(routes, 'routes', routeEntries(read(routes)));

  const navigation = 'frontend/src/app/domains/admin/navigation-data.ts';

  for (const { category, entry } of navigationEntries(read(navigation))) {
    add(navigation, category, [entry]);
  }

  add(
    navigation,
    'navigation-icons',
    navigationIconEntries(
      read(navigation),
      read('frontend/src/app/domains/admin/layout/sidebar/nav-main.ts'),
    ),
  );

  const widgets = 'frontend/src/app/aurora-widget.providers.ts';

  add(widgets, 'widget-providers', widgetProviderEntries(read(widgets)));

  const auroraProvider = 'frontend/src/app/aurora.provider.ts';

  add(
    auroraProvider,
    'port-bindings',
    portBindingEntries([read(auroraProvider), read('frontend/src/app/aurora-port.providers.ts', true)]),
  );

  add('backend/.env', 'env', envEntries(read('backend/.env')));

  entries.push(
    ...dependencyEntriesOf('backend/package.json'),
    ...dependencyEntriesOf('frontend/package.json'),
  );

  return entries;
}

/** The dependencies the manifests add to the half's scaffold `package.json`, name to version. */
function declaredDependencies(half: 'backend' | 'frontend', manifests: PackageManifest[]): Map<string, string> {
  const scaffoldText = fs.readFileSync(scaffoldFile(`${half}/package.json`), 'utf8');
  const scaffold = JSON.parse(scaffoldText) as { dependencies?: Record<string, string> };
  const rendered = JSON.parse(renderPackageJson(scaffoldText, manifests, half)) as {
    dependencies: Record<string, string>;
  };

  return new Map(
    Object.entries(rendered.dependencies).filter(
      ([name, version]) => scaffold.dependencies?.[name] !== version,
    ),
  );
}

/**
 * The backend `.env` the render yields: the scaffold's, plus each manifest `env` key written only
 * when absent (D15), the rule the post-merge step applies.
 */
function renderEnv(manifests: PackageManifest[]): string {
  const base = readText(join(TEMPLATES, 'backend', 'env', '.env'), 'backend/env/.env', false);
  const added = Object.entries(envValuesToWrite(manifests, base)).map(
    ([key, value]) => `${key}=${value}\n`,
  );

  return `${base.endsWith('\n') ? base : `${base}\n`}${added.join('')}`;
}

/** Runs one package set through both paths and classifies the differences against the call's exceptions. */
export async function runParity(options: ParityOptions): Promise<ParityReport> {
  const manifests = selectManifests(options.packages);
  const root = fs.mkdtempSync(join(tmpdir(), 'aurora-parity-'));

  try {
    const installs = await installImperatively(root, manifests);
    const generatedFiles: Record<string, string> = {
      'backend/.env': renderEnv(manifests),
    };

    for (const [path, content] of Object.entries(generateBackendComposition(manifests))) {
      generatedFiles[`backend/${path}`] = content;
    }

    for (const [path, content] of Object.entries(generateFrontendComposition(manifests))) {
      generatedFiles[`frontend/${path}`] = content;
    }

    const declared = {
      backend: declaredDependencies('backend', manifests),
      frontend: declaredDependencies('frontend', manifests),
    };

    const readImperative: Reader = (file, optional = false) =>
      readText(join(root, file), file, optional);
    const readGenerated: Reader = (file, optional = false) =>
      generatedFiles[file] ?? readText(scaffoldFile(file), file, optional);

    const generatedDependencies = (file: string): ParityEntry[] =>
      [...declared[file.startsWith('backend') ? 'backend' : 'frontend']].map(([name, version]) => ({
        category: 'dependencies',
        entry: `${name}@${version}`,
        file,
      }));

    const scaffoldManifest = JSON.parse(fs.readFileSync(scaffoldFile('backend/package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const scaffoldDependencies = scaffoldManifest.dependencies;

    // Frontend installers have no `install`: their dependencies, if any, are not installed by them.
    const imperativeDependencies = (file: string): ParityEntry[] => {
      if (!file.startsWith('backend')) return [];

      return [
        ...dependencyEntries(installs.backend.runtime, declared.backend, scaffoldDependencies).map((entry) => ({
          category: 'dependencies',
          entry,
          file,
        })),
        ...dependencyEntries(installs.backend.dev, new Map(), scaffoldManifest.devDependencies).map((entry) => ({
          category: 'devDependencies',
          entry,
          file,
        })),
      ];
    };

    return classifyDifferences(
      compareEntries(
        collectEntries(readImperative, imperativeDependencies),
        collectEntries(readGenerated, generatedDependencies),
      ),
      options.exceptions ?? [],
    );
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}
