import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import {
  RequestContextEnvelopeMissingError,
  RequestContextNotOpenError,
} from './request-context.errors.js';

export const REQUEST_CONTEXT_ACTOR_KIND = {
  ACCOUNT: 'account',
  SYSTEM: 'system',
  ANONYMOUS: 'anonymous',
} as const;

export type RequestContextActorKind =
  (typeof REQUEST_CONTEXT_ACTOR_KIND)[keyof typeof REQUEST_CONTEXT_ACTOR_KIND];

export interface RequestContextActor {
  kind: RequestContextActorKind;
  id: string;
}

/** The identity part of a context: who acts, on behalf of whom and on which tenants. */
export interface RequestContextIdentity {
  actor: RequestContextActor | null;
  impersonatedBy: string | null;
  tenants: readonly string[];
}

export interface RequestContextSeed extends RequestContextIdentity {
  correlationId: string;
}

/** Reserved key of the job data that carries the producer's context. */
export const REQUEST_CONTEXT_JOB_KEY = '__requestContext';

/**
 * The context of a queued job. `correlationId: null` is the producer's explicit declaration "one
 * correlation id per run" (job schedulers); the worker generates it.
 */
export interface RequestContextEnvelope {
  correlationId: string | null;
  actor: RequestContextActor | null;
  impersonatedBy: string | null;
  tenants: string[];
}

export type WithRequestContextEnvelope<T> = T & {
  [REQUEST_CONTEXT_JOB_KEY]: RequestContextEnvelope;
};

const ACTOR_KINDS: readonly string[] = Object.values(REQUEST_CONTEXT_ACTOR_KIND);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isActor(value: unknown): value is RequestContextActor {
  return (
    isRecord(value) &&
    typeof value.kind === 'string' &&
    ACTOR_KINDS.includes(value.kind) &&
    typeof value.id === 'string'
  );
}

function isEnvelope(value: unknown): value is RequestContextEnvelope {
  return (
    isRecord(value) &&
    (value.correlationId === null || typeof value.correlationId === 'string') &&
    (value.actor === null || isActor(value.actor)) &&
    (value.impersonatedBy === null || typeof value.impersonatedBy === 'string') &&
    Array.isArray(value.tenants) &&
    value.tenants.every((tenant) => typeof tenant === 'string')
  );
}

function hasEnvelope(jobData: unknown): jobData is Record<string, unknown> & {
  [REQUEST_CONTEXT_JOB_KEY]: RequestContextEnvelope;
} {
  return isRecord(jobData) && isEnvelope(jobData[REQUEST_CONTEXT_JOB_KEY]);
}

interface RequestContextStore {
  correlationId: string;
  actor: RequestContextActor | null;
  impersonatedBy: string | null;
  tenants: readonly string[];
}

const storage = new AsyncLocalStorage<RequestContextStore>();

function currentStore(): RequestContextStore {
  const store = storage.getStore();
  if (!store) {
    throw new RequestContextNotOpenError();
  }
  return store;
}

/**
 * Asynchronous context of one unit of work (request, job, scheduled run, socket turn): who acts,
 * on whose behalf, on which tenants and under which correlation id. It holds no transaction and no
 * business data. Every read outside an open context throws `RequestContextNotOpenError`; there is
 * no `isOpen()` on purpose, it would invite the fallback the throw exists to prevent.
 *
 * Recipes for each entry point: see the README beside this file.
 */
export class RequestContext {
  /** Opens a new context from the seed and runs `fn` inside it. */
  static run<T>(seed: RequestContextSeed, fn: () => T): T {
    return storage.run(
      {
        correlationId: seed.correlationId,
        actor: seed.actor ? { ...seed.actor } : null,
        impersonatedBy: seed.impersonatedBy,
        tenants: Object.freeze([...seed.tenants]),
      },
      fn,
    );
  }

  static get actor(): RequestContextActor | null {
    return currentStore().actor;
  }

  static get impersonatedBy(): string | null {
    return currentStore().impersonatedBy;
  }

  static get tenants(): readonly string[] {
    return currentStore().tenants;
  }

  static get correlationId(): string {
    return currentStore().correlationId;
  }

  /**
   * Writes the identity into the context already open. Reserved for the authentication guard (and
   * the voice gateway through `RequestContext.run`): a guard cannot wrap the rest of the request,
   * so the store is mutable at exactly this one point. Repeated writes of the same account are
   * idempotent.
   */
  static setIdentity(identity: RequestContextIdentity): void {
    const store = currentStore();
    store.actor = identity.actor ? { ...identity.actor } : null;
    store.impersonatedBy = identity.impersonatedBy;
    store.tenants = Object.freeze([...identity.tenants]);
  }

  /**
   * Producer side of the job envelope: copies the open context under `__requestContext` of the job
   * data. Throws outside a context (a producer with no context is a wiring bug, not a case to
   * paper over). The snapshot is taken at enqueue time; a role change before the job runs is not
   * reflected.
   */
  static toJobData<T extends object>(data: T): WithRequestContextEnvelope<T> {
    const store = currentStore();
    return {
      ...data,
      [REQUEST_CONTEXT_JOB_KEY]: {
        correlationId: store.correlationId,
        actor: store.actor ? { ...store.actor } : null,
        impersonatedBy: store.impersonatedBy,
        tenants: [...store.tenants],
      },
    };
  }

  /**
   * Envelope for the template of a job scheduler. It does NOT read the current context: a scheduler
   * stores one template that every run copies, so a captured correlation id would be shared by all
   * runs and the actor would freeze whoever registered it. Writes the declared system actor,
   * `tenants: []` and `correlationId: null` (one id per run, generated by the worker).
   */
  static toScheduledJobData<T extends object>(
    data: T,
    systemActorId: string,
  ): WithRequestContextEnvelope<T> {
    return {
      ...data,
      [REQUEST_CONTEXT_JOB_KEY]: {
        correlationId: null,
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: systemActorId },
        impersonatedBy: null,
        tenants: [],
      },
    };
  }

  /**
   * Worker side: validates the envelope of `job.data`, opens a context from it and runs `fn`. A
   * missing or malformed envelope throws `RequestContextEnvelopeMissingError` before `fn` runs; no
   * system actor is substituted.
   */
  static runFromJob<T>(jobData: unknown, fn: () => T): T {
    if (!hasEnvelope(jobData)) {
      throw new RequestContextEnvelopeMissingError();
    }
    const envelope = jobData[REQUEST_CONTEXT_JOB_KEY];
    return RequestContext.run(
      {
        correlationId: envelope.correlationId ?? randomUUID(),
        actor: envelope.actor,
        impersonatedBy: envelope.impersonatedBy,
        tenants: envelope.tenants,
      },
      fn,
    );
  }
}
