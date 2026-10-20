import type { Iag7BtpMessage } from '../shared/types/index.js';

export interface Iag7BtpClientErrorOptions {
  /** `TRANSPORT`: the same call may succeed later. `REJECTED`: BTP refused it, a retry repeats the answer. */
  kind: 'TRANSPORT' | 'REJECTED';
  httpStatus?: number;
  messages?: Iag7BtpMessage[];
}

/**
 * What the BTP client raises. The message is built from the step, the kind and the status only:
 * never from a response body, a header, the token or the client secret, because it ends up in the
 * invoice trace and in the logs.
 */
export class Iag7BtpClientError extends Error {
  readonly kind: Iag7BtpClientErrorOptions['kind'];
  readonly httpStatus?: number;
  readonly messages: Iag7BtpMessage[];

  constructor(message: string, { kind, httpStatus, messages }: Iag7BtpClientErrorOptions) {
    super(message);
    this.name = 'Iag7BtpClientError';
    this.kind = kind;
    this.httpStatus = httpStatus;
    this.messages = messages ?? [];
  }

  get isRetryable(): boolean {
    return this.kind === 'TRANSPORT';
  }
}
