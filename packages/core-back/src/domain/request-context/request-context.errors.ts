/**
 * A read of the request context, or a write of the identity, happened outside any open context.
 * It is a wiring bug (a unit of work that never opened a context), never a caller mistake: there is
 * deliberately no default actor and no invented correlation id to fall back on.
 */
export class RequestContextNotOpenError extends Error {
  constructor() {
    super(
      'No request context is open. Open one with RequestContext.run (HTTP middleware, ' +
        '@WithSystemContext, RequestContext.runFromJob) before reading or writing it.',
    );
    this.name = 'RequestContextNotOpenError';
  }
}

/**
 * A queued job reached its worker without a valid `__requestContext` envelope. The producer did not
 * wrap the job data with `RequestContext.toJobData` / `toScheduledJobData` (or the job predates the
 * envelope). The worker fails the job instead of substituting a system actor.
 */
export class RequestContextEnvelopeMissingError extends Error {
  constructor() {
    super(
      'The job data has no valid __requestContext envelope. Enqueue it with ' +
        'RequestContext.toJobData or RequestContext.toScheduledJobData.',
    );
    this.name = 'RequestContextEnvelopeMissingError';
  }
}
