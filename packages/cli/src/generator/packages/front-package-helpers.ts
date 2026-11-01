/** Frontend-specific helpers used by the frontend package install scripts. */

import type { ObjectLiteralExpression, PropertyAssignment } from 'ts-morph';

import { Node, SyntaxKind } from 'ts-morph';

import type { FrontPackageInstallerContext } from './front-package-installer.js';

/**
 * Idempotently swap the `CurrentAccountService` provider in
 * `aurora.provider.ts` from `AnonymousCurrentAccountAdapter` to
 * `CurrentAccountIamAdapter` (design D5).
 *
 * Operations (all idempotent):
 * 1. Add `import { CurrentAccountIamAdapter } from './domains/admin/apps/iam/account/adapters'`
 *    — skipped when the import is already present.
 * 2. Find the object literal whose `provide` property text is `CurrentAccountService`
 *    and set its `useClass` initializer to `CurrentAccountIamAdapter`
 *    — no-op when `useClass` is already `CurrentAccountIamAdapter`.
 * 3. Remove the `AnonymousCurrentAccountAdapter` named specifier from the
 *    existing `@aurora` import declaration — never drops the whole import,
 *    just the one named specifier; no-op when already absent.
 *
 * Saves the file synchronously via ts-morph `saveSync()`.
 */
export function swapCurrentAccountAdapter(
  ctx: FrontPackageInstallerContext,
): void {
  const sf = ctx.sourceFile('app', 'aurora.provider.ts');

  const IAM_ADAPTER = 'CurrentAccountIamAdapter';
  const ANON_ADAPTER = 'AnonymousCurrentAccountAdapter';
  // The adapters barrel, never the module barrel: aurora.provider.ts is in the initial bundle, and
  // the module barrel drags the IAM and OAuth screens (and every @aurora component) into it.
  const IAM_IMPORT_PATH = './domains/admin/apps/iam/account/adapters';

  // ── 1. Add CurrentAccountIamAdapter import ────────────────────────────────
  const existingIamImport = sf
    .getImportDeclarations()
    .find((d) => d.getModuleSpecifierValue() === IAM_IMPORT_PATH);
  if (existingIamImport) {
    // Ensure the named import is present in an existing declaration
    const alreadyNamed = existingIamImport
      .getNamedImports()
      .some((n) => n.getName() === IAM_ADAPTER);
    if (!alreadyNamed) {
      existingIamImport.addNamedImport(IAM_ADAPTER);
    }
  } else {
    sf.addImportDeclaration({
      moduleSpecifier: IAM_IMPORT_PATH,
      namedImports: [IAM_ADAPTER],
    });
  }

  // ── 2. Swap useClass on the CurrentAccountService provider ────────────────
  for (const obj of sf.getDescendantsOfKind(
    SyntaxKind.ObjectLiteralExpression,
  )) {
    const provideProp = obj.getProperty('provide');
    if (!provideProp) continue;

    // The property value is the initializer of the PropertyAssignment
    const provideInit = (provideProp as PropertyAssignment).getInitializer?.();
    const provideValueText =
      provideInit?.getText() ?? provideProp.getLastChild()?.getText() ?? '';

    if (provideValueText !== 'CurrentAccountService') continue;

    const useClassProp = obj.getProperty('useClass') as
      | PropertyAssignment
      | undefined;
    if (!useClassProp) continue;

    const currentValue = useClassProp.getInitializer()?.getText() ?? '';
    if (currentValue === IAM_ADAPTER) continue; // already correct — no-op

    useClassProp.setInitializer(IAM_ADAPTER);
    break;
  }

  // ── 3. Remove AnonymousCurrentAccountAdapter from @aurora import ──────────
  const auroraImport = sf.getImportDeclaration(
    (d) => d.getModuleSpecifierValue() === '@aurora',
  );
  if (auroraImport) {
    const anonSpecifier = auroraImport
      .getNamedImports()
      .find((n) => n.getName() === ANON_ADAPTER);
    if (anonSpecifier) {
      anonSpecifier.remove();
    }
  }

  sf.saveSync();
}

const CATALOG_PORT = 'CustomFieldCatalogService';
const CATALOG_ADAPTER = 'CustomFieldCatalogToolsAdapter';
const CATALOG_PORT_IMPORT =
  '@aurora/components/custom-field-capture-form/custom-field-catalog.service';
const CATALOG_ADAPTER_IMPORT =
  './domains/admin/apps/tools/custom-field-definition/data-access/custom-field-catalog.adapter';

/**
 * Idempotently bind `CustomFieldCatalogService` to `CustomFieldCatalogToolsAdapter` in the
 * `provideAurora()` provider array of `aurora.provider.ts`.
 *
 * The packager strips this binding from the scaffold (a scaffold has no `tools` to adapt
 * against), so installing `tools` has to add it back. Skipped when any provider already binds
 * the port, so a binding the application carries by hand is left alone. The imports are added
 * only when the binding is, and each only when absent.
 */
function bindCustomFieldCatalogAdapter(ctx: FrontPackageInstallerContext): void {
  const sf = ctx.sourceFile('app', 'aurora.provider.ts');

  const alreadyBound = sf
    .getDescendantsOfKind(SyntaxKind.ObjectLiteralExpression)
    .some((obj: ObjectLiteralExpression) => {
      const provide = obj.getProperty('provide') as PropertyAssignment | undefined;
      return provide?.getInitializer?.()?.getText() === CATALOG_PORT;
    });
  if (alreadyBound) return;

  const providerArray = sf
    .getVariableDeclarationOrThrow('provideAurora')
    .getInitializerIfKindOrThrow(SyntaxKind.ArrowFunction)
    .getBody();
  if (!Node.isArrayLiteralExpression(providerArray)) {
    throw new Error(
      `provideAurora() in ${sf.getFilePath()} does not return an inline array literal; cannot bind ${CATALOG_PORT}.`,
    );
  }

  for (const [moduleSpecifier, name] of [
    [CATALOG_PORT_IMPORT, CATALOG_PORT],
    [CATALOG_ADAPTER_IMPORT, CATALOG_ADAPTER],
  ] as const) {
    const existing = sf
      .getImportDeclarations()
      .find((d) => d.getModuleSpecifierValue() === moduleSpecifier);
    if (!existing) {
      sf.addImportDeclaration({ moduleSpecifier, namedImports: [name] });
    } else if (!existing.getNamedImports().some((n) => n.getName() === name)) {
      existing.addNamedImport(name);
    }
  }

  providerArray.addElement(`{ provide: ${CATALOG_PORT}, useClass: ${CATALOG_ADAPTER} }`);

  sf.saveSync();
}

const CHAT_CLASS = 'ToolsAssistantChat';
const CHAT_IMPORT = '../apps/tools/assistant';
const CHAT_ELEMENT = '<au-tools-assistant-chat />';
const CHAT_ANCHOR = '<au-manual-help-panel />';

/**
 * Idempotently mount the `tools` assistant chat in the admin layout, beside the manual help panel.
 *
 * The packager strips the mount from the scaffold (it has no `tools` to import), so installing
 * `tools` has to add it back: the import, the entry in the component's `imports` array and the
 * template element. Each is added only when absent.
 */
function mountAssistantChat(ctx: FrontPackageInstallerContext): void {
  const sf = ctx.sourceFile('app', 'domains', 'admin', 'layout', 'layout.component.ts');

  if (!sf.getImportDeclarations().some((d) => d.getModuleSpecifierValue() === CHAT_IMPORT)) {
    sf.addImportDeclaration({ moduleSpecifier: CHAT_IMPORT, namedImports: [CHAT_CLASS] });
  }

  const options = sf
    .getClasses()[0]
    .getDecoratorOrThrow('Component')
    .getArguments()[0]
    .asKindOrThrow(SyntaxKind.ObjectLiteralExpression);
  const imports = (options.getPropertyOrThrow('imports') as PropertyAssignment).getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );
  if (!imports.getElements().some((element) => element.getText() === CHAT_CLASS)) {
    imports.addElement(CHAT_CLASS);
  }

  // Last: a raw text replacement invalidates every node reference held across it.
  const text = sf.getFullText();
  if (!text.includes(CHAT_ELEMENT)) {
    if (!text.includes(CHAT_ANCHOR)) {
      throw new Error(
        `layout.component.ts in ${sf.getFilePath()} has no ${CHAT_ANCHOR}; cannot mount the assistant chat.`,
      );
    }

    sf.replaceWithText(
      text.replace(
        new RegExp(`^([ \\t]*)${CHAT_ANCHOR}$`, 'm'),
        (anchor, indentation: string) => `${anchor}\n${indentation}${CHAT_ELEMENT}`,
      ),
    );
  }

  sf.saveSync();
}

/**
 * Idempotently wire the `tools` bounded context into the frontend composition root. Shared by the
 * frontend `tools` and `identity` installers.
 *
 * 1. The three `CodeWriter` routing methods: lazy route, navigation spread, icons spread.
 * 2. The `CustomFieldCatalogService` binding in `aurora.provider.ts`.
 * 3. The assistant chat mount in `layout.component.ts`.
 *
 * No step is wrapped in `safeRun`: a failed routing step or a missing binding fails the install,
 * at the step that broke, instead of leaving a half-wired `tools` behind a console warning.
 */
export async function wireToolsFrontend(
  ctx: FrontPackageInstallerContext,
): Promise<void> {
  const bc = 'tools';
  const cw = ctx.codeWriterFor(bc);

  await cw.declareFrontBoundedContext();
  await cw.registerFrontNavigation();
  await cw.registerBcAggregatorInNavMain(ctx.srcDirectory, bc);

  bindCustomFieldCatalogAdapter(ctx);
  mountAssistantChat(ctx);
}

/**
 * Run the consumer's own Prettier over a list of workspace-relative file paths.
 *
 * Identical contract to the backend `formatWorkspaceFiles` in `package-helpers.ts`
 * but accepts a `FrontPackageInstallerContext` (the frontend context does not
 * expose `install`, so it cannot be the backend `PackageInstallerContext`).
 *
 * Using `npx prettier --write` delegates to the consumer's installed Prettier
 * binary and config (including `prettier-plugin-organize-imports` and trailing-
 * comma settings), so the output is byte-for-byte equivalent to what the consumer's
 * `pnpm lint` would produce.
 *
 * Non-fatal: a Prettier failure warns and continues so the install is not aborted
 * for cosmetic reasons.
 */
export async function formatFrontWorkspaceFiles(
  ctx: FrontPackageInstallerContext,
  relativePaths: string[],
): Promise<void> {
  // Try the local workspace prettier binary (pnpm hoists it to
  // `node_modules/.bin/prettier` inside the frontend dir), then fall back to
  // `npx prettier`. Non-fatal: a failure warns and continues.
  try {
    await ctx.exec('./node_modules/.bin/prettier', [
      '--write',
      ...relativePaths,
    ]);
  } catch {
    try {
      await ctx.exec('npx', ['prettier', '--write', ...relativePaths]);
    } catch {
      console.warn(
        '[aurora-catalyst] prettier --write failed; files are correct but may not match your formatting config. Run `npx prettier --write` manually.',
      );
    }
  }
}

/**
 * Run a CodeWriter wiring step, logging a warning and continuing when it throws —
 * mirrors the resilience contract of the `generate front` path (design D4). Shared
 * by every frontend package installer so a single failing step never aborts the
 * whole install.
 */
export async function safeRun(
  label: string,
  fn: () => Promise<void> | void,
): Promise<void> {
  try {
    await fn();
  } catch (error) {
    console.warn(
      `[aurora-catalyst:front-installer] ${label} skipped: ${(error as Error).message}`,
    );
  }
}
