import type {
  ArrayLiteralExpression,
  CallExpression,
  SourceFile,
} from 'ts-morph';

import { SyntaxKind } from 'ts-morph';

export const CallExpressionDriver = {
  /**
   * Add an argument to a call expression.
   */
  addArgument(callExpression: CallExpression, text: string): void {
    callExpression.addArgument(text);
  },

  /**
   * Find a call expression by its expression text (e.g., 'UseGuards' or 'ScheduleModule.forRoot').
   * Searches all call expressions in the file.
   */
  findCallExpression(
    sourceFile: SourceFile,
    expressionText: string,
  ): CallExpression | undefined {
    return sourceFile
      .getDescendantsOfKind(SyntaxKind.CallExpression)
      .find((ce) => ce.getExpression().getText() === expressionText);
  },

  /**
   * Find a call expression inside an array literal (e.g., ScheduleModule.forRoot() in imports array).
   */
  findCallExpressionInArray(
    array: ArrayLiteralExpression,
    expressionText: string,
  ): CallExpression | undefined {
    return array
      .getElements()
      .find(
        (el) =>
          el.getKind() === SyntaxKind.CallExpression &&
          (el as CallExpression).getExpression().getText() === expressionText,
      ) as CallExpression | undefined;
  },

  /**
   * Find all call expressions matching the given expression text.
   */
  findCallExpressions(
    sourceFile: SourceFile,
    expressionText: string,
  ): CallExpression[] {
    return sourceFile
      .getDescendantsOfKind(SyntaxKind.CallExpression)
      .filter((ce) => ce.getExpression().getText() === expressionText);
  },

  /**
   * Remove all arguments from a call expression.
   */
  removeAllArguments(callExpression: CallExpression): void {
    const args = callExpression.getArguments();
    for (let i = args.length - 1; i >= 0; i--) {
      callExpression.removeArgument(i);
    }
  },

  /**
   * Replace a specific argument of a call expression by index.
   */
  replaceArgument(
    callExpression: CallExpression,
    index: number,
    newText: string,
  ): void {
    const args = callExpression.getArguments();
    if (index < args.length) {
      args[index].replaceWithText(newText);
    }
  },
};
