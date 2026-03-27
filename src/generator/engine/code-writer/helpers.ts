/**
 * Shared ts-morph helper functions used by multiple drivers.
 */

import {
  type ArrayLiteralExpression,
  type InitializerExpressionGetableNode,
  type VariableDeclaration,
} from 'ts-morph';

/**
 * Get the initializer expression from a node that can have one
 * (VariableDeclaration, PropertyAssignment, etc.).
 */
export function getInitializer(
  node: InitializerExpressionGetableNode | undefined | VariableDeclaration,
): ArrayLiteralExpression | undefined {
  if (!node) return undefined;
  return node.getInitializer() as ArrayLiteralExpression | undefined;
}
