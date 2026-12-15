import { extractGraphqlErrorTranslations } from './graphql-errors';
import type { GraphQLErrorLike } from './graphql-errors.types';

/**
 * F1 (Judgment Day round 1, enforce-required-many-to-many-relationships):
 * `sanitizeRecord` throws `new BadRequestException(errorSink)` where `errorSink`
 * mixes plain strings with `{ message, translation }` structured entries
 * (aurora-core-back's ArrayTypeHandler, when `rules.minLength` is violated AND a
 * `translationKey` is present). NestJS serializes that array verbatim into the
 * response body's `message` field. Before this fix, `normalizeErrorMessage`
 * only read `.message` off object entries and silently discarded `.translation`
 * — the required-relation error reached the UI as a raw untranslated string.
 */
function buildError(originalError: Record<string, unknown>): GraphQLErrorLike {
  return {
    message: 'Bad Request',
    extensions: { originalError },
  };
}

describe('extractGraphqlErrorTranslations', () => {
  it('translates a structured array entry via transloco, honoring params', () => {
    const translator = jest.fn((key: string) =>
      key === 'iam.error.userRolesRequired'
        ? 'The user must have at least one role assigned.'
        : key,
    );
    const error = buildError({
      statusCode: 400,
      message: [
        {
          message: 'roleIds: expected at least 1 element(s), got 0',
          translation: 'iam.error.userRolesRequired',
        },
      ],
    });

    const [result] = extractGraphqlErrorTranslations([error], translator);

    expect(translator).toHaveBeenCalledWith(
      'iam.error.userRolesRequired',
      undefined,
    );
    expect(result.message).toBe(
      'The user must have at least one role assigned.',
    );
  });

  it('passes params through to the translator for a structured entry', () => {
    const translator = jest.fn(
      (_key: string, params?: Record<string, unknown>) =>
        `translated (${JSON.stringify(params)})`,
    );
    const error = buildError({
      statusCode: 400,
      message: [
        {
          message: 'roleIds: expected at least 2 element(s), got 0',
          translation: 'iam.error.IamUserRolesMinRequired',
          params: { min: 2 },
        },
      ],
    });

    const [result] = extractGraphqlErrorTranslations([error], translator);

    expect(translator).toHaveBeenCalledWith(
      'iam.error.IamUserRolesMinRequired',
      { min: 2 },
    );
    expect(result.message).toBe('translated ({"min":2})');
  });

  it('falls back to the structured entry .message when the translation key is untranslatable', () => {
    // Transloco returns the key itself when no catalog entry exists — the extractor
    // must detect that and fall back to the plain message instead of showing the raw key.
    const translator = jest.fn((key: string) => key);
    const error = buildError({
      statusCode: 400,
      message: [
        {
          message: 'roleIds: expected at least 1 element(s), got 0',
          translation: 'iam.error.Missing',
        },
      ],
    });

    const [result] = extractGraphqlErrorTranslations([error], translator);

    expect(result.message).toBe(
      'roleIds: expected at least 1 element(s), got 0',
    );
  });

  it("keeps a plain-string array entry unchanged (today's behavior, unaffected by the fix)", () => {
    const translator = jest.fn((key: string) => key);
    const error = buildError({
      statusCode: 400,
      message: ['name: must not be empty'],
    });

    const [result] = extractGraphqlErrorTranslations([error], translator);

    expect(result.message).toBe('name: must not be empty');
    expect(translator).not.toHaveBeenCalled();
  });

  it('joins a mix of a plain string and a structured entry, translating ONLY the structured one', () => {
    const translator = jest.fn((key: string) =>
      key === 'iam.error.userRolesRequired'
        ? 'The user must have at least one role assigned.'
        : key,
    );
    const error = buildError({
      statusCode: 400,
      message: [
        'name: must not be empty',
        {
          message: 'roleIds: expected at least 1 element(s), got 0',
          translation: 'iam.error.userRolesRequired',
        },
      ],
    });

    const [result] = extractGraphqlErrorTranslations([error], translator);

    expect(result.message).toBe(
      'name: must not be empty, The user must have at least one role assigned.',
    );
  });

  it('regression: an object entry without a translation key still falls back to .message (pre-existing behavior)', () => {
    const translator = jest.fn((key: string) => key);
    const error = buildError({
      statusCode: 400,
      message: [{ message: 'some plain nested error' }],
    });

    const [result] = extractGraphqlErrorTranslations([error], translator);

    expect(result.message).toBe('some plain nested error');
    expect(translator).not.toHaveBeenCalled();
  });

  it('regression: top-level originalError.translation still takes priority over message entirely (pre-existing behavior)', () => {
    const translator = jest.fn(() => 'Top-level translated message');
    const error = buildError({
      statusCode: 409,
      translation: 'some.top.level.key',
      message: 'raw message',
    });

    const [result] = extractGraphqlErrorTranslations([error], translator);

    expect(translator).toHaveBeenCalledWith('some.top.level.key', undefined);
    expect(result.message).toBe('Top-level translated message');
  });

  /**
   * T-2: an engine-level GraphQL error (non-null bubbling, syntax/validation errors — anything
   * graphql-js raises before it reaches the backend's exception filter) carries NO
   * `extensions.originalError`. The filter used to drop it silently, which is how a measured
   * `Cannot return null for non-nullable field IamAccount.dTenants.` failure produced zero
   * toasts. It must fall back to a generic message instead of disappearing.
   */
  it('falls back to a generic message for a GraphQL error with no originalError extension, instead of dropping it', () => {
    const translator = jest.fn((key: string) =>
      key === 'SomethingWentWrong' ? 'Something went wrong.' : key,
    );
    const engineError: GraphQLErrorLike = {
      message: 'Cannot return null for non-nullable field IamAccount.dTenants.',
    };

    const result = extractGraphqlErrorTranslations([engineError], translator);

    expect(result).toHaveLength(1);
    expect(translator).toHaveBeenCalledWith('SomethingWentWrong');
    expect(result[0].message).toBe('Something went wrong.');
  });
});
