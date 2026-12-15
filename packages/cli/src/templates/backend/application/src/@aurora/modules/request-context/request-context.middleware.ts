import { RequestContext } from '@aurorajs.dev/core-back';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

export const CORRELATION_ID_HEADER = 'x-correlation-id';

/** 1 to 128 characters of `A-Z a-z 0-9 . _ : -`: no CR/LF and no spaces, so an echoed value can
 * never split a header nor inject log lines. */
const VALID_CORRELATION_ID = /^[A-Za-z0-9._:-]{1,128}$/;

/**
 * Opens the request context for every inbound HTTP request, REST and GraphQL alike. The correlation
 * id is the incoming `x-correlation-id` when it is a single valid string, otherwise a new UUID; an
 * invalid value is replaced, never rejected (refusing a tracing header would break clients). The
 * chosen id is echoed in the response header. The actor stays `null` until the authentication guard
 * writes it, so a public endpoint reads a null actor.
 */
export function requestContextMiddleware(req: Request, res: Response, next: NextFunction): void {
  const received = req.headers[CORRELATION_ID_HEADER];
  const correlationId =
    typeof received === 'string' && VALID_CORRELATION_ID.test(received) ? received : randomUUID();

  res.setHeader(CORRELATION_ID_HEADER, correlationId);

  RequestContext.run({ correlationId, actor: null, impersonatedBy: null, tenants: [] }, next);
}
