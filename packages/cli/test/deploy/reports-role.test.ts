import { expect } from 'chai';
import { createHash, createHmac, pbkdf2Sync } from 'node:crypto';

import {
  buildApplyScript,
  buildReadStateScript,
  buildReportsRoleArgv,
  buildScramVerifier,
  parseApplyResult,
  parseRoleState,
  passwordMatches,
  readReportsRoleDeclaration,
} from '../../src/deploy/domain/reports-role.js';

const FILE = 'backend/.env.prod.enc';
const MAIN = { port: '5432', schema: 'prod_db' };
const PASSWORD = String.raw`p'a\ss$catalyst$word`;

function scram(password: string, iterations = 4096, salt = Buffer.from('0123456789abcdef')): string {
  const salted = pbkdf2Sync(password, salt, iterations, 32, 'sha256');
  const clientKey = createHmac('sha256', salted).update('Client Key').digest();
  const serverKey = createHmac('sha256', salted).update('Server Key').digest();
  const storedKey = createHash('sha256').update(clientKey).digest();

  return `SCRAM-SHA-256$${iterations}:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

const declare = (extra: Record<string, string>) =>
  readReportsRoleDeclaration({
    decrypted: { REPORTS_DATABASE_PASSWORD: 'secret', REPORTS_DATABASE_USER: 'reports_ro', ...extra },
    file: FILE,
    main: MAIN,
    mainUser: 'aurora',
  });

const VERIFIER = scram('verifier-fixture');

describe('reports-role', () => {
describe('readReportsRoleDeclaration', () => {
  it('returns undefined when neither variable is declared', () => {
    expect(readReportsRoleDeclaration({ decrypted: { OTHER: 'x' }, file: FILE, main: MAIN, mainUser: 'aurora' })).to.equal(undefined);
  });

  it('returns the pair when both are declared', () => {
    const declared = readReportsRoleDeclaration({
      decrypted: { REPORTS_DATABASE_PASSWORD: 'secret', REPORTS_DATABASE_USER: 'reports_ro' },
      file: FILE,
      main: MAIN,
        mainUser: 'aurora',
    });

    expect(declared).to.deep.equal({ password: 'secret', user: 'reports_ro' });
  });

  it('fails naming the missing variable when only the user is declared, without any value', () => {
    expect(() =>
      readReportsRoleDeclaration({ decrypted: { REPORTS_DATABASE_USER: 'reports_ro' }, file: FILE, main: MAIN, mainUser: 'aurora' }),
    ).to.throw(/REPORTS_DATABASE_PASSWORD/);
  });

  it('fails naming the missing variable when only the password is declared, never echoing it', () => {
    let message = '';
    try {
      readReportsRoleDeclaration({ decrypted: { REPORTS_DATABASE_PASSWORD: 'TOP-SECRET' }, file: FILE, main: MAIN, mainUser: 'aurora' });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).to.match(/REPORTS_DATABASE_USER/);
    expect(message).to.not.include('TOP-SECRET');
  });

  it('treats an empty value as not declared', () => {
    expect(() =>
      readReportsRoleDeclaration({
        decrypted: { REPORTS_DATABASE_PASSWORD: '', REPORTS_DATABASE_USER: 'reports_ro' },
        file: FILE,
        main: MAIN,
        mainUser: 'aurora',
      }),
    ).to.throw(/REPORTS_DATABASE_PASSWORD/);
    expect(
      readReportsRoleDeclaration({
        decrypted: { REPORTS_DATABASE_PASSWORD: '', REPORTS_DATABASE_USER: '' },
        file: FILE,
        main: MAIN,
        mainUser: 'aurora',
      }),
    ).to.equal(undefined);
  });

  it('fails when the role is the main database user', () => {
    expect(() =>
      readReportsRoleDeclaration({
        decrypted: { REPORTS_DATABASE_PASSWORD: 'secret', REPORTS_DATABASE_USER: 'aurora' },
        file: FILE,
        main: MAIN,
        mainUser: 'aurora',
      }),
    ).to.throw(/main database user/);
  });

  it('fails on a role name that is not a safe identifier', () => {
    expect(() =>
      readReportsRoleDeclaration({
        decrypted: { REPORTS_DATABASE_PASSWORD: 'secret', REPORTS_DATABASE_USER: 'x"; DROP ROLE y; --' },
        file: FILE,
        main: MAIN,
        mainUser: 'aurora',
      }),
    ).to.throw(/REPORTS_DATABASE_USER/);
  });

  it('fails on a password with non-ASCII or control characters, which PostgreSQL would normalise (SASLprep)', () => {
    expect(() =>
      readReportsRoleDeclaration({
        decrypted: { REPORTS_DATABASE_PASSWORD: 'cl\u00E9', REPORTS_DATABASE_USER: 'reports_ro' },
        file: FILE,
        main: MAIN,
        mainUser: 'aurora',
      }),
    ).to.throw(/REPORTS_DATABASE_PASSWORD/);
  });
});

describe('readReportsRoleDeclaration, other database', () => {
  it('fails on any declared REPORTS_DATABASE_HOST, since provision derives the host from its own resource', () => {
    expect(() => declare({ REPORTS_DATABASE_HOST: 'any-host' })).to.throw(
      /REPORTS_DATABASE_HOST must not be declared[\s\S]*derives[\s\S]*by hand[\s\S]*REPORTS_DATABASE_USER/,
    );
    expect(() => declare({ REPORTS_DATABASE_HOST: 'any-host' })).to.not.throw(/any-host/);
  });

  for (const [key, other] of [
    ['REPORTS_DATABASE_PORT', '6543'],
    ['REPORTS_DATABASE_SCHEMA', 'other_db'],
  ]) {
    it(`fails when ${key} names another database, saying the role must be created there by hand`, () => {
      expect(() => declare({ [key]: other })).to.throw(new RegExp(`${key}[\\s\\S]*by hand`));
    });
  }

  it('passes when the values equal the main connection, or are absent', () => {
    expect(declare({})).to.deep.equal({ password: 'secret', user: 'reports_ro' });
    expect(
      declare({ REPORTS_DATABASE_PORT: '5432', REPORTS_DATABASE_SCHEMA: 'prod_db' }),
    ).to.deep.equal({ password: 'secret', user: 'reports_ro' });
  });

  it('treats an empty host as absent', () => {
    expect(declare({ REPORTS_DATABASE_HOST: '' })).to.not.equal(undefined);
  });
});

describe('buildReportsRoleArgv', () => {
  it('is constants plus validated identifiers, with no password', () => {
    const argv = buildReportsRoleArgv({ container: 'abc123', database: 'prod_db', user: 'prod_user' });

    expect(argv).to.deep.equal([
      'docker', 'exec', '-i', 'abc123', 'psql', '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1',
      '--username=prod_user', '--dbname=prod_db',
    ]);
  });

  it('accepts a container uuid that starts with a digit, as Coolify generates them', () => {
    const argv = buildReportsRoleArgv({ container: '6tx3icwtwmktyo8tyvf4uuvv', database: 'prod_db', user: 'prod_user' });

    expect(argv[3]).to.equal('6tx3icwtwmktyo8tyvf4uuvv');
  });

  it('rejects a user or database that starts with a digit', () => {
    expect(() => buildReportsRoleArgv({ container: 'a', database: '6db', user: 'u' })).to.throw();
    expect(() => buildReportsRoleArgv({ container: 'a', database: 'd', user: '6u' })).to.throw();
  });

  it('rejects an unsafe container, user or database', () => {
    expect(() => buildReportsRoleArgv({ container: 'a b', database: 'd', user: 'u' })).to.throw();
    expect(() => buildReportsRoleArgv({ container: 'a', database: 'd; x', user: 'u' })).to.throw();
    expect(() => buildReportsRoleArgv({ container: 'a', database: 'd', user: '$(id)' })).to.throw();
  });
});

describe('buildReadStateScript / parseRoleState', () => {
  it('reads only the verifier of the role, with no password', () => {
    const script = buildReadStateScript('reports_ro');

    expect(script).to.include('pg_authid');
    expect(script).to.include("'reports_ro'");
  });

  it('parses a missing role', () => {
    expect(parseRoleState('REPORTS_ROLE_STATE=missing\n')).to.deep.equal({ exists: false });
  });

  it('parses an existing role with and without a verifier', () => {
    expect(parseRoleState('REPORTS_ROLE_STATE=present\nREPORTS_ROLE_VERIFIER=SCRAM-SHA-256$4096:a$b:c\n')).to.deep.equal({
      exists: true,
      verifier: 'SCRAM-SHA-256$4096:a$b:c',
    });
    expect(parseRoleState('REPORTS_ROLE_STATE=present\nREPORTS_ROLE_VERIFIER=\n')).to.deep.equal({
      exists: true,
      verifier: undefined,
    });
  });

  it('fails without the marker, whatever else was printed', () => {
    expect(() => parseRoleState('psql: error: connection failed\n')).to.throw(/state/);
    expect(() => parseRoleState('')).to.throw(/state/);
  });
});

describe('passwordMatches', () => {
  it('accepts the SCRAM verifier of the same password and rejects another', () => {
    expect(passwordMatches(scram(PASSWORD), PASSWORD, 'reports_ro')).to.equal(true);
    expect(passwordMatches(scram('other'), PASSWORD, 'reports_ro')).to.equal(false);
  });

  it('accepts the md5 verifier of the same password and role', () => {
    const md5 = `md5${createHash('md5').update(`${PASSWORD}reports_ro`).digest('hex')}`;

    expect(passwordMatches(md5, PASSWORD, 'reports_ro')).to.equal(true);
    expect(passwordMatches(md5, PASSWORD, 'someone_else')).to.equal(false);
  });

  it('rejects a missing or unknown verifier', () => {
    expect(passwordMatches(undefined, PASSWORD, 'reports_ro')).to.equal(false);
    expect(passwordMatches('plain', PASSWORD, 'reports_ro')).to.equal(false);
    expect(passwordMatches('SCRAM-SHA-256$bad', PASSWORD, 'reports_ro')).to.equal(false);
  });
});

describe('buildApplyScript', () => {
  const base = { database: 'prod_db', mainUser: 'prod_user', role: 'reports_ro' };

  it('grants exactly the read-only privileges and nothing else', () => {
    const script = buildApplyScript({ ...base, verifier: VERIFIER });

    expect(script).to.include('LOGIN');
    expect(script).to.include('GRANT CONNECT ON DATABASE');
    expect(script).to.include('GRANT USAGE ON SCHEMA public');
    expect(script).to.include('GRANT SELECT ON ALL TABLES IN SCHEMA public');
    expect(script).to.include('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT SELECT ON TABLES TO %I');
    expect(script).to.include("'prod_user'");
    expect(script).to.not.match(/GRANT\s+(INSERT|UPDATE|DELETE|ALL PRIVILEGES|TRUNCATE)/i);
    expect(script).to.not.match(/GRANT\s+%I\s+TO/i);
    expect(script).to.not.match(/SUPERUSER|CREATEDB|CREATEROLE/);
  });

  it('prints the marker as the last statement', () => {
    const script = buildApplyScript({ ...base, verifier: VERIFIER }).trimEnd();

    expect(script.split('\n').at(-1)).to.equal("SELECT 'REPORTS_ROLE=' || current_setting('catalyst.reports_result');");
  });

  it('never contains the plaintext password, only the verifier, set before the DO body', () => {
    const plain = 'Distinct-Plaintext-Value-7731';
    const verifier = buildScramVerifier(plain);
    const script = buildApplyScript({ ...base, verifier });

    expect(script).to.not.include(plain);
    expect(script.split(verifier)).to.have.length(2);
    expect(script.indexOf(verifier)).to.be.lessThan(script.indexOf('DO $catalyst$'));
    expect(script).to.include(String.raw`\gset`);
  });

  it('carries no verifier when the password is already right', () => {
    const script = buildApplyScript({ ...base });

    expect(script).to.not.include('SCRAM-SHA-256');
    expect(script).to.not.include("set_config('catalyst.reports_verifier'");
  });
});

describe('buildScramVerifier', () => {
  it('is a well-formed SCRAM-SHA-256 verifier that the same derivation confirms (StoredKey and ServerKey)', () => {
    const salt = Buffer.from('fedcba9876543210');
    const verifier = buildScramVerifier(PASSWORD, salt);
    const match = /^SCRAM-SHA-256\$4096:([^$:]+)\$([^$:]+):([^$:]+)$/.exec(verifier);

    expect(match).to.not.equal(null);
    expect(Buffer.from(match![1], 'base64').equals(salt)).to.equal(true);
    expect(verifier).to.equal(scram(PASSWORD, 4096, salt));
    expect(passwordMatches(verifier, PASSWORD, 'reports_ro')).to.equal(true);
    expect(passwordMatches(verifier, `${PASSWORD}x`, 'reports_ro')).to.equal(false);
    expect(verifier).to.not.include(PASSWORD);
  });

  it('uses a fresh random salt each time', () => {
    expect(buildScramVerifier('same')).to.not.equal(buildScramVerifier('same'));
  });
});

describe('parseApplyResult', () => {
  it('reads the marker', () => {
    expect(parseApplyResult('REPORTS_ROLE=created\n')).to.equal('created');
    expect(parseApplyResult('noise\nREPORTS_ROLE=aligned\n')).to.equal('aligned');
    expect(parseApplyResult('REPORTS_ROLE=unchanged')).to.equal('unchanged');
  });

  it('fails without a known marker', () => {
    expect(() => parseApplyResult('')).to.throw(/marker/);
    expect(() => parseApplyResult('REPORTS_ROLE=banana')).to.throw(/marker/);
  });
});
});
