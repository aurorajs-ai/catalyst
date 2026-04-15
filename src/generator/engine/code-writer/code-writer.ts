import type {
  ArrayLiteralExpression,
  CallExpression,
  InitializerExpressionGetableNode,
  ObjectLiteralExpression,
  SourceFile,
  StringLiteral,
} from 'ts-morph';

import * as fs from 'node:fs';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { Property } from '../../domain/model.js';

import {
  ADMIN_CONTAINER,
  API_CONTAINER,
  APP_CONTAINER,
  DASHBOARD_CONTAINER,
  DASHBOARD_TRANSLATIONS,
  SCHEMA_DEFINITION_EXTENSION,
} from '../../domain/config.js';
import {
  getForeignRelationshipProperties,
  getWithoutTimestampsProperties,
  hasI18nProperties,
  uuid,
} from '../../domain/property-filters.js';
import {
  toCamelCase,
  toKebabCase,
  toPascalCase,
} from '../../utils/string-utils.js';
import { formatCode } from '../prettier-engine.js';
import { ArrayDriver } from './drivers/array.driver.js';
import { ImportDriver } from './drivers/import.driver.js';
import { getInitializer } from './helpers.js';

export interface CodeWriterOptions {
  aggregateName: string;
  apiDirectory: string;
  appDirectory: string;
  boundedContextName: string;
  hasI18n: boolean;
  moduleName: string;
  moduleNames: string;
  srcDirectory: string;
}

export class CodeWriter {
  public readonly aggregateName: string;
  public readonly apiDirectory: string;
  public readonly appDirectory: string;
  public readonly boundedContextName: string;
  public readonly hasI18n: boolean;
  public readonly moduleName: string;
  public readonly moduleNames: string;
  public readonly srcDirectory: string;
  private project: Project;
  private savedFiles: Set<string> = new Set();

  constructor(opts: CodeWriterOptions) {
    this.aggregateName = opts.aggregateName;
    this.apiDirectory = opts.apiDirectory;
    this.appDirectory = opts.appDirectory;
    this.boundedContextName = opts.boundedContextName;
    this.hasI18n = opts.hasI18n;
    this.moduleName = opts.moduleName;
    this.moduleNames = opts.moduleNames;
    this.srcDirectory = opts.srcDirectory;

    this.project = new Project({
      manipulationSettings: {
        indentationText: IndentationText.TwoSpaces,
        newLineKind: NewLineKind.LineFeed,
        quoteKind: QuoteKind.Single,
        usePrefixAndSuffixTextForRename: false,
        useTrailingCommas: false,
      },
      tsConfigFilePath: join(
        process.cwd(),
        opts.srcDirectory,
        '..',
        'tsconfig.json',
      ),
    });
  }

  // ─── Back-End ────────────────────────────────────────────────────

  addSeedPermissions(): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const bcCamel = toCamelCase(this.boundedContextName);
    const modCamel = toCamelCase(this.moduleName);

    const seedFilePath = join(
      process.cwd(),
      this.srcDirectory,
      this.appDirectory,
      bcKebab,
      `${bcKebab}.seed.ts`,
    );

    if (!fs.existsSync(seedFilePath)) return;

    const sourceFile = this.project.addSourceFileAtPath(seedFilePath);
    const regionTag = `${bcCamel}.${modCamel}`;

    // Skip if permissions for this module already exist
    if (sourceFile.getFullText().includes(`'${regionTag}.access'`)) {
      return;
    }

    // Get permissions array
    const permissionsDecl = sourceFile.getVariableDeclaration('permissions');
    if (!permissionsDecl) return;
    const permissionsArray = getInitializer(
      permissionsDecl,
    ) as ArrayLiteralExpression;
    if (!permissionsArray) return;

    // Get boundedContextId from first entry in boundedContexts array
    const bcDecl = sourceFile.getVariableDeclaration('boundedContexts');
    if (!bcDecl) return;
    const bcArray = getInitializer(bcDecl) as ArrayLiteralExpression;
    const firstBc = bcArray.getElements()[0] as ObjectLiteralExpression;
    const idProp = firstBc.getPropertyOrThrow(
      'id',
    ) as InitializerExpressionGetableNode;
    const boundedContextId = (
      getInitializer(idProp) as unknown as StringLiteral
    )
      ?.getText()
      .slice(1, -1);

    // Build permission entries with deterministic UUIDs
    const actions = ['access', 'get', 'create', 'update', 'upsert', 'delete'];
    const entries = actions.map((action) => {
      const permName = `${regionTag}.${action}`;
      return [
        '  {',
        `    id: '${uuid(permName)}',`,
        `    name: '${permName}',`,
        `    boundedContextId: '${boundedContextId}',`,
        '    roleIds: [],',
        '  },',
      ].join('\n');
    });

    const block = [
      '',
      `  /* #region ${regionTag} */`,
      entries.join('\n'),
      `  /* #endregion ${regionTag} */`,
    ].join('\n');

    // Insert before the closing bracket of the permissions array
    const arrayEnd = permissionsArray.getEnd() - 1;
    sourceFile.insertText(arrayEnd, block + '\n');

    this.saveAndTrack(sourceFile);
  }

  declareBackApplicationItemsInModule(): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const bcPascal = toPascalCase(this.boundedContextName);
    const modKebab = toKebabCase(this.moduleName);
    const modPascal = toPascalCase(this.moduleName);

    const sourceFile = this.project.addSourceFileAtPath(
      join(
        process.cwd(),
        this.srcDirectory,
        this.apiDirectory,
        bcKebab,
        `${bcKebab}.module.ts`,
      ),
    );

    const decoratorArgs = this.getModuleDecoratorArguments(
      sourceFile,
      `${bcPascal}Module`,
      'Module',
    );

    // providers array
    const providersArray = getInitializer(
      decoratorArgs.getProperty(
        'providers',
      ) as InitializerExpressionGetableNode,
    ) as ArrayLiteralExpression;

    // controllers array
    const controllersArray = getInitializer(
      decoratorArgs.getProperty(
        'controllers',
      ) as InitializerExpressionGetableNode,
    ) as ArrayLiteralExpression;

    // register imports from bounded context @app
    const appImports = [
      `${bcPascal}Models`,
      `${bcPascal}Handlers`,
      `${bcPascal}Services`,
      `${bcPascal}Repositories`,
    ];

    ImportDriver.createImportItems(
      sourceFile,
      `${APP_CONTAINER}/${bcKebab}`,
      appImports,
    );

    // register imports from @api
    const apiImports = [
      `${bcPascal}${modPascal}ApiControllers`,
      `${bcPascal}${modPascal}ApiResolvers`,
    ];

    ImportDriver.createImportItems(sourceFile, `./${modKebab}`, apiImports);

    // add models to ORM array
    const modelArrayArgument = this.getModelArrayArgument(decoratorArgs);
    ArrayDriver.addArrayItem(
      sourceFile,
      `...${bcPascal}Models`,
      modelArrayArgument,
    );

    // add to providers
    const providerItems = [
      `...${bcPascal}Handlers`,
      `...${bcPascal}Services`,
      `...${bcPascal}Repositories`,
    ];

    providerItems.push(`...${bcPascal}${modPascal}ApiResolvers`);

    ArrayDriver.addArrayItems(sourceFile, providerItems, providersArray);

    // add to controllers
    ArrayDriver.addArrayItem(
      sourceFile,
      `...${bcPascal}${modPascal}ApiControllers`,
      controllersArray,
    );

    this.saveAndTrack(sourceFile);
  }

  declareBackBoundedContextModuleInApplicationModule(): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const bcPascal = toPascalCase(this.boundedContextName);

    const sourceFile = this.project.addSourceFileAtPath(
      join(process.cwd(), this.srcDirectory, 'app.module.ts'),
    );

    const decoratorArgs = this.getModuleDecoratorArguments(
      sourceFile,
      'AppModule',
      'Module',
    );

    const modules = ImportDriver.getImportedDeclarations(sourceFile);
    if (modules.includes(`${bcPascal}Module`)) return;

    // import module
    ImportDriver.createImportItems(
      sourceFile,
      `${API_CONTAINER}/${bcKebab}/${bcKebab}.module`,
      [`${bcPascal}Module`],
    );

    // register module
    const importsArray = getInitializer(
      decoratorArgs.getProperty('imports') as InitializerExpressionGetableNode,
    ) as ArrayLiteralExpression;

    ArrayDriver.addArrayItems(sourceFile, [`${bcPascal}Module`], importsArray);

    this.saveAndTrack(sourceFile);
  }

  declareFrontBoundedContext(): void {
    const bcKebab = toKebabCase(this.boundedContextName);

    const routesPath = join(
      process.cwd(),
      this.srcDirectory,
      ADMIN_CONTAINER,
      'routes.ts',
    );

    if (!fs.existsSync(routesPath)) return;

    const sourceFile = this.project.addSourceFileAtPath(routesPath);

    // Find the children array inside the default-exported route object.
    // Structure: export default [{ path: '', children: [ ... ] }]
    const defaultExport = sourceFile.getExportAssignment(
      (d) => !d.isExportEquals(),
    );
    if (!defaultExport) return;

    // Handle both `export default [...]` and `export default [...] satisfies Routes`
    let expr = defaultExport.getExpression();
    // If wrapped in SatisfiesExpression, unwrap it
    if (expr && 'getExpression' in expr && expr.getKindName() === 'SatisfiesExpression') {
      expr = (expr as unknown as { getExpression(): typeof expr }).getExpression();
    }

    const routesArray = expr as ArrayLiteralExpression;
    if (!routesArray?.getElements) return;

    // The first element should be the layout route with `children`
    const layoutRoute = routesArray.getElements()[0] as ObjectLiteralExpression | undefined;
    if (!layoutRoute) return;

    const childrenProp = layoutRoute.getProperty('children') as InitializerExpressionGetableNode | undefined;
    if (!childrenProp) return;

    const childrenArray = getInitializer(childrenProp) as ArrayLiteralExpression;

    // Check if the bounded context route already exists
    for (const element of childrenArray.getElements() as ObjectLiteralExpression[]) {
      const pathProp = element.getProperty('path') as InitializerExpressionGetableNode | undefined;
      if (!pathProp) continue;

      const pathValue = getInitializer(pathProp) as unknown as StringLiteral;
      if (pathValue.getText() === `'${bcKebab}'`) return;
    }

    // Add the new bounded context route
    childrenArray.addElement(
      `{\n  path: '${bcKebab}',\n  loadChildren: () => import('./bounded-contexts/${bcKebab}/${bcKebab}.routes').then((m) => m.${toCamelCase(this.boundedContextName)}Routes),\n}`,
      { useNewLines: true },
    );

    this.saveAndTrack(sourceFile);
  }

  declareFrontComponents(): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const bcPascal = toPascalCase(this.boundedContextName);
    const modKebab = toKebabCase(this.moduleName);
    const modPascal = toPascalCase(this.moduleName);

    const sourceFile = this.project.addSourceFileAtPath(
      join(
        process.cwd(),
        this.srcDirectory,
        DASHBOARD_CONTAINER,
        bcKebab,
        `${bcKebab}.module.ts`,
      ),
    );

    const decoratorArgs = this.getModuleDecoratorArguments(
      sourceFile,
      `${bcPascal}Module`,
      'NgModule',
    );

    const declarationsArray = getInitializer(
      decoratorArgs.getProperty(
        'declarations',
      ) as InitializerExpressionGetableNode,
    ) as ArrayLiteralExpression;

    ImportDriver.createImportItems(
      sourceFile,
      `./${modKebab}/${modKebab}-list.component`,
      [`${modPascal}ListComponent`],
    );

    ImportDriver.createImportItems(
      sourceFile,
      `./${modKebab}/${modKebab}-detail.component`,
      [`${modPascal}DetailComponent`],
    );

    ArrayDriver.addArrayItems(
      sourceFile,
      [`${modPascal}DetailComponent`, `${modPascal}ListComponent`],
      declarationsArray,
    );

    this.saveAndTrack(sourceFile);
  }

  async formatSavedFiles(): Promise<void> {
    for (const filePath of this.savedFiles) {
      const code = fs.readFileSync(filePath, 'utf8');
      // eslint-disable-next-line no-await-in-loop
      const formatted = await formatCode(code, filePath);
      if (formatted !== code) {
        fs.writeFileSync(filePath, formatted, 'utf8');
      }
    }
  }

  generateBackAppBoundedContextReferences(
    properties: Property[],
    excluded: string[] = [],
  ): void {
    if (excluded.includes('src/@app/**')) return;

    const bcKebab = toKebabCase(this.boundedContextName);
    const bcPascal = toPascalCase(this.boundedContextName);
    const modKebab = toKebabCase(this.moduleName);
    const modPascal = toPascalCase(this.moduleName);

    const sourceFile = this.project.addSourceFileAtPath(
      join(
        process.cwd(),
        this.srcDirectory,
        this.appDirectory,
        bcKebab,
        'index.ts',
      ),
    );

    // register imports
    const imports = [
      `${bcPascal}${modPascal}Handlers`,
      `${bcPascal}${modPascal}Services`,
      `${bcPascal}${modPascal}Model`,
      `${bcPascal}Sequelize${modPascal}Repository`,
    ];

    ImportDriver.createImportItems(sourceFile, `./${modKebab}`, imports);

    // handlers
    ArrayDriver.addArrayItem(
      sourceFile,
      `...${bcPascal}${modPascal}Handlers`,
      `${bcPascal}Handlers`,
    );

    // services
    ArrayDriver.addArrayItem(
      sourceFile,
      `...${bcPascal}${modPascal}Services`,
      `${bcPascal}Services`,
    );

    // models
    ArrayDriver.addArrayItem(
      sourceFile,
      `${bcPascal}${modPascal}Model`,
      `${bcPascal}Models`,
    );

    // repositories
    ArrayDriver.addArrayItem(
      sourceFile,
      `${bcPascal}Sequelize${modPascal}Repository`,
      `${bcPascal}Repositories`,
    );

    // add i18n registers
    if (hasI18nProperties(properties)) {
      const i18nImports = [
        `${bcPascal}${modPascal}I18nModel`,
        `${bcPascal}Sequelize${modPascal}I18nRepository`,
      ];

      ImportDriver.createImportItems(sourceFile, `./${modKebab}`, i18nImports);

      ArrayDriver.addArrayItem(
        sourceFile,
        `${bcPascal}${modPascal}I18nModel`,
        `${bcPascal}Models`,
      );

      ArrayDriver.addArrayItem(
        sourceFile,
        `${bcPascal}Sequelize${modPascal}I18nRepository`,
        `${bcPascal}Repositories`,
      );
    }

    this.saveAndTrack(sourceFile);
  }

  generateBackTestingForeignReferences(properties: Property[]): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const foreignRelationships = getForeignRelationshipProperties(
      properties,
      this.boundedContextName,
    );

    const cliterDir = join(process.cwd(), 'cliter', bcKebab);
    if (!fs.existsSync(cliterDir)) return;

    const yamlFiles = fs.readdirSync(cliterDir);

    for (const foreignRelationship of foreignRelationships) {
      if (!foreignRelationship.relationship?.modulePath) return;

      for (const yamlFile of yamlFiles) {
        const e2eTestFile = yamlFile.replace(
          SCHEMA_DEFINITION_EXTENSION,
          '.e2e-spec.ts',
        );
        const e2eTestPath = join(
          process.cwd(),
          'test',
          'acceptance',
          bcKebab,
          e2eTestFile,
        );

        if (fs.existsSync(e2eTestPath)) {
          const sourceFile = this.project.addSourceFileAtPath(e2eTestPath);
          // NOTE: Foreign module imports/registrations are disabled upstream
          // (can be micro-services). Keeping the save in case future logic is added.
          this.saveAndTrack(sourceFile);
        }
      }
    }
  }

  /**
   * Registers a new module entry inside the bounded context navigation file
   * (`{bc}.navigation.ts`) of the admin dashboard.
   *
   * The function locates the exported `{bcCamel}Navigation` constant —
   * which holds the BC root NavItem and its nested `items` array — and
   * appends a new NavItem pointing at the generated module:
   *
   * ```ts
   * { title: 'Users', translation: 'navigation.Users', url: '/iam/user' }
   * ```
   *
   * Behavior:
   * - Silently returns when the navigation file, the navigation variable,
   *   or the `items` array cannot be resolved (the BC may not use the
   *   dashboard).
   * - Idempotent: if an entry with the same `url` already exists, it skips
   *   the insertion so regeneration does not produce duplicates.
   * - If an `outlineIcon` is provided, it is added as the `icon` property
   *   of the NavItem.
   *
   * @param srcDirectory      Project source directory (e.g. `src`).
   * @param boundedContextName Raw bounded context name; normalized to kebab
   *                           and camelCase internally.
   * @param moduleName        Raw module name in singular form; used for the URL.
   * @param moduleNames       Raw module name in plural form; used for the
   *                          visible title and the translation key.
   * @param outlineIcon       Optional icon identifier rendered next to the
   *                          entry in the sidebar.
   */
  // eslint-disable-next-line max-params
  generateFrontNavigation(
    srcDirectory: string,
    boundedContextName: string,
    moduleName: string,
    moduleNames: string,
    outlineIcon?: string,
  ): void {
    const bcKebab = toKebabCase(boundedContextName);
    const bcCamel = toCamelCase(boundedContextName);
    const modKebab = toKebabCase(moduleName);
    const modNamesPascal = toPascalCase(moduleNames);

    const navFilePath = join(
      process.cwd(),
      srcDirectory,
      DASHBOARD_CONTAINER,
      bcKebab,
      `${bcKebab}.navigation.ts`,
    );

    if (!fs.existsSync(navFilePath)) return;

    const sourceFile = this.project.addSourceFileAtPath(navFilePath);

    // Find: export const iamNavigation: NavItem[] = [{ ..., items: [] }]
    const navigation = sourceFile.getVariableDeclaration(`${bcCamel}Navigation`);
    if (!navigation) return;

    const navArray = getInitializer(navigation) as ArrayLiteralExpression;
    if (!navArray?.getElements) return;

    // Get the first NavItem (the BC root) and its `items` array
    const bcNavItem = navArray.getElements()[0] as ObjectLiteralExpression | undefined;
    if (!bcNavItem) return;

    const itemsProp = bcNavItem.getProperty('items') as InitializerExpressionGetableNode | undefined;
    if (!itemsProp) return;

    const itemsArray = getInitializer(itemsProp) as ArrayLiteralExpression;

    // Avoid duplicates — check if a nav item with this url already exists
    const targetUrl = `'/${bcKebab}/${modKebab}'`;
    for (const element of itemsArray.getElements() as ObjectLiteralExpression[]) {
      const urlProp = element.getProperty('url') as InitializerExpressionGetableNode | undefined;
      if (!urlProp) continue;
      const urlValue = getInitializer(urlProp) as unknown as StringLiteral;
      if (urlValue.getText() === targetUrl) return;
    }

    const iconPart = outlineIcon ? `, icon: '${outlineIcon}'` : '';
    itemsArray.addElement(
      `{ title: '${modNamesPascal}', translation: 'navigation.${modNamesPascal}', url: '/${bcKebab}/${modKebab}'${iconPart} }`,
    );

    this.saveAndTrack(sourceFile);
  }

  /**
   * Ensures the sidebar-navigation i18n JSON for a given language contains
   * a translation key for the current module.
   *
   * Target file:
   * `{srcDirectory}/../{DASHBOARD_TRANSLATIONS}/navigation/{langCode}.json`
   *
   * Behavior:
   * - Reads the translation JSON as a flat `Record<string, string>`.
   * - Derives the key from `this.moduleNames` converted to PascalCase
   *   (e.g. `users` → `Users`). This key must match the one used in
   *   `generateFrontNavigation` under `translation: 'navigation.{key}'`.
   * - If the key is missing, it is added with the PascalCase value as a
   *   default placeholder — keeping the file translatable without breaking
   *   the UI.
   * - Entries are alphabetically sorted before writing to keep diffs stable.
   *
   * Unlike `generateFrontNavigation`, this method writes the file
   * directly (it is plain JSON, not a TypeScript AST), so it does not go
   * through `saveAndTrack` and is therefore not reformatted by Prettier
   * during `formatSavedFiles`.
   *
   * @param langCode ISO language code matching the filename
   *                 (e.g. `en`, `es`, `fr`).
   */
  generateFrontNavigationTranslation(langCode: string): void {
    const translationPath = join(
      process.cwd(),
      this.srcDirectory,
      '..',
      DASHBOARD_TRANSLATIONS,
      'navigation',
      `${langCode}.json`,
    );

    const translationObject = JSON.parse(
      fs.readFileSync(translationPath, 'utf8'),
    ) as Record<string, string>;

    const modsPascal = toPascalCase(this.moduleNames);
    if (translationObject[modsPascal] === undefined) {
      translationObject[modsPascal] = modsPascal;
    }

    const sorted = sortObjectByKeys(translationObject);
    fs.writeFileSync(translationPath, JSON.stringify(sorted, null, 2));
  }

  generateFrontRoutes(): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const modKebab = toKebabCase(this.moduleName);
    const modCamel = toCamelCase(this.moduleName);

    const routesFilePath = join(
      process.cwd(),
      this.srcDirectory,
      DASHBOARD_CONTAINER,
      bcKebab,
      `${bcKebab}.routes.ts`,
    );

    if (!fs.existsSync(routesFilePath)) return;

    const sourceFile = this.project.addSourceFileAtPath(routesFilePath);

    // Find the named routes array: export const iamRoutes: Routes = [...]
    const bcCamel = toCamelCase(this.boundedContextName);
    const routesVarName = `${bcCamel}Routes`;
    const routesDecl = sourceFile.getVariableDeclaration(routesVarName);
    if (!routesDecl) return;

    const routesArray = getInitializer(routesDecl) as ArrayLiteralExpression;
    if (!routesArray) return;

    // Check if this module's routes already exist
    for (const element of routesArray.getElements() as ObjectLiteralExpression[]) {
      const pathProp = element.getProperty('path') as InitializerExpressionGetableNode | undefined;
      if (!pathProp) continue;
      const pathValue = getInitializer(pathProp) as unknown as StringLiteral;
      if (pathValue.getText() === `'${modKebab}'`) return;
    }

    // Import resolvers
    ImportDriver.createImportItems(
      sourceFile,
      `./${modKebab}/data-access/${modKebab}.resolvers`,
      [
        `${modCamel}DetailResolver`,
        `${modCamel}ListResolver`,
        `${modCamel}NewResolver`,
      ],
    );

    // Add routes: list, new, edit
    routesArray.addElement(
      `{\n  path: '${modKebab}',\n  loadComponent: () => import('./${modKebab}/features/${modKebab}-list.component'),\n  resolve: { pagination: ${modCamel}ListResolver },\n}`,
      { useNewLines: true },
    );

    routesArray.addElement(
      `{\n  path: '${modKebab}/new',\n  loadComponent: () => import('./${modKebab}/features/${modKebab}-detail.component'),\n  data: { mode: 'new' },\n  resolve: { init: ${modCamel}NewResolver },\n}`,
      { useNewLines: true },
    );

    const editPath = this.hasI18n
      ? `${modKebab}/edit/:id/:langId`
      : `${modKebab}/edit/:id`;

    routesArray.addElement(
      `{\n  path: '${editPath}',\n  loadComponent: () => import('./${modKebab}/features/${modKebab}-detail.component'),\n  data: { mode: 'edit' },\n  resolve: { item: ${modCamel}DetailResolver },\n}`,
      { useNewLines: true },
    );

    this.saveAndTrack(sourceFile);
  }

  /**
   * Ensures the bounded-context i18n JSON for a given language contains
   * translation keys for every non-timestamp property of the current
   * module's aggregate.
   *
   * Target file:
   * `{srcDirectory}/../{DASHBOARD_TRANSLATIONS}/{bcKebab}/{langCode}.json`
   *
   * Structure of the JSON (example for module `tag` in BC `iam`):
   * ```json
   * {
   *   "tag": {
   *     "Tag": "Tag",
   *     "TagDetails": "Tag details",
   *     "TagDetailsDescription": "Fill in the tag information.",
   *     "Title": "Tags",
   *     "Name": "Name"
   *   }
   * }
   * ```
   * The outer key is the module in kebab-case; the inner object holds one
   * entry per aggregate property (PascalCase) plus a fixed set of
   * module-level keys described below.
   *
   * Behavior:
   * - Reads the translation JSON; if the module entry is missing or not an
   *   object, it is (re)initialized as an empty object.
   * - Iterates over the aggregate properties, skipping timestamp fields
   *   (via `getWithoutTimestampsProperties`) and the `id` property, since
   *   those are not user-facing.
   * - Adds missing property keys in PascalCase with the PascalCase value as
   *   a default placeholder — keeps the file translatable without breaking
   *   the UI.
   * - Adds (when missing) the fixed module-level keys:
   *   - `Title` → plural module name in PascalCase (e.g. `Tags`).
   *   - `{ModulePascal}` → singular module name in PascalCase (e.g. `Tag`).
   *   - `{ModulePascal}Details` → card heading. English template
   *     `"${ModulePascal} details"` (e.g. `"Tag details"`).
   *   - `{ModulePascal}DetailsDescription` → card helper text. English
   *     template `"Fill in the ${module} information."`
   *     (e.g. `"Fill in the tag information."`).
   *   The English template is written for every language and then replaced
   *   manually by translators — see
   *   `src/templates/frontend/packages/iam/public/i18n/iam/en.json` and
   *   `es.json` for the canonical example of the translated result.
   * - Entries are alphabetically sorted (both the module object and the
   *   root object) before writing to keep diffs stable.
   *
   * Unlike `generateFrontNavigation`, this method writes the file
   * directly (it is plain JSON, not a TypeScript AST), so it does not go
   * through `saveAndTrack` and is therefore not reformatted by Prettier
   * during `formatSavedFiles`.
   *
   * @param properties Aggregate properties used to derive the translation
   *                   keys. Timestamps and `id` are filtered out.
   * @param langCode   ISO language code matching the filename
   *                   (e.g. `en`, `es`, `fr`).
   */
  generateFrontTranslations(properties: Property[], langCode: string): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const modKebab = toKebabCase(this.moduleName);
    const translationPath = join(
      process.cwd(),
      this.srcDirectory,
      '..',
      DASHBOARD_TRANSLATIONS,
      bcKebab,
      `${langCode}.json`,
    );

    const translationObject = JSON.parse(
      fs.readFileSync(translationPath, 'utf8'),
    ) as Record<string, unknown>;

    // Ensure module key exists as nested object
    if (!translationObject[modKebab] || typeof translationObject[modKebab] !== 'object') {
      translationObject[modKebab] = {};
    }

    const moduleTranslations = translationObject[modKebab] as Record<string, string>;

    const names = getWithoutTimestampsProperties(properties)
      .filter((p) => p.name !== 'id')
      .map((p) => p.name);

    for (const name of names) {
      const pascalName = toPascalCase(name);
      if (moduleTranslations[pascalName] === undefined) {
        moduleTranslations[pascalName] = pascalName;
      }
    }

    // Title key holds the plural module name in PascalCase
    const pluralPascal = toPascalCase(this.moduleNames);
    if (moduleTranslations.Title === undefined) {
      moduleTranslations.Title = pluralPascal;
    }

    // Singular module name key maps to itself in PascalCase
    const singularPascal = toPascalCase(this.moduleName);
    if (moduleTranslations[singularPascal] === undefined) {
      moduleTranslations[singularPascal] = singularPascal;
    }

    // Card heading + helper text used on the detail view.
    // The same English template is written for every language and is replaced
    // manually by translators afterwards.
    const singularLower = modKebab.replaceAll('-', ' ');

    const detailsKey = `${singularPascal}Details`;
    if (moduleTranslations[detailsKey] === undefined) {
      moduleTranslations[detailsKey] = `${singularPascal} details`;
    }

    const detailsDescriptionKey = `${singularPascal}DetailsDescription`;
    if (moduleTranslations[detailsDescriptionKey] === undefined) {
      moduleTranslations[detailsDescriptionKey] =
        `Fill in the ${singularLower} information.`;
    }

    translationObject[modKebab] = sortObjectByKeys(moduleTranslations);
    const sorted = sortObjectByKeys(translationObject as Record<string, string>);
    fs.writeFileSync(translationPath, JSON.stringify(sorted, null, 2));
  }

  // ─── Formatting ─────────────────────────────────────────────────

  registerFrontNavigation(): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const bcCamel = toCamelCase(this.boundedContextName);

    const navDataPath = join(
      process.cwd(),
      this.srcDirectory,
      ADMIN_CONTAINER,
      'navigation-data.ts',
    );

    if (!fs.existsSync(navDataPath)) return;

    const sourceFile = this.project.addSourceFileAtPath(navDataPath);

    // Check if import already exists
    const existingImport = sourceFile.getImportDeclaration(
      (d) => d.getModuleSpecifierValue().includes(`bounded-contexts/${bcKebab}`),
    );
    if (existingImport) return;

    // Add import from bounded context index
    ImportDriver.createImportItems(
      sourceFile,
      `./bounded-contexts/${bcKebab}`,
      [`${bcCamel}Navigation`],
    );

    // Add ...bcNavigation to the navMain array
    // Find the navigationData function and the navMain property
    const navMainText = sourceFile.getText();
    if (navMainText.includes(`...${bcCamel}Navigation`)) return;

    // Insert the spread before the closing ] of navMain
    const navMainMatch = navMainText.match(/navMain:\s*\[([^]*?)\]\s*satisfies/);
    if (navMainMatch) {
      const insertPos = navMainText.indexOf(navMainMatch[0]) + navMainMatch[0].indexOf('] satisfies');
      sourceFile.replaceText(
        [insertPos, insertPos],
        `    ...${bcCamel}Navigation,\n  `,
      );
    }

    this.saveAndTrack(sourceFile);
  }

  // ─── Private ─────────────────────────────────────────────────────

  private getModelArrayArgument(
    decoratorArgs: ObjectLiteralExpression,
  ): ArrayLiteralExpression {
    const importsArray = getInitializer(
      decoratorArgs.getProperty('imports') as InitializerExpressionGetableNode,
    ) as ArrayLiteralExpression;

    const sequelizeElement = importsArray
      .getElements()
      .find((el) => el.getText().startsWith('SequelizeModule.forFeature')) as
      | CallExpression
      | undefined;

    if (!sequelizeElement) {
      throw new Error(
        'SequelizeModule.forFeature is not defined in the module.',
      );
    }

    return sequelizeElement.getArguments()[0] as ArrayLiteralExpression;
  }

  private getModuleDecoratorArguments(
    sourceFile: SourceFile,
    className: string,
    decoratorName: string,
  ): ObjectLiteralExpression {
    const cls = sourceFile.getClass(className);
    const decorator = cls?.getDecorator(decoratorName);
    return decorator!.getArguments()[0] as ObjectLiteralExpression;
  }

  private saveAndTrack(sourceFile: SourceFile): void {
    sourceFile.saveSync();
    this.savedFiles.add(sourceFile.getFilePath());
  }
}

// ─── Utility ─────────────────────────────────────────────────────────

function sortObjectByKeys<T>(obj: Record<string, T>): Record<string, T> {
  const sorted: Record<string, T> = {};
  for (const key of Object.keys(obj).sort()) {
    sorted[key] = obj[key];
  }

  return sorted;
}
