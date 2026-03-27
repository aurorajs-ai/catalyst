import type { SshKeyPair } from '../domain/model.js';

export interface SshPort {
  generateKeyPair(comment: string): Promise<SshKeyPair>;
}
