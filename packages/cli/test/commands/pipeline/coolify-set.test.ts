/* eslint-disable no-template-curly-in-string -- the templates hold ${...} expressions literally */
import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

import { getPipelineTemplatesDir } from '../../../src/commands/pipeline/index.js';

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
  permissions?: Record<string, string>;
  steps: Step[];
}

const workflow = parse(read('.github/workflows/deploy.yml')) as { jobs: Record<string, Job> };

describe('github/coolify pipeline set', () => {
  describe('backend Dockerfile', () => {
    const dockerfile = read('backend/Dockerfile');

    it('pins both stages to the same digest-pinned base and PM2', () => {
      expect(dockerfile).to.match(/ARG NODE_IMAGE=node:24-bookworm-slim@sha256:[\da-f]{64}/);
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
  });

  describe('frontend Dockerfile', () => {
    const dockerfile = read('frontend/Dockerfile');

    it('builds with the configuration build argument and serves through a pinned nginx', () => {
      expect(dockerfile).to.contain('ARG CONFIGURATION=prod');
      expect(dockerfile).to.contain('--configuration=${CONFIGURATION}');
      expect(dockerfile).to.match(/FROM nginx:[\d.]+-alpine@sha256:[\da-f]{64}/);
      expect(dockerfile).to.contain('try_files $uri $uri/ /index.html');
    });
  });

  describe('deploy workflow', () => {
    const text = read('.github/workflows/deploy.yml');
    const deploySteps = ['deploy-backend', 'deploy-frontend'].map((name) => ({
      job: workflow.jobs[name],
      name,
    }));

    it('triggers on the environment branches', () => {
      expect(text).to.contain('environments/**');
    });

    for (const { job, name } of deploySteps) {
      describe(name, () => {
        it('can push packages and nothing else beyond reading the repository', () => {
          expect(job.permissions).to.deep.equal({ contents: 'read', packages: 'write' });
        });

        it('ends with the SSH deploy, whose exit code is the job result', () => {
          const last = job.steps.at(-1)!;

          expect(last.name).to.match(/^Deploy the /);
          expect(last.run).to.contain('ssh-add -');
          expect(last.run).to.contain('StrictHostKeyChecking=yes');
          expect(last.run).to.contain('BatchMode=yes');
          expect(last.run).to.contain('UserKnownHostsFile="$RUNNER_TEMP/known_hosts"');
          expect(last.run).to.contain('catalyst-deploy@');
        });

        it('loads the key from stdin, never writing a key file', () => {
          const script = job.steps.at(-1)!.run!;

          expect(script).to.contain(`printf '%s\\n' "$DEPLOY_SSH_KEY" | ssh-add -`);
          expect(script).to.not.match(/> *[^\s]*(id_|\.pem|\.key)/);
          expect(script).to.not.contain('ssh-keyscan');
        });

        it('exposes the deploy key to the deploy step only', () => {
          const withKey = job.steps.filter((step) => step.env?.DEPLOY_SSH_KEY);

          expect(job.env ?? {}).to.not.have.property('DEPLOY_SSH_KEY');
          expect(withKey).to.deep.equal([job.steps.at(-1)]);
        });

        it('tags the image with the commit and the environment', () => {
          const build = job.steps.find((step) => step.uses?.startsWith('docker/build-push-action'))!;

          expect(build.with!.tags).to.contain('${{ github.sha }}');
          expect(build.with!.tags).to.contain('${{ env.ENV_NAME }}');
          expect(build.with!.push).to.equal(true);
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
});
