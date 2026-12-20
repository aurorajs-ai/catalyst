import { ArgumentsHost, HttpException, Logger } from '@nestjs/common';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { RequestContext } from '../../domain/request-context/index.js';
import { DatabaseExceptionFilter } from './database-exception.filter.js';

const SQL = 'select "secret_column" from "iam_account" where "id" = $1';
const PARAMS = ['not-a-uuid'];

function driverError(code: string): Error & { code: string; detail: string; table: string } {
  return Object.assign(new Error(`driver text for ${code} on "iam_account"`), {
    code,
    detail: 'Key (secret_column)=(x) is secret',
    table: 'iam_account',
  });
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

  it('logs the full detail with the same correlation id the client receives', () => {
    open(() => filter.catch(queryError('23503'), graphqlHost));

    const [message] = errorLog.mock.calls[0] as [string];
    expect(message).toContain('corr-1');
    expect(message).toContain(SQL);
    expect(message).toContain('23503');
  });

  it('generates an id when no request context is open', () => {
    const result = filter.catch(queryError('23503'), graphqlHost) as HttpException;

    const body = result.getResponse() as { params: { correlationId: string } };
    expect(body.params.correlationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(errorLog.mock.calls[0][0]).toContain(body.params.correlationId);
  });

  it('does not touch the HTTP response on a non-HTTP host', () => {
    const rpcHost = { getType: () => 'rpc', switchToHttp: vi.fn() } as unknown as ArgumentsHost;

    const result = open(() => filter.catch(queryError('23503'), rpcHost));

    expect(result).toBeInstanceOf(HttpException);
    expect(rpcHost.switchToHttp).not.toHaveBeenCalled();
  });
});
