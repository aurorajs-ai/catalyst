import { expect } from 'chai';

import {
  assertRevoked,
  buildAppsFileRead,
  buildAppsFileWrite,
  buildDeployTokenCommand,
  buildDeployTokenCountCommand,
  buildRevokeCommand,
  buildSessionTokenCommand,
  buildTokenFileCheck,
  parseDeployTokenCount,
  parseSessionToken,
  readDeployTokenResult,
} from '../../src/deploy/domain/coolify-token.ts';

const TOKEN = '42|AbCdEf0123456789AbCdEf0123456789AbCdEf0123456789';
const SESSION_NAME = 'catalyst-provision-a1b2c3d4';

function errorOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('expected the action to throw');
}

function phpOf(argv: string[]): string {
  return argv.at(-1)!;
}

describe('coolify tokens', () => {
  describe('buildSessionTokenCommand', () => {
    const argv = buildSessionTokenCommand(SESSION_NAME, ['root']);

    it('runs tinker in the coolify container, with the PHP as one argument', () => {
      expect(argv.slice(0, 6)).to.deep.equal([
        'docker',
        'exec',
        'coolify',
        'php',
        'artisan',
        'tinker',
      ]);
      expect(argv[6]).to.equal('--execute');
    });

    it('sets team 0, issues a root-ability token by name and prints only the TOKEN= line', () => {
      const php = phpOf(argv);

      expect(php).to.include(String.raw`session(["currentTeam" => App\Models\Team::find(0)])`);
      expect(php).to.include(`createToken("${SESSION_NAME}", ["root"])`);
      expect(php).to.include('echo "TOKEN=".$t->plainTextToken.PHP_EOL;');
    });

    it('rejects a name that could break out of the PHP string', () => {
      expect(() => buildSessionTokenCommand('x"); system("id', ['root'])).to.throw('name');
    });

    it('issues exactly the abilities it is given, in order', () => {
      const php = phpOf(buildSessionTokenCommand(SESSION_NAME, ['deploy', 'write', 'read']));

      expect(php).to.include(`createToken("${SESSION_NAME}", ["deploy","write","read"])`);
      expect(php).to.not.include('root');
    });

    it('rejects an ability outside deploy, write, read and root', () => {
      for (const ability of ['admin', 'read:sensitive', '*', 'deploy"]); system("id', '']) {
        expect(() => buildSessionTokenCommand(SESSION_NAME, ['read', ability as never]), ability).to.throw('ability');
      }
    });

    it('rejects an empty list of abilities', () => {
      expect(() => buildSessionTokenCommand(SESSION_NAME, [])).to.throw('ability');
    });
  });

  describe('parseSessionToken', () => {
    it('reads the plain token from the last TOKEN= line', () => {
      expect(parseSessionToken(`noise\nTOKEN=${TOKEN}\n`)).to.deep.equal({
        id: '42',
        token: TOKEN,
      });
    });

    it('fails when the marker is missing, as tinker exits 0 even when the PHP throws', () => {
      const message = errorOf(() =>
        parseSessionToken(String.raw`Illuminate\Database\QueryException: SQLSTATE[23502] not-null violation`),
      );

      expect(message).to.include('QueryException');
    });

    it('removes any token from the remote output it reports', () => {
      const message = errorOf(() => parseSessionToken(`oops ${TOKEN} leaked\nTOKEN=broken`));

      expect(message).to.not.include('AbCdEf0123456789');
    });

    it('does not accept the marker anywhere but the last line', () => {
      expect(() => parseSessionToken(`TOKEN=${TOKEN}\nException: late failure`)).to.throw();
    });
  });

  describe('revocation', () => {
    it('deletes the token row by id', () => {
      expect(phpOf(buildRevokeCommand('42'))).to.equal(
        String.raw`echo App\Models\User::find(0)->tokens()->where("id", 42)->delete();`,
      );
    });

    it('rejects an id that is not numeric', () => {
      expect(() => buildRevokeCommand('4 or 1=1')).to.throw('id');
    });

    it('accepts only a deleted-row count of 1', () => {
      expect(() => assertRevoked('1\n')).to.not.throw();
      expect(() => assertRevoked('0\n')).to.throw('revoke');
      expect(() => assertRevoked('Exception')).to.throw('revoke');
    });
  });

  describe('deploy token', () => {
    const argv = buildDeployTokenCommand('alpha.prod');
    const script = phpOf(argv);

    it('is one server-side pipe: tinker, then sed, then install of /dev/stdin at 0400', () => {
      expect(argv.slice(0, 2)).to.deep.equal(['sh', '-c']);
      expect(script).to.include('docker exec coolify php artisan tinker --execute');
      expect(script).to.include("| sed -n 's/^TOKEN=//p' |");
      expect(script).to.include(
        'install -m 0400 -o catalyst-deploy -g catalyst-deploy /dev/stdin /var/lib/catalyst-deploy/alpha.prod.token.tmp',
      );
    });

    it('renames the temp file over the token, and prints the marker only after the rename succeeded', () => {
      // uutils `install` (Ubuntu 26.04) fails on an existing destination: install onto a new
      // file, then an atomic `mv -f`, so the deploy script never sees a missing token file.
      const dir = '/var/lib/catalyst-deploy';

      expect(script.startsWith(`rm -f ${dir}/alpha.prod.token.tmp; docker exec`)).to.equal(true);
      expect(script.endsWith(
        `${dir}/alpha.prod.token.tmp && mv -f ${dir}/alpha.prod.token.tmp ${dir}/alpha.prod.token && test -s ${dir}/alpha.prod.token && echo CATALYST_OK`,
      )).to.equal(true);
    });

    it('revokes the older tokens of that name, then issues deploy and read', () => {
      expect(script).to.include('->where("name", "catalyst-deploy-alpha.prod")->delete()');
      expect(script).to.include('createToken("catalyst-deploy-alpha.prod", ["deploy","read"])');
    });

    it('returns no token: its only stdout is the marker', () => {
      expect(script).to.not.include('echo $t');
      expect(readDeployTokenResult('CATALYST_OK\n')).to.equal(true);
      expect(readDeployTokenResult('')).to.equal(false);
      expect(readDeployTokenResult(`${TOKEN}\n`)).to.equal(false);
    });

    it('puts no token in any argument', () => {
      expect(argv.join(' ')).to.not.match(/\d+\|[A-Za-z0-9]{20,}/);
    });

    it('rejects an identity that is not two safe names joined by one dot', () => {
      for (const bad of ['alpha.prod; id', 'Alpha.prod', 'prod', 'alpha.prod.extra', 'alpha..prod', '.prod', 'alpha.']) {
        expect(() => buildDeployTokenCommand(bad), bad).to.throw('identity');
      }
    });

    it('keeps two projects with the same environment name apart: files and Coolify token name differ', () => {
      const alpha = phpOf(buildDeployTokenCommand('alpha.prod'));
      const beta = phpOf(buildDeployTokenCommand('beta.prod'));

      expect(alpha).to.include('alpha.prod.token');
      expect(alpha).to.not.include('beta.prod');
      expect(beta).to.include('catalyst-deploy-beta.prod');
      expect(beta).to.not.include('alpha.prod');
      expect(buildAppsFileWrite('alpha.prod', { backend: 'a1', frontend: 'f1' }).argv[2]).to.not.include('beta');
      expect(buildAppsFileRead('beta.prod')[4]).to.equal('/var/lib/catalyst-deploy/beta.prod.apps');
    });

    it('counts the tokens of that name, and parses the count', () => {
      expect(phpOf(buildDeployTokenCountCommand('alpha.prod'))).to.equal(
        String.raw`echo App\Models\User::find(0)->tokens()->where("name", "catalyst-deploy-alpha.prod")->count();`,
      );
      expect(parseDeployTokenCount('2\n')).to.equal(2);
      expect(() => parseDeployTokenCount('Exception')).to.throw('count');
    });

    it('checks that the token file is non-empty', () => {
      expect(buildTokenFileCheck('alpha.prod')).to.deep.equal([
        'test',
        '-s',
        '/var/lib/catalyst-deploy/alpha.prod.token',
      ]);
    });
  });

  describe('apps file', () => {
    const UUIDS = { backend: 'bn6dpc0rtjvjnhq3cqndgimp', frontend: 'rlh0s2xpwkxmknmybgn1gjny' };

    it('is written from stdin at 0400 into a temp file, then renamed over the apps file', () => {
      const { argv, stdin } = buildAppsFileWrite('alpha.prod', UUIDS);
      const dir = '/var/lib/catalyst-deploy';

      expect(argv.slice(0, 2)).to.deep.equal(['sh', '-c']);
      expect(argv).to.have.length(3);
      expect(argv[2]).to.equal(
        `rm -f ${dir}/alpha.prod.apps.tmp && install -m 0400 -o catalyst-deploy -g catalyst-deploy /dev/stdin ${dir}/alpha.prod.apps.tmp && mv -f ${dir}/alpha.prod.apps.tmp ${dir}/alpha.prod.apps`,
      );
      expect(stdin).to.equal(`BACKEND_UUID=${UUIDS.backend}\nFRONTEND_UUID=${UUIDS.frontend}\n`);
    });

    it('validates the uuids before they are written', () => {
      expect(() => buildAppsFileWrite('alpha.prod', { ...UUIDS, backend: 'a b' })).to.throw('uuid');
      expect(() => buildAppsFileWrite('alpha.prod', { ...UUIDS, frontend: 'x\nBACKEND_UUID=y' })).to.throw(
        'uuid',
      );
    });

    it('reads the file through a fixed script with the path as an argument', () => {
      const argv = buildAppsFileRead('alpha.prod');

      expect(argv.slice(0, 2)).to.deep.equal(['sh', '-c']);
      expect(argv.slice(3)).to.deep.equal(['sh', '/var/lib/catalyst-deploy/alpha.prod.apps']);
    });

  });
});
