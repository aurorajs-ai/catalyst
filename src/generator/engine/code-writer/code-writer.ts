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
  projectType?: 'lite' | 'standard';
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
  public readonly projectType: 'lite' | 'standard';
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
    this.projectType = opts.projectType ?? 'standard';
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

    if (this.projectType !== 'lite') {
      appImports.push(`${bcPascal}Sagas`);
    }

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

    if (this.projectType !== 'lite') {
      apiImports.push(
        `${bcPascal}${modPascal}ApiHandlers`,
        `${bcPascal}${modPascal}ApiServices`,
      );
    }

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

    if (this.projectType !== 'lite') {
      providerItems.push(`...${bcPascal}Sagas`);
    }

    providerItems.push(`...${bcPascal}${modPascal}ApiResolvers`);

    if (this.projectType !== 'lite') {
      providerItems.push(
        `...${bcPascal}${modPascal}ApiHandlers`,
        `...${bcPascal}${modPascal}ApiServices`,
      );
    }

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

  declareFrontBoundedContext(index = 5): void {
    const bcKebab = toKebabCase(this.boundedContextName);

    const sourceFile = this.project.addSourceFileAtPath(
      join(process.cwd(), this.srcDirectory, 'app', 'app.routes.ts'),
    );

    const appRoutes = sourceFile.getVariableDeclarationOrThrow('appRoutes');
    const appRoutesArray = getInitializer(appRoutes) as ArrayLiteralExpression;
    const objectRoute = appRoutesArray.getElements()[
      index
    ] as ObjectLiteralExpression;
    const childrenRoutesArray = getInitializer(
      objectRoute.getPropertyOrThrow(
        'children',
      ) as InitializerExpressionGetableNode,
    ) as ArrayLiteralExpression;

    // avoid duplicates
    for (const element of childrenRoutesArray.getElements() as ObjectLiteralExpression[]) {
      const pathString = getInitializer(
        element.getPropertyOrThrow('path') as InitializerExpressionGetableNode,
      ) as unknown as StringLiteral;

      if (pathString.getText() === `'${bcKebab}'`) return;
    }

    childrenRoutesArray.addElement(
      `{ path: '${bcKebab}', loadChildren: () => import('app/modules/admin/apps/${bcKebab}/${bcKebab}.routes') },`,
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

    if (this.projectType !== 'lite') {
      imports.push(
        `${bcPascal}I${modPascal}Repository`,
        `${bcPascal}${modPascal}Sagas`,
      );
    }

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
    if (this.projectType === 'lite') {
      ArrayDriver.addArrayItem(
        sourceFile,
        `${bcPascal}Sequelize${modPascal}Repository`,
        `${bcPascal}Repositories`,
      );
    } else {
      ArrayDriver.addArrayItem(
        sourceFile,
        `\n{\n  provide : ${bcPascal}I${modPascal}Repository,\n  useClass: ${bcPascal}Sequelize${modPascal}Repository,\n}`,
        `${bcPascal}Repositories`,
      );
    }

    // sagas
    if (this.projectType !== 'lite') {
      ArrayDriver.addArrayItem(
        sourceFile,
        `${bcPascal}${modPascal}Sagas`,
        `${bcPascal}Sagas`,
      );
    }

    // add i18n registers
    if (hasI18nProperties(properties)) {
      const i18nImports = [
        `${bcPascal}${modPascal}I18nModel`,
        `${bcPascal}Sequelize${modPascal}I18nRepository`,
      ];

      if (this.projectType !== 'lite') {
        i18nImports.push(`${bcPascal}I${modPascal}I18nRepository`);
      }

      ImportDriver.createImportItems(sourceFile, `./${modKebab}`, i18nImports);

      ArrayDriver.addArrayItem(
        sourceFile,
        `${bcPascal}${modPascal}I18nModel`,
        `${bcPascal}Models`,
      );

      if (this.projectType === 'lite') {
        ArrayDriver.addArrayItem(
          sourceFile,
          `${bcPascal}Sequelize${modPascal}I18nRepository`,
          `${bcPascal}Repositories`,
        );
      } else {
        ArrayDriver.addArrayItem(
          sourceFile,
          `\n{\n  provide : ${bcPascal}I${modPascal}I18nRepository,\n  useClass: ${bcPascal}Sequelize${modPascal}I18nRepository\n}`,
          `${bcPascal}Repositories`,
        );
      }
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
    const modPascal = toPascalCase(moduleName);
    const modsCamel = toCamelCase(moduleNames);

    const sourceFile = this.project.addSourceFileAtPath(
      join(
        process.cwd(),
        srcDirectory,
        DASHBOARD_CONTAINER,
        bcKebab,
        `${bcKebab}.navigation.ts`,
      ),
    );

    const navigation = sourceFile.getVariableDeclarationOrThrow(
      `${bcCamel}Navigation`,
    );
    const navigationObject = getInitializer(
      navigation,
    ) as unknown as ObjectLiteralExpression;
    const childrenArrayNavigation = getInitializer(
      navigationObject.getPropertyOrThrow(
        'children',
      ) as InitializerExpressionGetableNode,
    ) as ArrayLiteralExpression;

    // avoid duplicates — search recursively through all nested children
    const targetId = `'${modsCamel}'`;
    if (hasNavigationId(childrenArrayNavigation, targetId)) return;

    ArrayDriver.addArrayItem(
      sourceFile,
      `{
  id: '${modsCamel}',
  title: '${modPascal}',
  type: 'basic',
  icon: '${outlineIcon || 'heroicons_outline:tag'}',
  link: '/${bcKebab}/${modKebab}',
  meta: {
    permission: '${bcCamel}.${toCamelCase(moduleName)}.access'
  },
},`,
      childrenArrayNavigation,
    );

    this.saveAndTrack(sourceFile);
  }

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

    const modsCamel = toCamelCase(this.moduleNames);
    if (translationObject[modsCamel] === undefined) {
      translationObject[modsCamel] = toPascalCase(this.moduleNames);
    }

    const sorted = sortObjectByKeys(translationObject);
    fs.writeFileSync(translationPath, JSON.stringify(sorted, null, 2));
  }

  generateFrontRoutes(index = 0): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const bcCamel = toCamelCase(this.boundedContextName);
    const modKebab = toKebabCase(this.moduleName);
    const modPascal = toPascalCase(this.moduleName);
    const modCamel = toCamelCase(this.moduleName);

    const sourceFile = this.project.addSourceFileAtPath(
      join(
        process.cwd(),
        this.srcDirectory,
        DASHBOARD_CONTAINER,
        bcKebab,
        `${bcKebab}.routes.ts`,
      ),
    );

    const defaultExportDeclarations = sourceFile.getExportedDeclarations();
    const routesArray = (
      defaultExportDeclarations.get('default') as ArrayLiteralExpression[]
    )[0];
    const objectRoute = routesArray.getElements()[
      index
    ] as ObjectLiteralExpression;
    const childrenRoutesArray = getInitializer(
      objectRoute.getPropertyOrThrow(
        'children',
      ) as InitializerExpressionGetableNode,
    ) as ArrayLiteralExpression;

    // import components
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

    // import resolvers
    ImportDriver.createImportItems(
      sourceFile,
      `./${modKebab}/${modKebab}.resolvers`,
      [
        `${modCamel}EditResolver`,
        `${modCamel}NewResolver`,
        `${modCamel}PaginationResolver`,
      ],
    );

    const routeFinder =
      (routePath: string) =>
      (_item: string, array: ArrayLiteralExpression | undefined) => {
        const found = (array?.getElements() as ObjectLiteralExpression[]).find(
          (el) =>
            `'${routePath}'` ===
            (
              getInitializer(
                el.getPropertyOrThrow(
                  'path',
                ) as InitializerExpressionGetableNode,
              ) as unknown as StringLiteral
            ).getText(),
        );
        return Boolean(found);
      };

    // list route
    ArrayDriver.addArrayItem(
      sourceFile,
      `{ path: '${modKebab}', component: ${modPascal}ListComponent, resolve: { data: ${modCamel}PaginationResolver }, data: { permission: '${bcCamel}.${modCamel}.get' }}`,
      childrenRoutesArray,
      routeFinder(modKebab),
    );

    // new route
    ArrayDriver.addArrayItem(
      sourceFile,
      `{ path: '${modKebab}/new', component: ${modPascal}DetailComponent, resolve: { data: ${modCamel}NewResolver }, data: { permission: '${bcCamel}.${modCamel}.create' }},`,
      childrenRoutesArray,
      routeFinder(`${modKebab}/new`),
    );

    if (this.hasI18n) {
      // new i18n route
      ArrayDriver.addArrayItem(
        sourceFile,
        `{ path: '${modKebab}/new/:id/:langId', component: ${modPascal}DetailComponent, resolve: { data: ${modCamel}NewResolver }, data: { permission: '${bcCamel}.${modCamel}.create' }},`,
        childrenRoutesArray,
        routeFinder(`${modKebab}/new/:id/:langId`),
      );

      // edit i18n route
      ArrayDriver.addArrayItem(
        sourceFile,
        `{ path: '${modKebab}/edit/:id/:langId', component: ${modPascal}DetailComponent, resolve: { data: ${modCamel}EditResolver }, data: { permission: '${bcCamel}.${modCamel}.get' }},`,
        childrenRoutesArray,
        routeFinder(`${modKebab}/edit/:id/:langId`),
      );

      this.saveAndTrack(sourceFile);
      return;
    }

    // edit route (no i18n)
    ArrayDriver.addArrayItem(
      sourceFile,
      `{ path: '${modKebab}/edit/:id', component: ${modPascal}DetailComponent, resolve: { data: ${modCamel}EditResolver }, data: { permission: '${bcCamel}.${modCamel}.get' }},`,
      childrenRoutesArray,
      routeFinder(`${modKebab}/edit/:id`),
    );

    this.saveAndTrack(sourceFile);
  }

  generateFrontTranslations(properties: Property[], langCode: string): void {
    const bcKebab = toKebabCase(this.boundedContextName);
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
    ) as Record<string, string>;

    const names = getWithoutTimestampsProperties(properties)
      .filter((p) => p.name !== 'id')
      .map((p) => p.name);

    names.push(this.moduleName, this.moduleNames);

    for (const name of names) {
      const pascalName = toPascalCase(name);
      if (translationObject[pascalName] === undefined) {
        translationObject[pascalName] = pascalName;
      }
    }

    const sorted = sortObjectByKeys(translationObject);
    fs.writeFileSync(translationPath, JSON.stringify(sorted, null, 2));
  }

  // ─── Formatting ─────────────────────────────────────────────────

  registerFrontNavigation(): void {
    const bcKebab = toKebabCase(this.boundedContextName);
    const bcCamel = toCamelCase(this.boundedContextName);

    const sourceFile = this.project.addSourceFileAtPath(
      join(
        process.cwd(),
        this.srcDirectory,
        ADMIN_CONTAINER,
        'admin.navigation.ts',
      ),
    );

    ImportDriver.createImportItems(
      sourceFile,
      `./apps/${bcKebab}/${bcKebab}.navigation`,
      [`${bcCamel}Navigation`],
    );

    ArrayDriver.addArrayItem(
      sourceFile,
      `${bcCamel}Navigation`,
      'adminNavigation',
    );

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

/**
 * Recursively search for a navigation entry by its `id` field
 * through all levels of nested `children` arrays.
 */
function hasNavigationId(
  array: ArrayLiteralExpression,
  targetId: string,
): boolean {
  for (const element of array.getElements() as ObjectLiteralExpression[]) {
    // check id on current element
    const idProp = element.getProperty('id') as
      | InitializerExpressionGetableNode
      | undefined;
    if (idProp) {
      const idValue = getInitializer(idProp) as unknown as StringLiteral;
      if (idValue?.getText() === targetId) return true;
    }

    // recurse into nested children
    const childrenProp = element.getProperty('children') as
      | InitializerExpressionGetableNode
      | undefined;
    if (childrenProp) {
      const nested = getInitializer(childrenProp) as
        | ArrayLiteralExpression
        | undefined;
      if (nested && hasNavigationId(nested, targetId)) return true;
    }
  }

  return false;
}

function sortObjectByKeys<T>(obj: Record<string, T>): Record<string, T> {
  const sorted: Record<string, T> = {};
  for (const key of Object.keys(obj).sort()) {
    sorted[key] = obj[key];
  }

  return sorted;
}
