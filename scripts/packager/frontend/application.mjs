/**
 * Publish frontend application template to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/application.mjs
 */
import fg from 'fast-glob';
import fse from 'fs-extra';
import { SyntaxKind } from 'ts-morph';
import * as codeWriter from '../lib/code-writer.mjs';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/frontend/application';

// ── Reusable functions ──────────────────────────────────────
async function copyApplication() {
  const files = await fg(
    [
      '**/*',
      '!.angular/**',
      '.claude/**',
      '.vscode/**',
      '!coverage/**',
      '!dist/**',
      '!node_modules/**',
      '!public/i18n/hub/**',
      '!public/i18n/iam/**',
      '!public/i18n/o-auth/**',
      '!src/app/domains/admin/bounded-contexts/hub/**',
      '!src/app/domains/admin/bounded-contexts/iam/**',
      '!src/app/domains/admin/bounded-contexts/o-auth/**',
      '.editorconfig',
      '.gitignore',
      '.postcssrc.json',
    ],
    { cwd: 'frontend', dot: true },
  );

  for (const file of files) {
    await fse.copy(`frontend/${file}`, `${PUBLISH}/${file}`);
  }
  console.log(`✓ Copied ${files.length} application files`);
}

async function editPackageJson() {
  const pkg = await fse.readJson('frontend/package.json');

  pkg.dependencies['@aurorajs.dev/core-front'] = '^1.0.9';
  pkg.dependencies['@aurorajs.dev/core-common'] = '^1.0.19';

  // remove auth-related dependencies
  delete pkg.devDependencies['ts-morph'];

  await fse.writeJson(`${PUBLISH}/package.json`, pkg, { spaces: 2 });
  console.log('✓ Edited package.json');
}

/**
 * Remove bounded-context routes and retarget the root redirect.
 *
 * The dev app's root redirect points to `hub/dashboard` (the app launcher). The hub
 * bounded context is stripped from the scaffold, so the redirect is rewritten to the
 * `dashboard` placeholder that DOES ship. Its leading comment references the hub
 * decision (H0/D2) — meaningless in a clean scaffold — so it is rewritten too.
 *
 * @param pathsToRemove Route `path` values whose child entries are removed.
 * @param redirect `{ from, to, comment }` — rewrite the child whose `redirectTo`
 *   equals `from`, and replace its leading comment block with `comment`.
 */
function cleanAppRoutes(pathsToRemove, redirect) {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'domains',
    'admin',
    'routes.ts',
  ]);

  // export default [...] satisfies Routes — unwrap the satisfies expression
  const defaultExport = sourceFile.getExportAssignment((e) => !e.isExportEquals());
  const expression = defaultExport.getExpression();
  // If wrapped in `satisfies`, get the inner expression; otherwise use directly
  const routesArray =
    expression.getKind() === SyntaxKind.SatisfiesExpression
      ? expression.getExpression()
      : expression;

  // First element is the root route object { path: '', children: [...] }
  const rootRoute = routesArray.getElements()[0];
  const childrenRoutes = rootRoute.getPropertyOrThrow('children');
  const childrenArray = childrenRoutes.getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );

  codeWriter.removeObjectItemsByPropertyValue(childrenArray, 'path', pathsToRemove);

  // Retarget the root redirect child ({ path: '', redirectTo: redirect.from }).
  // Fail loudly if it is missing: a silently skipped retarget would ship a scaffold
  // whose root redirect points at a stripped route, and no later assertion covers it
  // (routes.ts legitimately contains 'bounded-contexts' via the dashboard loadChildren).
  const redirectChild = childrenArray
    .getElements()
    .find(
      (element) =>
        element.getKind() === SyntaxKind.ObjectLiteralExpression &&
        element.getProperty('redirectTo')?.getInitializer()?.getText() === `'${redirect.from}'`,
    );
  if (!redirectChild) {
    throw new Error(
      `Packager regression: routes.ts has no child route with redirectTo: '${redirect.from}'. ` +
        'The dev app changed its root redirect — update the redirect config passed to ' +
        'cleanAppRoutes before publishing.',
    );
  }
  redirectChild.getProperty('redirectTo').setInitializer(`'${redirect.to}'`);

  // Replace the redirect's leading comment block. Comments are trivia, not AST
  // nodes, so this is the one place a positional text replacement is required —
  // done LAST because replaceText() re-parses and forgets previously held nodes.
  const commentRanges = redirectChild.getLeadingCommentRanges();
  if (commentRanges.length > 0) {
    sourceFile.replaceText(
      [commentRanges[0].getPos(), commentRanges[commentRanges.length - 1].getEnd()],
      redirect.comment,
    );
  }

  sourceFile.saveSync();
  console.log(
    `✓ Cleaned routes.ts — removed paths: ${pathsToRemove.join(', ')}; root redirect → '${redirect.to}'`,
  );
}

/**
 * Remove navigation imports and spread entries from navigation-data.ts.
 * Each entry has an import like: import { iamNavigation } from './bounded-contexts/iam';
 * and a spread in navMain like: ...iamNavigation,
 *
 * @param navigations Array of objects with { importPath, spreadName }
 *   e.g. [{ importPath: './bounded-contexts/iam', spreadName: 'iamNavigation' }]
 * @param navMainItemsToAdd Literal NavItem object texts appended to navMain after the
 *   spreads are removed. Used to restore entries that the dev app contributes through a
 *   stripped bounded context (e.g. the Dashboard item, owned by `hubNavigation`).
 */
function cleanAdminNavigation(navigations, navMainItemsToAdd = []) {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'domains',
    'admin',
    'navigation-data.ts',
  ]);

  // Remove imports
  for (const { importPath } of navigations) {
    codeWriter.removeImport(sourceFile, importPath);
  }

  // Get navMain array: navigationData = () => ({ navMain: [...] })
  const navigationData = sourceFile.getVariableDeclarationOrThrow('navigationData');
  const arrowFn = navigationData.getInitializerIfKindOrThrow(SyntaxKind.ArrowFunction);
  const returnObj = arrowFn.getDescendantsOfKind(SyntaxKind.ObjectLiteralExpression)[0];
  const navMainProp = returnObj.getPropertyOrThrow('navMain');
  // navMain: [...] satisfies NavItem[] — the initializer is a SatisfiesExpression, not an array
  const navMainInitializer = navMainProp.getInitializer();
  const navMainArray =
    navMainInitializer.getKind() === SyntaxKind.SatisfiesExpression
      ? navMainInitializer.getExpression()
      : navMainInitializer;

  // Remove spread elements (e.g. ...iamNavigation)
  codeWriter.removeArrayItemsByValue(
    navMainArray,
    navigations.map(({ spreadName }) => `...${spreadName}`),
  );

  // Restore scaffold-owned entries lost with the stripped spreads
  for (const itemText of navMainItemsToAdd) {
    codeWriter.addArrayItem(navMainArray, itemText);
  }

  // Normalise ts-morph insertions (4-space project setting) to the file's 2-space style
  sourceFile.formatText({ indentSize: 2 });
  sourceFile.saveSync();
  console.log(
    '✓ Cleaned navigation-data.ts — removed:',
    navigations.map((n) => n.spreadName).join(', '),
  );
}

function cleanEnvironments() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);

  for (const envFile of [
    'environment.ts',
    'environment.prod.ts',
    'environment.local.ts',
    'environment.dev.ts',
  ]) {
    const sourceFile = codeWriter.createSourceFile(project, [
      PUBLISH,
      'src',
      'environments',
      envFile,
    ]);
    codeWriter.removeObjectProperty(sourceFile, 'environment', 'msEntraId');
    codeWriter.setNestedObjectProperty(
      sourceFile,
      'environment',
      ['api', 'graphql'],
      "'http://localhost:8080/graphql'",
    );
    codeWriter.setNestedObjectProperty(
      sourceFile,
      'environment',
      ['api', 'rest'],
      "'http://localhost:8080/api'",
    );
    sourceFile.saveSync();
  }
  console.log('✓ Cleaned environment files');
}

/**
 * Remove per-bounded-context icon imports and their spread entries from nav-main.ts.
 *
 * nav-main.ts registers BC icons via `provideIcons({ ...hubIcons, ...iamIcons, ...oAuthIcons })`
 * inside the component `providers` array. In a clean scaffold (no hub/IAM/o-auth BCs), those
 * imports would resolve to missing modules. This step:
 *  - Removes the `hubIcons`, `iamIcons` and `oAuthIcons` named imports from their BC import
 *    declarations.
 *  - Removes the `...hubIcons`, `...iamIcons` and `...oAuthIcons` spread assignments from the
 *    `provideIcons` ObjectLiteralExpression argument.
 *  - Re-adds `lucideLayoutDashboard` inline (import + provideIcons entry): in the dev app it
 *    arrives via `hubIcons`, but the scaffold's Dashboard nav item still needs it.
 */
function cleanNavMainIcons() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'domains',
    'admin',
    'layout',
    'sidebar',
    'nav-main.ts',
  ]);

  // The provideIcons({...}) call expression lives inside the @Component providers array:
  // providers: [ provideIcons({ ... ...hubIcons ...iamIcons ...oAuthIcons }) ]
  const findProvideIconsObject = () => {
    const call = sourceFile
      .getDescendantsOfKind(SyntaxKind.CallExpression)
      .find((c) => c.getExpression().getText() === 'provideIcons');
    const arg = call?.getArguments()[0];
    return arg?.getKind() === SyntaxKind.ObjectLiteralExpression ? arg : undefined;
  };

  // FIRST: drop the stale 'lucideLayoutDashboard llega vía hubIcons' comment — once hubIcons
  // is stripped and the icon re-added inline, it would state the opposite of the code.
  // Comments are trivia, so this needs a positional text replacement; sourceFile.replaceText()
  // forgets every previously navigated node, hence it runs before any AST edit.
  const hubSpread = findProvideIconsObject()
    ?.getProperties()
    .find(
      (prop) =>
        prop.getKind() === SyntaxKind.SpreadAssignment &&
        prop.getExpression().getText() === 'hubIcons',
    );
  const commentRanges = hubSpread?.getLeadingCommentRanges() ?? [];
  if (commentRanges.length > 0) {
    // Start at the preceding newline so the whole comment line (indentation included) goes away.
    const lineStart = sourceFile
      .getFullText()
      .lastIndexOf('\n', commentRanges[0].getPos());
    sourceFile.replaceText([lineStart, commentRanges[commentRanges.length - 1].getEnd()], '');
  }

  // Remove the BC-specific icon imports
  codeWriter.removeImport(sourceFile, '../../bounded-contexts/hub/hub-icons.providers');
  codeWriter.removeImport(sourceFile, '../../bounded-contexts/iam/iam-icons.providers');
  codeWriter.removeImport(sourceFile, '../../bounded-contexts/o-auth/o-auth-icons.providers');

  const provideIconsObject = findProvideIconsObject();
  if (provideIconsObject) {
    codeWriter.removeSpreadAssignmentsFromObjectLiteral(provideIconsObject, [
      'hubIcons',
      'iamIcons',
      'oAuthIcons',
    ]);
    provideIconsObject.addShorthandPropertyAssignment({ name: 'lucideLayoutDashboard' });
  }

  // Re-add lucideLayoutDashboard to the @ng-icons/lucide import, keeping it sorted.
  // Same replaceWithText approach as cleanAuroraProvider: ts-morph's addNamedImport appends
  // inline and collapses the multi-line format.
  const lucideImport = sourceFile.getImportDeclarationOrThrow('@ng-icons/lucide');
  const existingIcons = lucideImport.getNamedImports().map((s) => s.getName());
  if (!existingIcons.includes('lucideLayoutDashboard')) {
    const allIcons = [...existingIcons, 'lucideLayoutDashboard'].sort();
    lucideImport.replaceWithText(
      `import {\n  ${allIcons.join(',\n  ')},\n} from '@ng-icons/lucide';`,
    );
  }

  // Normalise ts-morph insertions (4-space project setting) to the file's 2-space style.
  // The inline Angular template is a template literal: formatText never touches its content.
  sourceFile.formatText({ indentSize: 2 });
  sourceFile.saveSync();
  console.log(
    '✓ Cleaned nav-main.ts — removed hub/iam/o-auth icon spreads, restored lucideLayoutDashboard inline',
  );
}

/**
 * Swap the `CurrentAccountService` provider in `aurora.provider.ts` from the IAM adapter
 * to the framework-default anonymous adapter.
 *
 * In the catalyst dev repo, `aurora.provider.ts` wires `CurrentAccountIamAdapter` (the IAM
 * bounded context is always present). A clean scaffold (no IAM) would fail to resolve that
 * import. This step:
 *  - Removes the `CurrentAccountIamAdapter` import from the iam bounded-context path.
 *  - Removes the `{ provide: CurrentAccountService, useClass: CurrentAccountIamAdapter }` element.
 *  - Adds an import for `AnonymousCurrentAccountAdapter` from `@aurora`.
 *  - Adds `{ provide: CurrentAccountService, useClass: AnonymousCurrentAccountAdapter }` in its place.
 *
 * The `provideAuthenticatedInitializer(() => inject(CurrentAccountService).load())` line is
 * intentionally preserved: it remains intact and now resolves to the anonymous adapter.
 */
function cleanAuroraProvider() {
  const project = codeWriter.createProject([PUBLISH, 'tsconfig.json']);
  const sourceFile = codeWriter.createSourceFile(project, [
    PUBLISH,
    'src',
    'app',
    'aurora.provider.ts',
  ]);

  // Remove the IAM-coupled import
  codeWriter.removeImport(sourceFile, './domains/admin/bounded-contexts/iam/account');

  // Find the provideAurora arrow function's return array literal.
  // aurora.provider.ts: export const provideAurora = (): Array<...> => [...];
  const provideAurora = sourceFile.getVariableDeclarationOrThrow('provideAurora');
  const arrowFn = provideAurora.getInitializerIfKindOrThrow(SyntaxKind.ArrowFunction);
  // Concise-body arrow `(): Array<...> => [...]` — the body IS the ArrayLiteralExpression.
  const providerArray = arrowFn.getBody().asKindOrThrow(SyntaxKind.ArrayLiteralExpression);

  // Remove { provide: CurrentAccountService, useClass: CurrentAccountIamAdapter }
  codeWriter.removeProviderFromArray(providerArray, 'CurrentAccountService');

  // Add the anonymous adapter to the @aurora import. ts-morph's addNamedImport / addNamedImports
  // append inline to the existing declaration, collapsing the multi-line format. replaceWithText
  // lets us emit the full import in the file's 2-space multi-line style instead.
  const auroraImport = sourceFile.getImportDeclarationOrThrow('@aurora');
  const existingNames = auroraImport.getNamedImports().map((s) => s.getName());
  if (!existingNames.includes('AnonymousCurrentAccountAdapter')) {
    const allNames = [...existingNames, 'AnonymousCurrentAccountAdapter'];
    auroraImport.replaceWithText(
      `import {\n  ${allNames.join(',\n  ')},\n} from '@aurora';`,
    );
  }

  // Append the anonymous default provider at the end of the array. Provider order is irrelevant
  // for an Angular `useClass` binding (DI resolves by token), so position carries no meaning here.
  // We deliberately append rather than insertElement(3, …): inserting at the IAM provider's old
  // index splices over the leading-trivia of the next element, silently dropping the explanatory
  // comment above `provideAuthenticatedInitializer`. Appending leaves every existing comment intact.
  codeWriter.addArrayItem(
    providerArray,
    '{ provide: CurrentAccountService, useClass: AnonymousCurrentAccountAdapter }',
  );

  // Re-format so ts-morph's insertions (which inherit the project's 4-space setting) are
  // normalised back to the file's 2-space style before saving.
  sourceFile.formatText({ indentSize: 2 });
  sourceFile.saveSync();
  console.log('✓ Cleaned aurora.provider.ts — swapped CurrentAccountIamAdapter → AnonymousCurrentAccountAdapter');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyApplication();
await editPackageJson();
cleanAppRoutes(['hub', 'iam', 'o-auth'], {
  from: 'hub/dashboard',
  to: 'dashboard',
  comment: "// Redirects root to the dashboard so '/' resolves for authenticated users.",
});
cleanAdminNavigation(
  [
    { importPath: './bounded-contexts/hub', spreadName: 'hubNavigation' },
    { importPath: './bounded-contexts/iam', spreadName: 'iamNavigation' },
    { importPath: './bounded-contexts/o-auth', spreadName: 'oAuthNavigation' },
  ],
  [
    // In the dev app the Dashboard entry is contributed by hubNavigation (stripped above);
    // the scaffold keeps a plain entry pointing at the placeholder dashboard BC, which ships.
    `{
      title: 'Dashboard',
      translation: 'navigation.Dashboard',
      url: '/dashboard',
      icon: 'lucideLayoutDashboard',
    }`,
  ],
);
cleanEnvironments();
cleanNavMainIcons();
cleanAuroraProvider();

// ── Post-clean assertion (task 4.1) ─────────────────────────
// Guard against future regressions: these three wiring files must contain
// no references to `bounded-contexts` directories after the strip steps run.
const WIRING_FILES_TO_CHECK = [
  `${PUBLISH}/src/app/domains/admin/navigation-data.ts`,
  `${PUBLISH}/src/app/domains/admin/layout/sidebar/nav-main.ts`,
  `${PUBLISH}/src/app/aurora.provider.ts`,
];
const FORBIDDEN_SUBSTRING = 'bounded-contexts';
for (const wiringFile of WIRING_FILES_TO_CHECK) {
  const content = await fse.readFile(wiringFile, 'utf8');
  if (content.includes(FORBIDDEN_SUBSTRING)) {
    throw new Error(
      `Packager regression: "${wiringFile}" still contains "${FORBIDDEN_SUBSTRING}" after clean steps. ` +
        'A clean-step is missing or broken — fix the packager before publishing.',
    );
  }
}
console.log('✓ Verified: no bounded-contexts references in wiring files');

await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Frontend application published successfully');
