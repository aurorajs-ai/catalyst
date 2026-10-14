import { expect } from 'chai';

import type {
  AuroraConfig,
  EnvironmentConfig,
  ServerConfig,
} from '../../src/deploy/domain/config.js';

import {
  type DeploymentResolverIo,
  type ResolvedDeployment,
  resolveDeployment,
} from '../../src/deploy/domain/deployment-resolver.js';

const OPENSSH_HEADER = '-----BEGIN OPENSSH PRIVATE KEY-----\n';
const PUTTY_HEADER = 'PuTTY-User-Key-File-3: ssh-ed25519\n';
const KEY = '/home/dev/.ssh/project.pem';

function makeIo(files: Record<string, string> = {}): DeploymentResolverIo {
  return {
    homeDir: '/home/dev',
    readKeyHead: (path) => files[path],
  };
}

function makeServer(overrides: Partial<ServerConfig> = {}): ServerConfig {
  return {
    host: '203.0.113.10',
    plan: '',
    ssh: { privateKey: KEY, user: 'root' },
    ...overrides,
  };
}

function validCoolifyDeployment(): NonNullable<AuroraConfig['deployment']> {
  return {
    coolify: {
      admin: { email: 'ops@example.com', username: 'admin' },
      version: '4.4.6',
    },
    host: { automaticReboot: '04:00', dockerAddressPool: '172.30.0.0/16' },
    provider: 'coolify',
  };
}

function makeConfig(
  options: {
    deployment?: AuroraConfig['deployment'];
    envs?: Record<string, ServerConfig>;
    server?: ServerConfig;
  } = {},
): AuroraConfig {
  const server = options.server ?? makeServer();
  const environments = new Map<string, EnvironmentConfig>();
  for (const [name, envServer] of Object.entries(
    options.envs ?? { prod: server },
  )) {
    environments.set(name, { server: envServer, source: 'main' });
  }

  return {
    deployment: options.deployment ?? validCoolifyDeployment(),
    environments,
    project: { name: 'p', repo: 'o/p' },
    server,
  };
}

function errorOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('expected the action to throw');
}

function coolifyServers(result: ResolvedDeployment) {
  if (result.provider !== 'coolify') {
    throw new Error('expected the coolify provider');
  }

  return result.servers;
}

describe('resolveDeployment', () => {
  const io = makeIo({ [KEY]: OPENSSH_HEADER });

  describe('provider', () => {
    it('names the key and both accepted values when the provider is missing', () => {
      const message = errorOf(() =>
        resolveDeployment(makeConfig({ deployment: {} }), ['prod'], io),
      );

      expect(message).to.include('deployment.provider');
      expect(message).to.include('plesk');
      expect(message).to.include('coolify');
    });

    it('fails when the whole deployment section is missing', () => {
      const config = makeConfig();
      delete config.deployment;

      expect(errorOf(() => resolveDeployment(config, ['prod'], io))).to.include(
        'deployment.provider',
      );
    });

    it('lists the accepted values and the offending value for an unknown provider', () => {
      const message = errorOf(() =>
        resolveDeployment(
          makeConfig({ deployment: { provider: 'azure' } }),
          ['prod'],
          io,
        ),
      );

      expect(message).to.include('azure');
      expect(message).to.include('plesk');
      expect(message).to.include('coolify');
    });

    it('resolves plesk without validating any Coolify key', () => {
      const result = resolveDeployment(
        makeConfig({ deployment: { provider: 'plesk' } }),
        ['prod'],
        io,
      );

      expect(result).to.deep.equal({ provider: 'plesk' });
    });
  });

  describe('coolify declarations', () => {
    it('reports every missing declaration in one error', () => {
      const deployment = validCoolifyDeployment();
      delete deployment.coolify!.version;
      delete deployment.coolify!.admin;
      delete deployment.host;
      const server = makeServer({ host: '', ssh: undefined });

      const message = errorOf(() =>
        resolveDeployment(makeConfig({ deployment, server }), ['prod'], io),
      );

      for (const key of [
        'deployment.coolify.version',
        'deployment.coolify.admin.username',
        'deployment.coolify.admin.email',
        'deployment.host.automatic_reboot',
        'deployment.host.docker_address_pool',
        'server.host',
        'server.ssh.user',
        'server.ssh.private_key',
      ]) {
        expect(message, key).to.include(key);
      }
    });

    it('names the environment override path when the override lacks ssh', () => {
      const server = makeServer();
      const override = makeServer({ host: '198.51.100.7', ssh: undefined });

      const message = errorOf(() =>
        resolveDeployment(
          makeConfig({ envs: { prod: override }, server }),
          ['prod'],
          io,
        ),
      );

      expect(message).to.include('environments.prod.server.ssh.user');
      expect(message).to.include('environments.prod.server.ssh.private_key');
    });

    it('rejects latest and states that an exact version is required', () => {
      const deployment = validCoolifyDeployment();
      deployment.coolify!.version = 'latest';

      const message = errorOf(() =>
        resolveDeployment(makeConfig({ deployment }), ['prod'], io),
      );

      expect(message).to.include('deployment.coolify.version');
      expect(message).to.include('exact version');
    });

    it('accepts false as the automatic reboot declaration', () => {
      const deployment = validCoolifyDeployment();
      deployment.host!.automaticReboot = false;

      const servers = coolifyServers(
        resolveDeployment(makeConfig({ deployment }), ['prod'], io),
      );

      expect(servers[0].automaticReboot).to.equal(false);
    });

    for (const bad of ['4am', '24:00', '04:60', 'true']) {
      it(`rejects automatic_reboot "${bad}"`, () => {
        const deployment = validCoolifyDeployment();
        deployment.host!.automaticReboot = bad;

        const message = errorOf(() =>
          resolveDeployment(makeConfig({ deployment }), ['prod'], io),
        );

        expect(message).to.include('deployment.host.automatic_reboot');
        expect(message).to.include('HH:MM');
      });
    }

    for (const bad of ['172.30.0.0', '172.30.0.0/33', '300.1.0.0/16', 'pool']) {
      it(`rejects docker_address_pool "${bad}"`, () => {
        const deployment = validCoolifyDeployment();
        deployment.host!.dockerAddressPool = bad;

        const message = errorOf(() =>
          resolveDeployment(makeConfig({ deployment }), ['prod'], io),
        );

        expect(message).to.include('deployment.host.docker_address_pool');
        expect(message).to.include('CIDR');
      });
    }
  });

  describe('values that reach ssh, scp and the playbook', () => {
    for (const bad of ['-oProxyCommand=id', '-l', 'Root', 'ops user', 'ops;id', '', '1ops']) {
      it(`rejects ssh.user "${bad}"`, () => {
        const server = makeServer({ ssh: { privateKey: KEY, user: bad } });

        const message = errorOf(() =>
          resolveDeployment(makeConfig({ server }), ['prod'], io),
        );

        expect(message).to.include('server.ssh.user');
      });
    }

    for (const good of ['root', 'ops', 'deploy-user', '_svc', 'azure.user']) {
      it(`accepts ssh.user "${good}"`, () => {
        const server = makeServer({ ssh: { privateKey: KEY, user: good } });

        expect(() => resolveDeployment(makeConfig({ server }), ['prod'], io)).to.not.throw();
      });
    }

    for (const bad of ['-oProxyCommand=id', '-host', 'a b', 'host;id', 'host$(id)', "h'ost"]) {
      it(`rejects server.host "${bad}"`, () => {
        const server = makeServer({ host: bad });

        const message = errorOf(() =>
          resolveDeployment(makeConfig({ server }), ['prod'], io),
        );

        expect(message).to.include('server.host');
      });
    }

    for (const good of ['203.0.113.10', 'srv-1.example.com', 'localhost', '2001:db8::1']) {
      it(`accepts server.host "${good}"`, () => {
        const server = makeServer({ host: good });

        expect(() => resolveDeployment(makeConfig({ server }), ['prod'], io)).to.not.throw();
      });
    }

    for (const bad of ['{{ lookup() }}', 'ad min', "adm'in", 'adm"in', 'adm;in', 'adm\nin']) {
      it(`rejects admin.username ${JSON.stringify(bad)}`, () => {
        const deployment = validCoolifyDeployment();
        deployment.coolify!.admin!.username = bad;

        const message = errorOf(() =>
          resolveDeployment(makeConfig({ deployment }), ['prod'], io),
        );

        expect(message).to.include('deployment.coolify.admin.username');
      });
    }

    for (const bad of ['{{x}}@example.com', 'a{b@example.com', "o'ps@example.com", 'o"ps@example.com', 'o`ps@example.com', 'ops@exa}mple.com', 'ops\n@example.com']) {
      it(`rejects admin.email ${JSON.stringify(bad)} for template and quote characters`, () => {
        const deployment = validCoolifyDeployment();
        deployment.coolify!.admin!.email = bad;

        const message = errorOf(() =>
          resolveDeployment(makeConfig({ deployment }), ['prod'], io),
        );

        expect(message).to.include('deployment.coolify.admin.email');
      });
    }
  });

  describe('malformed declarations', () => {
    for (const bad of ['admin', 'ops@', '@example.com', 'ops@example', 'a@b@example.com', 'ops @example.com']) {
      it(`rejects admin.email "${bad}"`, () => {
        const deployment = validCoolifyDeployment();
        deployment.coolify!.admin!.email = bad;

        const message = errorOf(() =>
          resolveDeployment(makeConfig({ deployment }), ['prod'], io),
        );

        expect(message).to.include('deployment.coolify.admin.email');
        expect(message).to.include(bad);
      });
    }

    for (const bad of [0, 65_536, -1, 22.5, Number.NaN]) {
      it(`rejects ssh.port ${bad} naming the key`, () => {
        const server = makeServer({
          ssh: { port: bad, privateKey: KEY, user: 'root' },
        });

        const message = errorOf(() =>
          resolveDeployment(makeConfig({ server }), ['prod'], io),
        );

        expect(message).to.include('server.ssh.port');
        expect(message).to.include('1-65535');
      });
    }

    it('rejects a malformed ssh.port of an environment override, naming its path', () => {
      const server = makeServer();
      const override = makeServer({
        ssh: { port: 70_000, privateKey: KEY, user: 'root' },
      });

      const message = errorOf(() =>
        resolveDeployment(makeConfig({ envs: { prod: override }, server }), ['prod'], io),
      );

      expect(message).to.include('environments.prod.server.ssh.port');
    });

    it('collects malformed values with the other errors in one message', () => {
      const deployment = validCoolifyDeployment();
      deployment.coolify!.admin!.email = 'nope';
      deployment.coolify!.version = 'latest';
      const server = makeServer({ ssh: { port: 0, privateKey: KEY, user: 'root' } });

      const message = errorOf(() =>
        resolveDeployment(makeConfig({ deployment, server }), ['prod'], io),
      );

      expect(message).to.include('deployment.coolify.admin.email');
      expect(message).to.include('deployment.coolify.version');
      expect(message).to.include('server.ssh.port');
    });
  });

  describe('server targets', () => {
    it('builds a target from the declarations, defaulting only ssh.port to 22', () => {
      const result = resolveDeployment(makeConfig(), ['prod'], io);

      expect(result).to.deep.equal({
        provider: 'coolify',
        servers: [
          {
            admin: { email: 'ops@example.com', username: 'admin' },
            automaticReboot: '04:00',
            coolifyVersion: '4.4.6',
            dockerAddressPool: '172.30.0.0/16',
            host: '203.0.113.10',
            port: 22,
            privateKeyPath: KEY,
            user: 'root',
          },
        ],
      });
    });

    it('keeps a declared ssh.port', () => {
      const server = makeServer({
        ssh: { port: 2222, privateKey: KEY, user: 'root' },
      });

      const servers = coolifyServers(
        resolveDeployment(makeConfig({ server }), ['prod'], io),
      );

      expect(servers[0].port).to.equal(2222);
    });

    it('expands ~ in the private key path using the home directory', () => {
      const server = makeServer({
        ssh: { privateKey: '~/.ssh/project.pem', user: 'root' },
      });

      const servers = coolifyServers(
        resolveDeployment(makeConfig({ server }), ['prod'], io),
      );

      expect(servers[0].privateKeyPath).to.equal(KEY);
    });

    it('de-duplicates environments that share host and port', () => {
      const server = makeServer();

      const servers = coolifyServers(
        resolveDeployment(
          makeConfig({ envs: { dev: server, qa: server }, server }),
          ['dev', 'qa'],
          io,
        ),
      );

      expect(servers).to.have.length(1);
    });

    it('keeps one target per distinct host:port', () => {
      const server = makeServer();
      const otherHost = makeServer({ host: '198.51.100.7' });
      const otherPort = makeServer({
        ssh: { port: 2222, privateKey: KEY, user: 'root' },
      });

      const servers = coolifyServers(
        resolveDeployment(
          makeConfig({
            envs: { dev: server, prod: otherHost, qa: otherPort },
            server,
          }),
          ['dev', 'prod', 'qa'],
          io,
        ),
      );

      expect(servers).to.have.length(3);
    });

    it('only validates the servers of the selected environments', () => {
      const server = makeServer();
      const broken = makeServer({ host: '198.51.100.7', ssh: undefined });

      const servers = coolifyServers(
        resolveDeployment(
          makeConfig({ envs: { dev: server, prod: broken }, server }),
          ['dev'],
          io,
        ),
      );

      expect(servers).to.have.length(1);
    });
  });

  describe('private key', () => {
    it('rejects a PuTTY key with the puttygen conversion command', () => {
      const ppk = '/home/dev/.ssh/project.ppk';
      const server = makeServer({ ssh: { privateKey: ppk, user: 'root' } });

      const message = errorOf(() =>
        resolveDeployment(
          makeConfig({ server }),
          ['prod'],
          makeIo({ [ppk]: PUTTY_HEADER }),
        ),
      );

      expect(message).to.include(
        'puttygen /home/dev/.ssh/project.ppk -O private-openssh -o /home/dev/.ssh/project.pem',
      );
    });

    it('detects PuTTY by header, not by extension', () => {
      const message = errorOf(() =>
        resolveDeployment(
          makeConfig(),
          ['prod'],
          makeIo({ [KEY]: PUTTY_HEADER }),
        ),
      );

      expect(message).to.include('puttygen');
    });

    it('reports a missing key file with its path', () => {
      const message = errorOf(() =>
        resolveDeployment(makeConfig(), ['prod'], makeIo()),
      );

      expect(message).to.include(KEY);
      expect(message).to.include('not found');
    });
  });
});
