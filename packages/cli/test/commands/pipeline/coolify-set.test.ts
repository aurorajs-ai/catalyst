/* eslint-disable no-template-curly-in-string -- the templates hold ${...} expressions literally */
import { expect } from 'chai';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { parse } from 'yaml';

import { getPipelineTemplatesDir } from '../../../src/commands/pipeline/index.ts';

const SET = join(getPipelineTemplatesDir(), 'github', 'coolify');
const read = (file: string): string => readFileSync(join(SET, file), 'utf8');

interface Step {
  env?: Record<string, string>;
  name?: string;
  run?: string;
  uses?: string;
  with?: Record<string, string>;
}

interface Job {
  env?: Record<string, string>;
  if?: string;
  needs?: string[];
  permissions?: Record<string, string>;
  'runs-on': string;
  steps: Step[];
}

const workflow = parse(read('.github/workflows/deploy.yml')) as {
  concurrency?: { 'cancel-in-progress'?: boolean; group?: string };
  jobs: Record<string, Job>;
};

describe('github/coolify pipeline set', () => {
  describe('backend Dockerfile', () => {
    const dockerfile = read('backend/Dockerfile');

    it('pins both stages to the same digest-pinned base and PM2', () => {
      expect(dockerfile).to.match(/ARG NODE_IMAGE=node:26-bookworm-slim@sha256:[\da-f]{64}/);
      expect(dockerfile).to.contain('npm install -g pm2@7.0.4');
    });

    it('installs a pinned curl without recommended packages, and keeps /bin/sh', () => {
      expect(dockerfile).to.match(/ARG CURL_VERSION=\d/);
      expect(dockerfile).to.contain('apt-get install -y --no-install-recommends curl=${CURL_VERSION}');
      expect(dockerfile).to.not.match(/--no-install-recommends[^\n]*\bsh\b.*(rm|unlink)/);
    });

    it('runs as node with a node-owned logs directory', () => {
      expect(dockerfile).to.match(/mkdir -p [^\n]*logs/);
      expect(dockerfile).to.match(/chown node:node [^\n]*logs/);
      expect(dockerfile).to.contain('USER node');
    });

    it('writes the OAuth keys with umask 077 and removes the variables before exec', () => {
      expect(dockerfile).to.contain("'umask 077'");
      expect(dockerfile).to.contain("'unset OAUTH_PRIVATE_KEY OAUTH_PUBLIC_KEY'");
      expect(dockerfile).to.contain(`'exec "$@"'`);
      expect(dockerfile).to.contain('ENTRYPOINT ["/usr/local/bin/catalyst-entrypoint"]');
    });

    it('starts PM2 in the foreground', () => {
      expect(dockerfile).to.contain('CMD ["pm2-runtime", "start", "dist/src/main.js"]');
    });

    it('never copies a key or an environment file into the image', () => {
      const ignore = read('backend/Dockerfile.dockerignore');

      for (const pattern of ['**/.env', '**/.env.*', '**/.keys', '**/*.key', '**/node_modules']) {
        expect(ignore.split('\n')).to.include(pattern);
      }
    });

    it('keeps docs/manual in the image: the manual compiler reads the general chapters from it', () => {
      const lines = read('backend/Dockerfile.dockerignore').split('\n');

      expect(lines).to.include('docs/*');
      expect(lines).to.include('!docs/manual');
      expect(lines.indexOf('!docs/manual')).to.be.greaterThan(lines.indexOf('docs/*'));
      expect(lines).not.to.include('docs');
    });
  });

  describe('frontend Dockerfile', () => {
    const dockerfile = read('frontend/Dockerfile');

    it('builds with the configuration build argument and serves through a pinned nginx', () => {
      expect(dockerfile).to.contain('ARG CONFIGURATION=prod');
      expect(dockerfile).to.contain('--configuration=${CONFIGURATION}');
      expect(dockerfile).to.match(/FROM nginx:[\d.]+-alpine@sha256:[\da-f]{64}/);
      expect(dockerfile).to.contain('try_files $uri $uri/ /index.html');
    });

    it('serves .mjs as JavaScript, because a browser refuses a module worker of another type', () => {
      // nginx's mime.types has no .mjs entry; the pdf.js worker is loaded as a module worker.
      expect(dockerfile).to.match(/location ~\* \\\.mjs\$ \{[^}]*default_type text\/javascript;/);
    });
  });

  describe('deploy workflow', () => {
    const text = read('.github/workflows/deploy.yml');
    const halves = ['backend', 'frontend'].map((half) => ({
      build: workflow.jobs[`build-${half}`],
      deploy: workflow.jobs[`deploy-${half}`],
      half,
    }));
    const RUNS_ON =
      "${{ fromJSON(vars[format('{0}DEPLOY_RUNNER', needs.resolve.outputs.env_prefix)] || '\"ubuntu-latest\"') }}";

    it('triggers on the environment branches', () => {
      expect(text).to.contain('environments/**');
    });

    it('has the resolve and changes jobs and a build job and a deploy job per half, and no other', () => {
      expect(Object.keys(workflow.jobs).sort()).to.deep.equal([
        'build-backend',
        'build-frontend',
        'changes',
        'deploy-backend',
        'deploy-frontend',
        'resolve',
      ]);
    });

    for (const { build, deploy, half } of halves) {
      describe(`build-${half}`, () => {
        it('runs on a hosted runner, only for a changed half', () => {
          expect(build['runs-on']).to.equal('ubuntu-latest');
          expect(build.needs).to.deep.equal(['resolve', 'changes']);
          expect(build.if).to.equal(`needs.changes.outputs.${half} == 'true'`);
        });

        it('can push packages and nothing else beyond reading the repository', () => {
          expect(build.permissions).to.deep.equal({ contents: 'read', packages: 'write' });
        });

        it('tags the image with the commit and the environment', () => {
          const step = build.steps.find((candidate) => candidate.uses?.startsWith('docker/build-push-action'))!;

          expect(step.with!.tags).to.contain('${{ github.sha }}');
          expect(step.with!.tags).to.contain('${{ env.ENV_NAME }}');
          expect(step.with!.push).to.equal(true);
        });

        it('ends with the image push and holds no deploy step, host variable or key', () => {
          const serialized = JSON.stringify(build);

          expect(build.steps.at(-1)!.uses).to.match(/^docker\/build-push-action@/);
          expect(serialized).to.not.contain('DEPLOY_SSH');
          expect(serialized).to.not.contain('catalyst-deploy@');
          expect(serialized).to.not.contain('ssh-add');
        });
      });

      describe(`deploy-${half}`, () => {
        it('waits for resolve and its own build job, so a skipped or failed build skips the deploy', () => {
          expect(deploy.needs).to.deep.equal(['resolve', `build-${half}`]);
          expect(deploy).to.not.have.property('if');
        });

        it('takes no token: it holds no permission at all', () => {
          expect(deploy.permissions).to.deep.equal({});
        });

        it('runs on the runner the GitHub variable names, or on a hosted runner when it is absent', () => {
          expect(deploy['runs-on']).to.equal(RUNS_ON);
        });

        it('holds exactly one step, the SSH deploy: no checkout, install, test, build or third-party action', () => {
          expect(deploy.steps).to.have.length(1);
          expect(deploy.steps[0].name).to.equal(`Deploy the ${half}`);
          expect(deploy.steps[0]).to.not.have.property('uses');
        });

        it('ends with the SSH deploy, whose exit code is the job result', () => {
          const last = deploy.steps.at(-1)!;

          expect(last.run).to.contain('ssh-add -');
          expect(last.run).to.contain('StrictHostKeyChecking=yes');
          expect(last.run).to.contain('BatchMode=yes');
          expect(last.run).to.contain('UserKnownHostsFile="$RUNNER_TEMP/known_hosts"');
          expect(last.run).to.contain(`catalyst-deploy@$DEPLOY_HOST" ${half}`);
        });

        it('loads the key from stdin, never writing a key file', () => {
          const script = deploy.steps.at(-1)!.run!;

          expect(script).to.contain(`printf '%s\\n' "$DEPLOY_SSH_KEY" | ssh-add -`);
          expect(script).to.not.match(/> *[^\s]*(id_|\.pem|\.key)/);
          expect(script).to.not.contain('ssh-keyscan');
        });

        it('exposes the deploy key to the deploy step only', () => {
          const withKey = Object.values(workflow.jobs).flatMap((job) => job.steps.filter((step) => step.env?.DEPLOY_SSH_KEY));

          expect(deploy.env ?? {}).to.not.have.property('DEPLOY_SSH_KEY');
          expect(withKey).to.have.length(2);
          expect(withKey).to.include(deploy.steps[0]);
        });
      });
    }

    it('reads no secret but the deploy key and the GitHub token', () => {
      const secrets = [...text.matchAll(/secrets(?:\.\w+|\[[^\]]*\])/g)].map((match) => match[0]);

      expect([...new Set(secrets)].sort()).to.deep.equal([
        'secrets.GITHUB_TOKEN',
        "secrets[format('{0}DEPLOY_SSH_KEY', needs.resolve.outputs.env_prefix)]",
      ]);
    });

    it('passes no github.event value to a shell script directly', () => {
      for (const job of Object.values(workflow.jobs)) {
        for (const step of job.steps) {
          expect(step.run ?? '', step.name).to.not.match(/\$\{\{\s*github\.event/);
        }
      }
    });

    it('derives GitHub variable names from the branch the way provision names them', () => {
      expect(text).to.contain("tr '[:lower:]-' '[:upper:]_'");
      expect(text).to.contain("format('{0}DEPLOY_SSH_KNOWN_HOSTS'");
      expect(text).to.contain("format('{0}FRONT_ENV_CONFIGURATION'");
    });
  });

  describe('concurrency', () => {
    it('serializes the runs of one environment branch, so the moving :<env> tag ends on the newest push', () => {
      expect(workflow.concurrency?.group).to.equal('deploy-${{ github.ref }}');
    });

    it('lets an in-flight run finish instead of cancelling it', () => {
      // Cancelling would drop the changes of the cancelled push: the next run diffs only its own.
      expect(workflow.concurrency?.['cancel-in-progress']).to.equal(false);
    });
  });

  describe('change detection', () => {
    // Runs the workflow's own detection script against a real two-commit repository.
    const script = workflow.jobs.changes.steps.find((step) => step.name === 'Detect changed paths')!.run!;
    let repo: string;

    beforeEach(() => {
      repo = mkdtempSync(join(tmpdir(), 'coolify-changes-'));
      const run = (...args: string[]): string => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
      run('init', '-q');
      run('config', 'user.email', 'test@example.com');
      run('config', 'user.name', 'test');
      for (const file of ['backend/a.ts', 'frontend/a.ts', 'pnpm-lock.yaml', 'README.md', '.npmrc']) {
        mkdirSync(dirname(join(repo, file)), { recursive: true });
        writeFileSync(join(repo, file), 'v1');
      }

      run('add', '-A');
      run('commit', '-q', '-m', 'base');
    });

    afterEach(() => {
      rmSync(repo, { force: true, recursive: true });
    });

    function detect(changedFile: string): Record<string, string> {
      const git = (...args: string[]): string => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
      const before = git('rev-parse', 'HEAD');
      mkdirSync(dirname(join(repo, changedFile)), { recursive: true });
      writeFileSync(join(repo, changedFile), 'v2');
      git('add', '-A');
      git('commit', '-q', '-m', 'change');
      const output = join(repo, '..', `${basename(repo)}.out`);
      writeFileSync(output, '');
      execFileSync('bash', ['-c', script], {
        cwd: repo,
        env: { ...process.env, AFTER: git('rev-parse', 'HEAD'), BEFORE: before, GITHUB_OUTPUT: output },
      });
      const result = Object.fromEntries(
        readFileSync(output, 'utf8')
          .trim()
          .split('\n')
          .map((line) => line.split('=')),
      );
      rmSync(output, { force: true });
      return result;
    }

    it('deploys only the backend for a backend change', () => {
      expect(detect('backend/a.ts')).to.deep.equal({ backend: 'true', frontend: 'false' });
    });

    it('deploys only the frontend for a frontend change', () => {
      expect(detect('frontend/a.ts')).to.deep.equal({ backend: 'false', frontend: 'true' });
    });

    for (const rootFile of ['pnpm-lock.yaml', 'pnpm-workspace.yaml', 'package.json', '.npmrc']) {
      it(`deploys both halves for a change to the root file ${rootFile}, which both images build from`, () => {
        expect(detect(rootFile)).to.deep.equal({ backend: 'true', frontend: 'true' });
      });
    }

    it('deploys both halves when the previous commit is absent from the checkout (force push)', () => {
      const output = join(repo, '..', `${basename(repo)}.out`);
      writeFileSync(output, '');
      execFileSync('bash', ['-c', script], {
        cwd: repo,
        env: {
          ...process.env,
          AFTER: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim(),
          BEFORE: 'a'.repeat(40),
          GITHUB_OUTPUT: output,
        },
      });
      const result = Object.fromEntries(
        readFileSync(output, 'utf8')
          .trim()
          .split('\n')
          .map((line) => line.split('=')),
      );
      rmSync(output, { force: true });

      expect(result).to.deep.equal({ backend: 'true', frontend: 'true' });
    });

    it('deploys neither half for a file no image builds from', () => {
      expect(detect('README.md')).to.deep.equal({ backend: 'false', frontend: 'false' });
    });
  });
});
