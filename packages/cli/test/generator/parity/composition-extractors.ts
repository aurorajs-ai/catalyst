/**
 * Entry extractors of the parity harness. Each reads the text of one kind of composition file and
 * returns its EFFECTIVE entries: what the file registers, not how it is written. Comments, layout,
 * trailing commas and the spacing around punctuation are normalised away, so the imperative
 * installers' ts-morph output and the generators' template output compare equal when they register
 * the same thing. Order is not normalised here; the harness compares sets because no composition
 * point of the framework depends on array order.
 */

import {
  type ArrayLiteralExpression,
  type Expression,
  type Node,
  type ObjectLiteralExpression,
  Project,
  SyntaxKind,
  ts,
} from 'ts-morph';

export interface CategorisedEntry {
  category: string;
  entry: string;
}

const project = new Project({
  compilerOptions: { allowJs: true },
  skipAddingFilesFromTsConfig: true,
  useInMemoryFileSystem: true,
});
const printer = ts.createPrinter({ removeComments: true });
let counter = 0;

function parse(text: string) {
  counter += 1;

  return project.createSourceFile(`/parity-${counter}.ts`, text, { overwrite: true });
}

/** A node as one line of code with no comments and no formatting choices left in it. */
function normalise(node: Node): string {
  return printer
    .printNode(ts.EmitHint.Unspecified, node.compilerNode, node.getSourceFile().compilerNode)
    .replaceAll(/\s+/g, ' ')
    .replaceAll(/,\s*([)\]}])/g, '$1')
    .replaceAll(/([([{])\s+/g, '$1')
    .replaceAll(/\s+([)\]}])/g, '$1')
    .replaceAll(/,\s+/g, ',')
    .replace(/;$/, '')
    .trim();
}

/** Strips `satisfies`, `as` and parentheses, which wrap a literal without changing what it holds. */
function unwrap(expression: Expression): Expression {
  let current = expression;

  for (;;) {
    if (
      current.isKind(SyntaxKind.SatisfiesExpression) ||
      current.isKind(SyntaxKind.AsExpression) ||
      current.isKind(SyntaxKind.ParenthesizedExpression)
    ) {
      current = current.getExpression();
    } else {
      return current;
    }
  }
}

function arrayElements(array: ArrayLiteralExpression): string[] {
  return array.getElements().map((element) => normalise(element));
}

function objectLiteralEntries(object: ObjectLiteralExpression): string[] {
  return object.getProperties().map((property) => {
    if (property.isKind(SyntaxKind.SpreadAssignment)) return normalise(property);
    if (property.isKind(SyntaxKind.PropertyAssignment)) {
      const initializer = property.getInitializer();

      return `${property.getName()}: ${initializer ? normalise(initializer) : ''}`;
    }

    return normalise(property);
  });
}

function variableInitializer(text: string, name: string): Expression | undefined {
  const initializer = parse(text).getVariableDeclaration(name)?.getInitializer();

  return initializer ? unwrap(initializer) : undefined;
}

/** The elements of `@Module({ <property>: [...] })` on `className`. */
export function decoratorArrayEntries(text: string, className: string, property: string): string[] {
  const options = parse(text)
    .getClass(className)
    ?.getDecorator('Module')
    ?.getArguments()[0]
    ?.asKind(SyntaxKind.ObjectLiteralExpression);
  const value = options?.getProperty(property)?.asKind(SyntaxKind.PropertyAssignment)?.getInitializer();
  const array = value?.asKind(SyntaxKind.ArrayLiteralExpression);

  return array ? arrayElements(array) : [];
}

/** The elements of `const <name>[: Type] = [ ... ]`. */
export function variableArrayEntries(text: string, name: string): string[] {
  const array = variableInitializer(text, name)?.asKind(SyntaxKind.ArrayLiteralExpression);

  return array ? arrayElements(array) : [];
}

/** The arguments of the first `UseGuards(...)` call: the guards an `@Auth` endpoint runs. */
export function useGuardsEntries(text: string): string[] {
  const call = parse(text)
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .find((candidate) => candidate.getExpression().getText() === 'UseGuards');

  return call ? call.getArguments().map((argument) => normalise(argument)) : [];
}

/** The spreads and properties of `const <name> = { ... }`, with each property's value. */
export function objectEntries(text: string, name: string): string[] {
  const object = variableInitializer(text, name)?.asKind(SyntaxKind.ObjectLiteralExpression);

  return object ? objectLiteralEntries(object) : [];
}

/**
 * `const <name> = defineRelationsPart(schema, (r) => ({ <owner>: { <label>: ... } }))`, flattened to
 * one `owner.label: expression` entry per relation.
 */
export function nestedObjectEntries(text: string, name: string): string[] {
  const call = variableInitializer(text, name)?.asKind(SyntaxKind.CallExpression);
  const callback = call?.getArguments().find((argument) => argument.isKind(SyntaxKind.ArrowFunction));
  const body = callback?.asKind(SyntaxKind.ArrowFunction)?.getBody();
  const owners = body ? unwrap(body as Expression).asKind(SyntaxKind.ObjectLiteralExpression) : undefined;

  if (!owners) return [];

  return owners.getProperties().flatMap((owner) => {
    const assignment = owner.asKind(SyntaxKind.PropertyAssignment);
    const inner = assignment?.getInitializer()?.asKind(SyntaxKind.ObjectLiteralExpression);

    if (!assignment || !inner) return [normalise(owner)];

    return objectLiteralEntries(inner).map((entry) => `${assignment.getName()}.${entry}`);
  });
}

/** Every `export ... from` of a barrel; the empty `export {}` marker registers nothing. */
export function barrelExports(text: string): string[] {
  return parse(text)
    .getExportDeclarations()
    .filter((declaration) => declaration.getModuleSpecifier() !== undefined)
    .map((declaration) => normalise(declaration));
}

/** The children of the top route of the admin `routes.ts` default export. */
export function routeEntries(text: string): string[] {
  const exported = parse(text).getExportAssignment(() => true)?.getExpression();
  const routes = exported ? unwrap(exported).asKind(SyntaxKind.ArrayLiteralExpression) : undefined;
  const top = routes?.getElements()[0]?.asKind(SyntaxKind.ObjectLiteralExpression);
  const children = top
    ?.getProperty('children')
    ?.asKind(SyntaxKind.PropertyAssignment)
    ?.getInitializer()
    ?.asKind(SyntaxKind.ArrayLiteralExpression);

  return children ? arrayElements(children) : [];
}

/** The elements of every section `navigationData()` returns, as `navigation.<section>` entries. */
export function navigationEntries(text: string): CategorisedEntry[] {
  const initializer = variableInitializer(text, 'navigationData');
  const sections = initializer
    ?.asKind(SyntaxKind.ArrowFunction)
    ?.getBody()
    ?.asKind(SyntaxKind.ParenthesizedExpression)
    ?.getExpression()
    .asKind(SyntaxKind.ObjectLiteralExpression);

  if (!sections) return [];

  return sections.getProperties().flatMap((section) => {
    const assignment = section.asKind(SyntaxKind.PropertyAssignment);
    const value = assignment?.getInitializer();
    const array = value ? unwrap(value).asKind(SyntaxKind.ArrayLiteralExpression) : undefined;

    return array
      ? arrayElements(array).map((entry) => ({
          category: `navigation.${assignment!.getName()}`,
          entry,
        }))
      : [];
  });
}

/**
 * The icon registrations that belong to bounded contexts: the `navigationIcons` object of
 * `navigation-data.ts` and the spreads of `provideIcons({...})` in `nav-main.ts`. The inline
 * `lucide*` icons of the sidebar chrome belong to the scaffold on both sides, so they are skipped.
 */
export function navigationIconEntries(navigationDataText: string, navMainText: string): string[] {
  const generated = objectEntries(navigationDataText, 'navigationIcons');
  const aggregators = parse(navMainText)
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .filter((call) => call.getExpression().getText() === 'provideIcons')
    .flatMap((call) => call.getArguments())
    .flatMap((argument) => argument.asKind(SyntaxKind.ObjectLiteralExpression)?.getProperties() ?? [])
    .filter((property) => property.isKind(SyntaxKind.SpreadAssignment))
    .map((property) => normalise(property));

  return [...generated, ...aggregators];
}

/** The elements of `auroraWidgetProviders`. */
export function widgetProviderEntries(text: string): string[] {
  const array = variableInitializer(text, 'auroraWidgetProviders')?.asKind(
    SyntaxKind.ArrayLiteralExpression,
  );

  return array ? arrayElements(array) : [];
}

/**
 * The effective `provide -> useClass` bindings of the given files, read in order: a later file's
 * binding of a token replaces an earlier one, as Angular resolves a token to its last provider.
 */
export function portBindingEntries(texts: string[]): string[] {
  const bindings = new Map<string, string>();

  for (const text of texts) {
    for (const object of parse(text).getDescendantsOfKind(SyntaxKind.ObjectLiteralExpression)) {
      const provide = object.getProperty('provide')?.asKind(SyntaxKind.PropertyAssignment);
      const useClass = object.getProperty('useClass')?.asKind(SyntaxKind.PropertyAssignment);
      const token = provide?.getInitializer();
      const adapter = useClass?.getInitializer();

      if (token && adapter) bindings.set(normalise(token), normalise(adapter));
    }
  }

  return [...bindings].map(([token, adapter]) => `${token} -> ${adapter}`);
}

/**
 * `name@version` of every package an installer asked `pnpm add` for that changes the scaffold's
 * `package.json`: `pnpm add` of a package the scaffold already ships at that version (or at any
 * version, when the specifier has none) is a no-op. A specifier with no version resolves to
 * whatever is latest, so it can only be compared by name: it takes the version the other side
 * declares for it, when it declares one.
 */
export function dependencyEntries(
  specifiers: string[],
  declared: Map<string, string>,
  scaffold: Record<string, string> = {},
): string[] {
  return specifiers
    .filter((specifier) => {
      const at = specifier.lastIndexOf('@');
      const name = at > 0 ? specifier.slice(0, at) : specifier;

      return !(name in scaffold) || (at > 0 && scaffold[name] !== specifier.slice(at + 1));
    })
    .map((specifier) => {
      const at = specifier.lastIndexOf('@');

      if (at > 0) return specifier;

      const version = declared.get(specifier);

      return version ? `${specifier}@${version}` : `${specifier}@(unpinned)`;
    })
    .sort();
}

/** `KEY=value` of every assignment of a `.env` file, without comments or spacing around `=`. */
export function envEntries(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter((line) => line.includes('='))
    .map((line) => {
      const at = line.indexOf('=');

      return `${line.slice(0, at).trim()}=${line.slice(at + 1).trim()}`;
    });
}
