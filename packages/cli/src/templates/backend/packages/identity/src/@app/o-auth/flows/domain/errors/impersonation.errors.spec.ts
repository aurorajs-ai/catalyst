import { HttpStatus } from '@nestjs/common';
import {
  ImpersonationAudienceRefusedError,
  ImpersonationChainError,
  ImpersonationPermissionRefreshFailedError,
  ImpersonationSelfError,
  ImpersonationTargetNoClientError,
  ImpersonationTargetNotFoundError,
  ImpersonationTargetPrivilegedError,
  ImpersonationUnavailableError,
} from './index.js';

/**
 * Regression for the "toast shows undefined" bug: all eight impersonation refusal classes threw
 * a body of `{ statusCode, error }` with NO `message` and NO `translation`. The frontend's global
 * error handler (`aurora-graphql-error.handler.ts`) resolves the toast text via
 * `extractGraphqlErrorTranslations`, which reads `translation` (via Transloco) and falls back to
 * the structured entry's `.message` — with neither present, `toast.error(undefined)` fired.
 * Unlike the `/token`-only sibling errors (`invalid-client.error.ts` etc.), these ARE reachable
 * through the global toast, because the impersonation mutation is not wrapped with
 * `context.skipGlobalErrors` the way the sign-in flow wraps its own errors — see design.md D5.
 *
 * Table-driven over all eight classes: each MUST carry the documented `statusCode`, `error`,
 * a non-empty `message`, and the EXACT `translation` key the frontend i18n files declare
 * (`frontend/public/i18n/navigation/{en,es}.json`, `navigation.Impersonation.Errors.*`).
 */
describe('Impersonation errors — response body carries message + translation', () => {
  const cases: Array<{
    name: string;
    build: () => { getResponse: () => unknown; getStatus: () => number };
    statusCode: HttpStatus;
    error: string;
    translation: string;
  }> = [
    {
      name: 'ImpersonationTargetPrivilegedError',
      build: () => new ImpersonationTargetPrivilegedError(),
      statusCode: HttpStatus.FORBIDDEN,
      error: 'impersonation_target_privileged',
      translation: 'navigation.Impersonation.Errors.TargetPrivileged',
    },
    {
      name: 'ImpersonationChainError',
      build: () => new ImpersonationChainError(),
      statusCode: HttpStatus.FORBIDDEN,
      error: 'impersonation_chain_forbidden',
      translation: 'navigation.Impersonation.Errors.Chain',
    },
    {
      name: 'ImpersonationSelfError',
      build: () => new ImpersonationSelfError(),
      statusCode: HttpStatus.FORBIDDEN,
      error: 'impersonation_self_forbidden',
      translation: 'navigation.Impersonation.Errors.Self',
    },
    {
      name: 'ImpersonationTargetNotFoundError',
      build: () => new ImpersonationTargetNotFoundError(),
      statusCode: HttpStatus.NOT_FOUND,
      error: 'impersonation_target_not_found',
      translation: 'navigation.Impersonation.Errors.TargetNotFound',
    },
    {
      name: 'ImpersonationTargetNoClientError',
      build: () => new ImpersonationTargetNoClientError(),
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'impersonation_target_no_client',
      translation: 'navigation.Impersonation.Errors.TargetNoClient',
    },
    {
      name: 'ImpersonationPermissionRefreshFailedError',
      build: () => new ImpersonationPermissionRefreshFailedError(),
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      error: 'impersonation_permission_refresh_failed',
      translation: 'navigation.Impersonation.Errors.PermissionRefreshFailed',
    },
    {
      name: 'ImpersonationUnavailableError',
      build: () => new ImpersonationUnavailableError(),
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      error: 'impersonation_unavailable',
      translation: 'navigation.Impersonation.Errors.Unavailable',
    },
    {
      name: 'ImpersonationAudienceRefusedError',
      build: () => new ImpersonationAudienceRefusedError(),
      statusCode: HttpStatus.FORBIDDEN,
      error: 'impersonation_audience_refused',
      translation: 'navigation.Impersonation.Errors.AudienceRefused',
    },
  ];

  it.each(cases)(
    '$name throws a body with statusCode $statusCode, error, a non-empty message, and translation $translation',
    ({ build, statusCode, error, translation }) => {
      const exception = build();

      expect(exception.getStatus()).toBe(statusCode);
      const body = exception.getResponse() as {
        statusCode: number;
        error: string;
        message: string;
        translation: string;
        error_description: string;
      };
      expect(body.statusCode).toBe(statusCode);
      expect(body.error).toBe(error);
      expect(typeof body.message).toBe('string');
      expect(body.message.length).toBeGreaterThan(0);
      expect(body.translation).toBe(translation);
      // RFC 6749 §5.2 name for the same human-readable text, for REST clients that read it.
      expect(body.error_description).toBe(body.message);
    },
  );

  // Every message must be distinct — a shared/blank message across classes would defeat the
  // point of having eight classes (each maps to a different translation key on the frontend).
  it('every message is distinct across the eight classes', () => {
    const messages = cases.map(
      ({ build }) => (build().getResponse() as { message: string }).message,
    );
    expect(new Set(messages).size).toBe(messages.length);
  });

  // Every translation key must be distinct too — a collision would make two refusals render the
  // same toast text, defeating the character-for-character contract with the frontend i18n files.
  // Read from the BUILT errors, like the sibling above: mapping `cases[].translation` would only
  // assert that this spec's own literal table has no duplicates, never what the classes throw.
  it('every translation key is distinct across the eight classes', () => {
    const translations = cases.map(
      ({ build }) => (build().getResponse() as { translation: string }).translation,
    );
    expect(new Set(translations).size).toBe(translations.length);
  });

  // CRITICAL invariant (design D5 / spec): the not-found/inactive collapse must survive this fix.
  // ImpersonationTargetNotFoundError covers BOTH cases with ONE message that names neither, so the
  // refusal is not an account-existence oracle.
  it('ImpersonationTargetNotFoundError message does not reveal "unknown" vs "inactive"', () => {
    const body = new ImpersonationTargetNotFoundError().getResponse() as { message: string };
    expect(body.message.toLowerCase()).not.toMatch(/inactive|does not exist|unknown account/);
  });
});
