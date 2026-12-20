import { ArgumentsHost, HttpException, Logger } from '@nestjs/common';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { DatabaseError } from 'pg';
import { RequestContext } from '../../domain/request-context/index.js';
import { DatabaseExceptionFilter } from './database-exception.filter.js';

const SQL = 'select "secret_column" from "iam_account" where "id" = $1';
const SECRET = 'SENTINEL-s3cr3t-hash';
const PARAMS = ['not-a-uuid', SECRET];

function driverError(code: string) {
  return Object.assign(
    new Error(
      `driver text for ${code} on "iam_account"\n  value ${SECRET}\n    at fake (x.js:1:1)`,
    ),
    {
      code,
      detail: `Key (secret_column)=(${SECRET}) is secret`,
      where: `context ${SECRET}`,
      schema: 'public',
      table: 'iam_account',
      column: 'email',
      constraint: 'iam_account_email_unique',
      routine: 'ExecConstraints',
    },
  );
}

function queryError(code: string): DrizzleQueryError {
  return new DrizzleQueryError(SQL, PARAMS, driverError(code));
}

function httpHost() {
  const response = { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
  const host = {
    getType: () => 'http',
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;
  return { host, response };
}

const graphqlHost = { getType: () => 'graphql' } as unknown as ArgumentsHost;

function serialize(value: unknown): string {
  return JSON.stringify(value, Object.getOwnPropertyNames(value as object));
}

describe('DatabaseExceptionFilter', () => {
  const filter = new DatabaseExceptionFilter();
  let errorLog: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorLog = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const open = <T>(fn: () => T) =>
    RequestContext.run(
      { correlationId: 'corr-1', actor: null, impersonatedBy: null, tenants: [] },
      fn,
    );

  it('answers 400 with a generic body over REST for an invalid input syntax (22P02)', () => {
    const { host, response } = httpHost();

    open(() => filter.catch(queryError('22P02'), host));

    expect(response.status).toHaveBeenCalledWith(400);
    const body = response.json.mock.calls[0][0];
    expect(body).toMatchObject({
      statusCode: 400,
      translation: 'Errors.DatabaseInvalidInput',
      params: { correlationId: 'corr-1' },
    });
    expect(JSON.stringify(body)).not.toMatch(/select|iam_account|secret_column|not-a-uuid|driver/i);
  });

  it('answers a generic 500 over REST for any other database error', () => {
    const { host, response } = httpHost();

    open(() => filter.catch(queryError('23503'), host));

    expect(response.status).toHaveBeenCalledWith(500);
    const body = response.json.mock.calls[0][0];
    expect(body).toMatchObject({
      statusCode: 500,
      translation: 'Errors.DatabaseError',
      params: { correlationId: 'corr-1' },
    });
    expect(JSON.stringify(body)).not.toMatch(/select|iam_account|secret_column|driver|23503/i);
  });

  it('answers a 23505 raised outside the repository with the same generic 500', () => {
    const { host, response } = httpHost();

    open(() => filter.catch(queryError('23505'), host));

    expect(response.status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(response.json.mock.calls[0][0])).not.toMatch(/secret_column|iam_account/);
  });

  it('returns a leak-free HttpException for GraphQL, with no cause and no SQL anywhere', () => {
    const result = open(() => filter.catch(queryError('22P02'), graphqlHost)) as HttpException;

    expect(result).toBeInstanceOf(HttpException);
    expect(result.getStatus()).toBe(400);
    expect(result.getResponse()).toMatchObject({
      statusCode: 400,
      translation: 'Errors.DatabaseInvalidInput',
    });
    expect(result.cause).toBeUndefined();
    expect(serialize(result)).not.toMatch(/select|iam_account|secret_column|not-a-uuid|driver/i);
  });

  it('logs the diagnostic detail with the correlation id but never a value', () => {
    open(() => filter.catch(queryError('23503'), graphqlHost));

    const args = errorLog.mock.calls[0];
    const logged = JSON.stringify(args);
    expect(logged).toContain('corr-1');
    expect(args[0]).toContain(SQL);
    expect(logged).toContain('23503');
    expect(logged).toContain('iam_account_email_unique');
    expect(logged).toContain('public');
    expect(logged).toContain('iam_account');
    expect(logged).toContain('email');
    expect(logged).toContain('ExecConstraints');
    expect(logged).not.toContain(SECRET);
    expect(logged).not.toContain('not-a-uuid');
    expect(logged).not.toContain('driver text');
    expect(logged).not.toContain('Failed query');
    expect(logged).not.toContain('is secret');
  });

  it('logs the stack frames only, even when a parameter value mimics a frame line', () => {
    const error = new DrizzleQueryError(
      SQL,
      [`x\n    at ${SECRET} (evil.js:1:1)`],
      driverError('23503'),
    );

    open(() => filter.catch(error, graphqlHost));

    const logged = JSON.stringify(errorLog.mock.calls[0]);
    expect(logged).toMatch(/at .*database-exception\.filter\.spec/);
    expect(logged).not.toContain(SECRET);
  });

  it('catches a raw pg error, from a query that does not go through Drizzle', () => {
    expect(Reflect.getMetadata('__filterCatchExceptions__', DatabaseExceptionFilter)).toEqual([
      DrizzleQueryError,
      DatabaseError,
    ]);

    const raw = Object.assign(new DatabaseError(`bad value "${SECRET}"`, 0, 'error'), {
      code: '22P02',
      routine: 'boolin',
    });
    const result = open(() => filter.catch(raw, graphqlHost)) as HttpException;

    expect(result.getStatus()).toBe(400);
    expect(serialize(result)).not.toContain(SECRET);
    const logged = JSON.stringify(errorLog.mock.calls[0]);
    expect(logged).toContain('code=22P02');
    expect(logged).toContain('routine=boolin');
    expect(logged).not.toContain('query=');
    expect(logged).not.toContain(SECRET);
  });

  it('generates an id when no request context is open', () => {
    const result = filter.catch(queryError('23503'), graphqlHost) as HttpException;

    const body = result.getResponse() as { params: { correlationId: string } };
    expect(body.params.correlationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(JSON.stringify(errorLog.mock.calls[0])).toContain(body.params.correlationId);
  });

  it('does not touch the HTTP response on a non-HTTP host', () => {
    const rpcHost = { getType: () => 'rpc', switchToHttp: vi.fn() } as unknown as ArgumentsHost;

    const result = open(() => filter.catch(queryError('23503'), rpcHost));

    expect(result).toBeInstanceOf(HttpException);
    expect(rpcHost.switchToHttp).not.toHaveBeenCalled();
  });
});
