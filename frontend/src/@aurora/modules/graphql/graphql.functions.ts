import type { GraphQLFormattedError } from 'graphql';

import type { GraphQLOriginalError, GraphQLTranslationError } from './graphql.types';

const normalizeErrorMessage = (message: unknown): string => {
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.map(normalizeErrorMessage).join(', ');
  if (message && typeof message === 'object') {
    return ((message as Record<string, unknown>)['message'] as string) ?? JSON.stringify(message);
  }
  return String(message);
};

const hasOriginalError = (
  extensions: GraphQLFormattedError['extensions'],
): extensions is { originalError: GraphQLOriginalError } => {
  if (!extensions || typeof extensions !== 'object') return false;
  const ext = extensions as Record<string, unknown>;
  if (!ext['originalError'] || typeof ext['originalError'] !== 'object') return false;
  const original = ext['originalError'] as Record<string, unknown>;
  return typeof original['statusCode'] === 'number' && original['message'] != null;
};

export const extractGraphqlErrorTranslations = (
  graphqlErrors: ReadonlyArray<GraphQLFormattedError>,
  translator: (translationKey: string, params?: Record<string, unknown>) => string,
): GraphQLTranslationError[] => {
  return graphqlErrors
    .filter((error) => hasOriginalError(error.extensions))
    .map((error) => {
      const { originalError } = error.extensions as { originalError: GraphQLOriginalError };
      return {
        statusCode: originalError.statusCode,
        translation: originalError.translation,
        message: originalError.translation
          ? translator(originalError.translation, originalError.params)
          : normalizeErrorMessage(originalError.message),
      };
    });
};
