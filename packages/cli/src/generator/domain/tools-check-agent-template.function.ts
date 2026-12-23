// This file has a byte-identical twin in packages/cli/src/generator/domain/: the CLI checks a
// `.agent` file with it and the backend checks a draft. A CLI test fails when they differ, so keep
// its only import `handlebars`.
import Handlebars from 'handlebars';

export const TOOLS_AGENT_INPUT_FIELD_TYPES = [
  'text',
  'number',
  'boolean',
  'date',
  'object',
  'list',
  'document',
  'conversation',
] as const;

export type ToolsAgentInputFieldType = (typeof TOOLS_AGENT_INPUT_FIELD_TYPES)[number];

export interface ToolsAgentInputField {
  type: ToolsAgentInputFieldType;
  /** `true` when absent. */
  required?: boolean;
  nullable?: boolean;
  enum?: string[];
  stored?: boolean;
  fields?: ToolsAgentInputFields;
  items?: ToolsAgentInputField;
}

export type ToolsAgentInputFields = Record<string, ToolsAgentInputField>;

// The closed set of helpers. The renderer registers exactly these.
const BLOCK_HELPERS = new Map([
  ['if', 1],
  ['unless', 1],
  ['each', 1],
]);
const VALUE_HELPERS = new Map([
  ['eq', [2]],
  ['join', [1, 2]],
  ['json', [1]],
]);

type Shape = ToolsAgentInputField | { type: 'index' | 'flag' };

interface Scope {
  context: Shape;
  blockParams: Map<string, Shape>;
  isEach: boolean;
}

/**
 * The problems of a message template against the input of its agent. An empty list means that the
 * template can be saved.
 */
export function findToolsAgentTemplateProblems(
  template: string,
  input: ToolsAgentInputFields,
): string[] {
  let program: hbs.AST.Program;
  try {
    program = Handlebars.parse(template);
  } catch (error) {
    return [`the template does not parse: ${(error as Error).message}`];
  }

  const problems: string[] = [];
  const root: Scope = {
    context: { type: 'object', fields: input },
    blockParams: new Map(),
    isEach: false,
  };
  walkProgram(program, [root], problems);

  return [...new Set(problems)];
}

function walkProgram(program: hbs.AST.Program, scopes: Scope[], problems: string[]): void {
  for (const statement of program.body) {
    switch (statement.type) {
      case 'ContentStatement':
      case 'CommentStatement': {
        break;
      }
      case 'MustacheStatement': {
        walkMustache(statement as hbs.AST.MustacheStatement, scopes, problems);
        break;
      }
      case 'BlockStatement': {
        walkBlock(statement as hbs.AST.BlockStatement, scopes, problems);
        break;
      }
      case 'PartialStatement':
      case 'PartialBlockStatement': {
        problems.push('partials are not allowed');
        break;
      }
      default: {
        problems.push('decorators are not allowed');
      }
    }
  }
}

function walkMustache(node: hbs.AST.MustacheStatement, scopes: Scope[], problems: string[]): void {
  if (isNamedByLiteral(node.path, problems)) return;

  const path = node.path as hbs.AST.PathExpression;
  const isCall =
    node.params.length > 0 ||
    node.hash !== undefined ||
    (isSimpleName(path) && (VALUE_HELPERS.has(path.original) || BLOCK_HELPERS.has(path.original)));

  if (isCall) {
    walkValueHelper(path, node.params, node.hash, scopes, problems);
  } else {
    printPath(path, scopes, problems);
  }
}

function walkValueHelper(
  path: hbs.AST.PathExpression,
  params: hbs.AST.Expression[],
  hash: hbs.AST.Hash | undefined,
  scopes: Scope[],
  problems: string[],
): void {
  if (isNamedByLiteral(path, problems)) return;

  const name = path.original;
  const arity = VALUE_HELPERS.get(name);
  if (!arity) {
    problems.push(`unknown helper "${name}"`);
    return;
  }
  if (!arity.includes(params.length) || hash !== undefined) {
    problems.push(`"${name}" takes ${arity.join(' or ')} argument(s) and no named ones`);
    return;
  }

  for (const [index, param] of params.entries()) {
    // `eq` only compares; `join` and `json` put their first argument into the message.
    const isPrinted = name !== 'eq' && index === 0;
    const shape = walkExpression(param, scopes, problems, isPrinted);
    if (name === 'join' && index === 0 && shape && shape.type !== 'list') {
      problems.push(`"join" needs a list, "${textOf(param)}" is not one`);
    }
  }
}

function walkExpression(
  expression: hbs.AST.Expression,
  scopes: Scope[],
  problems: string[],
  isPrinted: boolean,
): Shape | undefined {
  if (expression.type === 'SubExpression') {
    const call = expression as hbs.AST.SubExpression;
    walkValueHelper(call.path, call.params, call.hash, scopes, problems);
    return undefined;
  }
  if (expression.type !== 'PathExpression') return undefined;

  const path = expression as hbs.AST.PathExpression;
  return isPrinted ? printPath(path, scopes, problems) : resolvePath(path, scopes, problems);
}

function walkBlock(node: hbs.AST.BlockStatement, scopes: Scope[], problems: string[]): void {
  if (isNamedByLiteral(node.path, problems)) return;

  const name = node.path.original;
  const arity = BLOCK_HELPERS.get(name);
  if (arity === undefined) {
    problems.push(`unknown block helper "${name}"`);
    return;
  }
  if (node.params.length !== arity || node.hash !== undefined) {
    problems.push(`"${name}" takes ${arity} argument and no named ones`);
    return;
  }

  const shape = walkExpression(node.params[0], scopes, problems, false);
  if (name !== 'each') {
    if (node.program) walkProgram(node.program, scopes, problems);
  } else if (node.params[0].type !== 'PathExpression') {
    problems.push('"each" needs a list field');
  } else if (shape && node.program) {
    walkEach(node, shape, scopes, problems);
  }
  if (node.inverse) walkProgram(node.inverse, scopes, problems);
}

function walkEach(
  node: hbs.AST.BlockStatement,
  list: Shape,
  scopes: Scope[],
  problems: string[],
): void {
  const source = textOf(node.params[0]);
  if (list.type === 'conversation') {
    problems.push(`"${source}" cannot be printed: it is a conversation`);
    return;
  }
  if (list.type !== 'list') {
    problems.push(`"each" needs a list, "${source}" is not one`);
    return;
  }

  const [itemName, indexName] = node.program.blockParams ?? [];
  const blockParams = new Map<string, Shape>();
  if (itemName) blockParams.set(itemName, list.items!);
  if (indexName) blockParams.set(indexName, { type: 'index' });

  walkProgram(
    node.program,
    [...scopes, { context: list.items!, blockParams, isEach: true }],
    problems,
  );
}

function printPath(
  path: hbs.AST.PathExpression,
  scopes: Scope[],
  problems: string[],
): Shape | undefined {
  const shape = resolvePath(path, scopes, problems);
  if (shape && holdsUnprintable(shape)) {
    problems.push(
      `"${path.original}" cannot be printed: it is or holds a document or a conversation`,
    );
  }
  return shape;
}

function holdsUnprintable(shape: Shape): boolean {
  if (shape.type === 'document' || shape.type === 'conversation') return true;
  // Only the root input can hold them: both types are refused below the top level.
  return (
    'fields' in shape && Object.values(shape.fields ?? {}).some((field) => holdsUnprintable(field))
  );
}

function resolvePath(
  path: hbs.AST.PathExpression,
  scopes: Scope[],
  problems: string[],
): Shape | undefined {
  const shape = path.data ? resolveDataVariable(path, scopes) : resolveField(path, scopes);
  if (!shape) problems.push(`unknown field "${path.original}"`);
  return shape;
}

function resolveDataVariable(path: hbs.AST.PathExpression, scopes: Scope[]): Shape | undefined {
  const eachDepth = scopes.filter((scope) => scope.isEach).length;
  if (path.depth >= eachDepth || path.parts.length !== 1) return undefined;

  const [name] = path.parts;
  if (name === 'index') return { type: 'index' };
  if (name === 'first' || name === 'last') return { type: 'flag' };
  return undefined;
}

function resolveField(path: hbs.AST.PathExpression, scopes: Scope[]): Shape | undefined {
  const scope = scopes[scopes.length - 1 - path.depth];
  if (!scope) return undefined;

  const parts = path.parts as string[];
  let shape: Shape | undefined = scope.context;
  let remaining = parts;
  if (path.depth === 0 && isUnscoped(path)) {
    const owner = [...scopes].reverse().find((candidate) => candidate.blockParams.has(parts[0]));
    if (owner) {
      shape = owner.blockParams.get(parts[0]);
      remaining = parts.slice(1);
    }
  }

  for (const part of remaining) {
    const fields: ToolsAgentInputFields = (shape && 'fields' in shape && shape.fields) || {};
    shape = Object.hasOwn(fields, part) ? fields[part] : undefined;
  }
  return shape;
}

// `this.x` and `./x` name a field of the context, never a block param or a helper.
function isUnscoped(path: hbs.AST.PathExpression): boolean {
  return !/^(\.\/|this\b)/.test(path.original);
}

// Handlebars looks up `{{"invoice"}}` as the field `invoice`, so a literal would skip the checks.
function isNamedByLiteral(
  path: hbs.AST.PathExpression | hbs.AST.Literal,
  problems: string[],
): boolean {
  if (path.type === 'PathExpression') return false;

  problems.push(`a literal cannot name a field or a helper: "${textOf(path)}"`);
  return true;
}

function isSimpleName(path: hbs.AST.PathExpression): boolean {
  return !path.data && path.depth === 0 && path.parts.length === 1 && isUnscoped(path);
}

function textOf(expression: hbs.AST.Expression): string {
  return (expression as hbs.AST.PathExpression).original ?? expression.type;
}
