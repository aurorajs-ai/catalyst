// ─── Deploy Target ──────────────────────────────────────────────────

export type DeployTarget = 'back' | 'front';

export type DatabaseType = 'mysql' | 'postgresql';

export type DnsRecordType = 'A' | 'CNAME';

// ─── Value Objects ──────────────────────────────────────────────────

export interface SshKeyPair {
  privateKey: string;
  publicKey: string;
}

export interface DnsRecordResult {
  action: 'created' | 'unchanged' | 'updated';
  domain: string;
  recordType: DnsRecordType;
  value: string;
}

export interface SubscriptionResult {
  action: 'created' | 'existing';
  domainId: number;
}

// ─── Deployment Plan ────────────────────────────────────────────────

export interface DeploymentPlan {
  database?: {
    name: string;
    password: string;
    type: DatabaseType;
    user: string;
  };
  dir: string;
  dnsRecordType: DnsRecordType;
  dnsValue?: string;
  dnsZone: string;
  domain: string;
  dotEnv?: string;
  dotEnvEnc?: string;
  envConfiguration?: string;
  environment: string;
  ftpLogin: string;
  ftpPassword: string;
  nginxDirectives?: string;
  oauthPrivateKey?: string;
  oauthPublicKey?: string;
  pleskSshUser: string;
  project: {
    email?: string;
    name: string;
    repo: string;
  };
  secretPrefix: string;
  server: {
    host: string;
    plan: string;
  };
  skipCicd: boolean;
  skipDns: boolean;
  skipHosting: boolean;
  skipSsh: boolean;
  sopsAgeKey?: string;
  startupFile: string;
  target: DeployTarget;
}

// ─── Credentials ────────────────────────────────────────────────────

export interface IonosCredentials {
  apiKey: string;
}

export interface PleskCredentials {
  apiKey: string;
  host: string;
  sshKey?: string;
}

export interface DeployCredentials {
  ionos: IonosCredentials;
  plesk: PleskCredentials;
}
