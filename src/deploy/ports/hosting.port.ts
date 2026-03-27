import type { DatabaseType, SubscriptionResult } from '../domain/model.js';

export interface HostingPort {
  createDatabase(params: {
    domainId: number;
    name: string;
    password: string;
    type: DatabaseType;
    user: string;
  }): Promise<void>;

  createSubscription(params: {
    domain: string;
    ftpLogin: string;
    ftpPassword: string;
    plan: string;
  }): Promise<SubscriptionResult>;

  disableProxyMode(params: { domain: string }): Promise<void>;

  enableNodeJs(params: { domain: string; startupFile: string }): Promise<void>;

  enableShellAccess(params: { domain: string; sshUser: string }): Promise<void>;

  getAdminEmail(params: { sshUser: string }): Promise<string>;

  installSshKey(params: {
    domain: string;
    ftpLogin: string;
    publicKey: string;
    sshUser: string;
  }): Promise<void>;

  installSslCertificate(params: {
    domain: string;
    email: string;
    sshUser: string;
  }): Promise<void>;

  setNginxDirectives(params: {
    directives: string;
    domain: string;
    sshUser: string;
  }): Promise<void>;
}
