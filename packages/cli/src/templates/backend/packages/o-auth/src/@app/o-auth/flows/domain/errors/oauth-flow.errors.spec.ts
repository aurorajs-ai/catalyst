import { HttpStatus } from '@nestjs/common';
import {
  InvalidClientError,
  InvalidGrantError,
  InvalidRequestError,
  UnauthorizedClientError,
  UnsupportedGrantTypeError,
} from './index.js';

type ErrorBody = { statusCode: number; error: string; error_description: string };

/** RFC 6749 §5.2: every error response carries `error` and a human-readable `error_description`. */
describe('OAuth flow errors — body carries error_description', () => {
  const cases: Array<{
    name: string;
    build: () => { getResponse: () => unknown; getStatus: () => number };
    statusCode: HttpStatus;
    error: string;
  }> = [
    {
      name: 'InvalidClientError',
      build: () => new InvalidClientError(),
      statusCode: HttpStatus.UNAUTHORIZED,
      error: 'invalid_client',
    },
    {
      name: 'InvalidGrantError',
      build: () => new InvalidGrantError(),
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'invalid_grant',
    },
    {
      name: 'InvalidRequestError',
      build: () => new InvalidRequestError(),
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'invalid_request',
    },
    {
      name: 'UnauthorizedClientError',
      build: () => new UnauthorizedClientError(),
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'unauthorized_client',
    },
    {
      name: 'UnsupportedGrantTypeError',
      build: () => new UnsupportedGrantTypeError(),
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'unsupported_grant_type',
    },
  ];

  it.each(cases)(
    '$name keeps its status and error code and adds a non-empty error_description',
    ({ build, statusCode, error }) => {
      const exception = build();

      expect(exception.getStatus()).toBe(statusCode);
      const body = exception.getResponse() as ErrorBody;
      expect(body.statusCode).toBe(statusCode);
      expect(body.error).toBe(error);
      expect(typeof body.error_description).toBe('string');
      expect(body.error_description.length).toBeGreaterThan(0);
    },
  );

  it('every error_description is distinct across the classes', () => {
    const descriptions = cases.map(
      ({ build }) => (build().getResponse() as ErrorBody).error_description,
    );

    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  // invalid_grant covers unknown user, wrong password, inactive, locked, and every refresh/code
  // failure: its description must not vary with the cause, or it becomes an enumeration oracle.
  it('InvalidGrantError has one fixed description, identical across instances', () => {
    const first = (new InvalidGrantError().getResponse() as ErrorBody).error_description;
    const second = (new InvalidGrantError().getResponse() as ErrorBody).error_description;

    expect(first).toBe(second);
  });

  it('InvalidGrantError does not name any specific cause', () => {
    const description = (new InvalidGrantError().getResponse() as ErrorBody).error_description;

    expect(description.toLowerCase()).not.toMatch(
      /password|user|username|inactive|locked|expired|revoked|unknown|reuse/,
    );
  });
});
