import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
} from 'node:crypto';

import { deployIdentity, IDENTITY_PATTERN } from './deploy-identity.js';

const KEY_TYPE = 'ssh-ed25519';
const AUTH_MAGIC = Buffer.from('openssh-key-v1\0', 'latin1');
const PKCS8_ED25519_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');
const SEED_LENGTH = 32;
const PEM_LINE_LENGTH = 70;
const CIPHER_BLOCK_SIZE = 8;

/** A deploy key pair. Held in memory only: nothing here touches the disk. */
export interface DeployKeyPair {
  /** `SHA256:<base64>`, as `ssh-keygen -lf` prints it. */
  fingerprint: string;
  /** Unencrypted `openssh-key-v1` block, the format `ssh-add -` accepts. */
  privateKey: string;
  /** One `authorized_keys` line: `ssh-ed25519 <base64> catalyst-deploy-<project>.<env>`. */
  publicKey: string;
}

/** What decides whether a deploy key survives a `provision` run. */
export interface DeployKeyState {
  /** The GitHub variable `<ENV>_DEPLOY_SSH_KEY_FINGERPRINT`. */
  fingerprintVariable: string | undefined;
  /** Whether the GitHub secret `<ENV>_DEPLOY_SSH_KEY` exists (it cannot be read back). */
  secretExists: boolean;
  /** Fingerprint of the entry on the server, when it has one. */
  serverEntryFingerprint: string | undefined;
}

function sshString(data: Buffer | string): Buffer {
  const bytes = typeof data === 'string' ? Buffer.from(data, 'latin1') : data;
  const length = Buffer.alloc(4);
  length.writeUInt32BE(bytes.length);
  return Buffer.concat([length, bytes]);
}

function sshUint32(value: number): Buffer {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
}

function publicKeyBlob(publicKey: Buffer): Buffer {
  return Buffer.concat([sshString(KEY_TYPE), sshString(publicKey)]);
}

function fingerprintOfBlob(blob: Buffer): string {
  return `SHA256:${createHash('sha256').update(blob).digest('base64').replace(/=+$/, '')}`;
}

function publicKeyFromSeed(seed: Buffer): Buffer {
  const privateKey = createPrivateKey({
    format: 'der',
    key: Buffer.concat([PKCS8_ED25519_PREFIX, seed]),
    type: 'pkcs8',
  });
  const { x } = createPublicKey(privateKey).export({ format: 'jwk' });

  return Buffer.from(x!, 'base64url');
}

function serializePrivateKey(
  seed: Buffer,
  publicKey: Buffer,
  comment: string,
): string {
  // The two check integers only detect a wrong passphrase; with no cipher any
  // equal pair works, and deriving it keeps the output reproducible.
  const check = publicKey.readUInt32BE(0);
  let section = Buffer.concat([
    sshUint32(check),
    sshUint32(check),
    sshString(KEY_TYPE),
    sshString(publicKey),
    sshString(Buffer.concat([seed, publicKey])),
    sshString(comment),
  ]);

  const padding: number[] = [];
  while ((section.length + padding.length) % CIPHER_BLOCK_SIZE !== 0) {
    padding.push(padding.length + 1);
  }

  section = Buffer.concat([section, Buffer.from(padding)]);

  const body = Buffer.concat([
    AUTH_MAGIC,
    sshString('none'),
    sshString('none'),
    sshString(''),
    sshUint32(1),
    sshString(publicKeyBlob(publicKey)),
    sshString(section),
  ]).toString('base64');

  const lines = body.match(new RegExp(`.{1,${PEM_LINE_LENGTH}}`, 'g')) ?? [];

  return `-----BEGIN OPENSSH PRIVATE KEY-----\n${lines.join('\n')}\n-----END OPENSSH PRIVATE KEY-----\n`;
}

/** Derives the whole pair from a 32-byte ed25519 seed. Pure, so it can be checked against `ssh-keygen`. */
export function deployKeyFromSeed(seed: Buffer, identity: string): DeployKeyPair {
  if (seed.length !== SEED_LENGTH) {
    throw new Error(`An ed25519 seed is ${SEED_LENGTH} bytes, got ${seed.length}.`);
  }

  const comment = `catalyst-deploy-${identity}`;
  const publicKey = publicKeyFromSeed(seed);
  const blob = publicKeyBlob(publicKey);

  return {
    fingerprint: fingerprintOfBlob(blob),
    privateKey: serializePrivateKey(seed, publicKey, comment),
    publicKey: `${KEY_TYPE} ${blob.toString('base64')} ${comment}`,
  };
}

/** Generates a fresh pair for the deploy identity `<project>.<env>`, in memory. */
export function generateDeployKey(identity: string): DeployKeyPair {
  const { privateKey } = generateKeyPairSync('ed25519');
  const { d } = privateKey.export({ format: 'jwk' });

  return deployKeyFromSeed(Buffer.from(d!, 'base64url'), identity);
}

/** The fingerprint of an OpenSSH public key line, ignoring its comment. */
export function fingerprintOfPublicKeyLine(line: string): string {
  const [type, base64] = line.trim().split(/\s+/);

  if (type !== KEY_TYPE || !base64) {
    throw new Error(`Expected an ${KEY_TYPE} public key line, got "${type ?? ''}".`);
  }

  return fingerprintOfBlob(Buffer.from(base64, 'base64'));
}

/** A deploy key as the server holds it: the identity `<project>.<env>` it opens, and its public line. */
export interface DeployKeyEntry {
  identity: string;
  /** `ssh-ed25519 <base64> catalyst-deploy-<identity>`, with no options and no newline. */
  publicKey: string;
}

const PUBLIC_LINE = new RegExp(`^ssh-ed25519 [\\d+/A-Za-z]+={0,2} catalyst-deploy-(${IDENTITY_PATTERN})$`);
const ENTRY_LINE = new RegExp(
  `^restrict,command="\\/usr\\/local\\/lib\\/catalyst\\/catalyst-deploy (${IDENTITY_PATTERN})" (ssh-ed25519 \\S+ catalyst-deploy-\\1)$`,
);

/** Throws unless the entry is safe to write as an `authorized_keys` line. */
export function assertDeployKeyEntry(entry: DeployKeyEntry): void {
  if (PUBLIC_LINE.exec(entry.publicKey)?.[1] !== entry.identity) {
    throw new Error(
      `The deploy key of "${entry.identity}" is not valid: expected "ssh-ed25519 <key> catalyst-deploy-${entry.identity}" with a <project>.<environment> identity.`,
    );
  }
}

/**
 * The entries the CLI wrote to the deploy account's `authorized_keys`. Any
 * other line is not an entry, an old `<env>`-only one included: it belongs to
 * no project, so the playbook removes it (and the audit reports it) and it is
 * never carried over.
 */
export function parseDeployKeyEntries(text: string): DeployKeyEntry[] {
  return text.split('\n').flatMap((line) => {
    const match = ENTRY_LINE.exec(line.trim());
    return match ? [{ identity: match[1], publicKey: match[2] }] : [];
  });
}

/**
 * A key is kept only when the server entry, the GitHub secret and the recorded
 * fingerprint all agree. The secret cannot be read back, so the fingerprint
 * variable (written last) is the proof that GitHub holds this key.
 */
export function planDeployKey(state: DeployKeyState): 'keep' | 'rotate' {
  return state.serverEntryFingerprint !== undefined &&
    state.secretExists &&
    state.fingerprintVariable === state.serverEntryFingerprint
    ? 'keep'
    : 'rotate';
}

/** GitHub secret and variable names allow no dash: `pre-prod` becomes `PRE_PROD`. */
export function githubEnvPrefix(environment: string): string {
  return environment.toUpperCase().replaceAll('-', '_');
}

/**
 * The entries a server must hold after the run: for each environment of the
 * run, this project's current entry when {@link planDeployKey} keeps it, else the
 * candidate's public half. Every other entry (another project's, or one of this
 * project's environments outside the run) is carried over untouched, since the
 * playbook writes exactly the given entries.
 */
export function chooseDeployKeys(options: {
  candidates: Map<string, { publicKey: string }>;
  current: DeployKeyEntry[];
  environments: string[];
  github: { secrets: Set<string>; variables: Record<string, string> };
  project: string;
}): DeployKeyEntry[] {
  const { candidates, current, environments, github, project } = options;
  const identities = new Set(environments.map((environment) => deployIdentity(project, environment)));
  const chosen = current.filter((entry) => !identities.has(entry.identity));

  for (const environment of environments) {
    const identity = deployIdentity(project, environment);
    const prefix = githubEnvPrefix(environment);
    const existing = current.find((entry) => entry.identity === identity);
    const plan = planDeployKey({
      fingerprintVariable: github.variables[`${prefix}_DEPLOY_SSH_KEY_FINGERPRINT`],
      secretExists: github.secrets.has(`${prefix}_DEPLOY_SSH_KEY`),
      serverEntryFingerprint: existing && fingerprintOfPublicKeyLine(existing.publicKey),
    });

    if (plan === 'keep') {
      chosen.push(existing!);
      continue;
    }

    const candidate = candidates.get(environment);
    if (candidate === undefined) {
      throw new Error(`No deploy key was generated for the environment ${environment}.`);
    }

    chosen.push({ identity, publicKey: candidate.publicKey });
  }

  return chosen;
}
