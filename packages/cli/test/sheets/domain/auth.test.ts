import { expect } from 'chai';
import { JWT } from 'google-auth-library';
import { generateKeyPairSync } from 'node:crypto';

import { initializeSheetsApi } from '../../../src/sheets/domain/auth.ts';

const PRIVATE_KEY_MARKER = 'SUPER-SECRET-KEY-MATERIAL';

function encode(credentials: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(credentials)).toString('base64');
}

function authOf(api: Awaited<ReturnType<typeof initializeSheetsApi>>): unknown {
  return (api.context as unknown as { _options: { auth: unknown } })._options
    .auth;
}

describe('initializeSheetsApi', () => {
  const original = process.env.GOOGLE_SERVICE_ACCOUNT;
  let validPem: string;

  before(() => {
    validPem = generateKeyPairSync('rsa', { modulusLength: 2048 })
      .privateKey.export({ format: 'pem', type: 'pkcs8' })
      .toString();
  });

  afterEach(() => {
    if (original === undefined) delete process.env.GOOGLE_SERVICE_ACCOUNT;
    else process.env.GOOGLE_SERVICE_ACCOUNT = original;
  });

  // `dotenvConfig()` never overrides a variable already in process.env, so
  // setting it explicitly makes each case independent of any local `.env`.
  async function init(credentials: Record<string, unknown>) {
    process.env.GOOGLE_SERVICE_ACCOUNT = encode(credentials);
    return initializeSheetsApi();
  }

  async function failureOf(credentials: Record<string, unknown>): Promise<Error> {
    try {
      await init(credentials);
    } catch (error) {
      return error as Error;
    }

    throw new Error('Expected initializeSheetsApi to reject');
  }

  it('rejects a credential whose type is not service_account', async () => {
    const error = await failureOf({
      client_email: 'a@b.iam.gserviceaccount.com',
      private_key: PRIVATE_KEY_MARKER,
      type: 'authorized_user',
    });

    expect(error.message).to.include('service_account');
    expect(error.message).to.not.include(PRIVATE_KEY_MARKER);
  });

  it('rejects a service account without client_email', async () => {
    const error = await failureOf({
      private_key: PRIVATE_KEY_MARKER,
      type: 'service_account',
    });

    expect(error.message).to.include('client_email');
    expect(error.message).to.not.include(PRIVATE_KEY_MARKER);
  });

  it('rejects a service account without private_key', async () => {
    const error = await failureOf({
      client_email: 'a@b.iam.gserviceaccount.com',
      type: 'service_account',
    });

    expect(error.message).to.include('private_key');
  });

  it('builds the Sheets client on a JWT carrying the service account identity and scope', async () => {
    const api = await init({
      client_email: 'a@b.iam.gserviceaccount.com',
      private_key: validPem,
      type: 'service_account',
    });

    const auth = authOf(api);
    expect(auth).to.be.instanceOf(JWT);
    const jwt = auth as JWT;
    expect(jwt.email).to.equal('a@b.iam.gserviceaccount.com');
    expect(jwt.key).to.equal(validPem);
    expect(jwt.scopes).to.deep.equal([
      'https://www.googleapis.com/auth/spreadsheets',
    ]);
  });

  it('keeps the key id, projects and universe of the service account key', async () => {
    const api = await init({
      client_email: 'a@b.iam.gserviceaccount.com',
      private_key: validPem,
      private_key_id: 'key-id-1',
      project_id: 'project-1',
      quota_project_id: 'quota-project-1',
      type: 'service_account',
      universe_domain: 'example-universe.test',
    });

    const jwt = authOf(api) as JWT;
    expect(jwt.keyId).to.equal('key-id-1');
    expect(jwt.projectId).to.equal('project-1');
    expect(jwt.quotaProjectId).to.equal('quota-project-1');
    expect(jwt.universeDomain).to.equal('example-universe.test');
  });
});
