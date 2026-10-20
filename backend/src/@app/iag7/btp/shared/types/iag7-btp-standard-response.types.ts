/** `S` success, `I` information, `W` warning, `E` error. */
export type Iag7BtpMessageType = 'S' | 'I' | 'W' | 'E';

export interface Iag7BtpMessage {
  messageType: Iag7BtpMessageType;
  message: string;
}

/**
 * The BTP answer: `content` holds the BTP id of the invoice (one invoice per call) and `lstMessage` is
 * `null` or empty when all goes well. BTP answers HTTP 200 even for functional errors.
 */
export interface Iag7BtpStandardResponse {
  content?: string[] | null;
  lstMessage?: Iag7BtpMessage[] | null;
}
