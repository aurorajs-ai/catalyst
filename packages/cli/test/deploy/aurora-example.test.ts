import { expect } from 'chai';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadConfig } from '../../src/deploy/domain/config.ts';
import { resolveDeployment } from '../../src/deploy/domain/deployment-resolver.ts';

const EXAMPLE_PATH = join(process.cwd(), 'aurora.example.yaml');
const OPENSSH_KEY_HEAD = '-----BEGIN OPENSSH PRIVATE KEY-----\n';

/** Removes the `# ` of the commented block that starts at `startLine`. */
function uncommentBlock(text: string, startLine: string): string {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.trim() === startLine);
  expect(start, `block "${startLine}" in aurora.example.yaml`).to.be.greaterThan(-1);

  for (let index = start; index < lines.length; index++) {
    const match = /^(\s*)# ?(.*)$/.exec(lines[index]);
    if (!match) {
      break;
    }

    lines[index] = `${match[1]}${match[2]}`;
  }

  return lines.join('\n');
}

describe('aurora.example.yaml', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'aurora-example-'));
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
  });

  function loadFrom(text: string) {
    const path = join(tempDir, 'aurora.yaml');
    writeFileSync(path, text, 'utf8');
    return loadConfig(path);
  }

  const io = {
    homeDir: '/home/dev',
    readKeyHead: () => OPENSSH_KEY_HEAD,
  };

  it('resolves to a coolify server once its commented blocks are enabled', () => {
    const shipped = readFileSync(EXAMPLE_PATH, 'utf8');
    // The first `# ssh:` is the global block, the second one the prod override's.
    const text = uncommentBlock(
      uncommentBlock(uncommentBlock(shipped, '# deployment:'), '# ssh:'),
      '# ssh:',
    );

    const config = loadFrom(
      text.replace('# redis: true', 'redis: true'),
    );
    const result = resolveDeployment(config, ['dev', 'prod'], io);

    expect(config.deployment?.dns?.provider).to.equal('ionos');
    expect(result.servers[0].environments[0].back.redis).to.equal(true);
  });

  it('documents the commented runner declaration, off by default', () => {
    const shipped = readFileSync(EXAMPLE_PATH, 'utf8');
    const text = uncommentBlock(
      uncommentBlock(uncommentBlock(shipped, '# deployment:'), '# ssh:'),
      '# ssh:',
    );
    const environments = (source: string) =>
      resolveDeployment(loadFrom(source), ['dev', 'prod'], io).servers.flatMap(
        (server) => server.environments,
      );

    expect(environments(text).map((env) => env.runner)).to.deep.equal([false, false]);
    expect(text).to.include('# runner: true');

    const enabled = environments(text.replace('# runner: true', 'runner: true'));

    expect(enabled.find((env) => env.name === 'prod')?.runner).to.equal(true);
    expect(enabled.find((env) => env.name === 'dev')?.runner).to.equal(false);
  });

  it('resolves its commented backups blocks once they are enabled', () => {
    const shipped = readFileSync(EXAMPLE_PATH, 'utf8');
    const text = uncommentBlock(
      uncommentBlock(uncommentBlock(shipped, '# deployment:'), '# ssh:'),
      '# backups:',
    );

    const result = resolveDeployment(loadFrom(text), ['dev'], io);

    expect(result.backupDestination?.type).to.equal('sftp');
    expect(result.servers[0].environments[0].backups).to.deep.equal({
      contents: 'db+files',
      retentionDays: 30,
      schedule: '*-*-* 03:00:00',
    });
  });
});
