/** The SFTP settings of one legal entity, with the password already decrypted. Never log or return it. */
export interface Iag7SftpConfig {
  host: string;
  port: number;
  /** Folder under which the archive layout starts; empty means the home of the SFTP user. */
  basePath: string;
  username: string;
  password: string;
  /** OpenSSH `SHA256:<base64 without padding>` fingerprint the server host key must match. */
  hostKeyFingerprint: string;
}
