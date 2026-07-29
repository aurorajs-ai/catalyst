import { expect } from 'chai';

import {
  type GitRunner,
  triggerDeploy,
} from '../../src/deploy/domain/trigger.js';

const failRunner: GitRunner = () => {
  const error = new Error('Command failed') as Error & {
    stderr: Buffer;
  };
  error.stderr = Buffer.from('error: src refspec main does not match any');
  throw error;
};

describe('triggerDeploy', () => {
  it('pushes with correct git command', () => {
    let capturedArgs: string[] = [];
    const mockRunner: GitRunner = (args) => {
      capturedArgs = args;
      return '';
    };

    const result = triggerDeploy({
      dryRun: false,
      environment: 'dev',
      runner: mockRunner,
      source: 'main',
    });

    expect(result.status).to.equal('pushed');
    expect(result.environment).to.equal('dev');
    expect(result.source).to.equal('main');
    expect(result.ref).to.equal('environments/dev');
    expect(capturedArgs).to.deep.equal([
      'push',
      'origin',
      'main:environments/dev',
    ]);
  });

  it('pushes with custom source branch', () => {
    let capturedArgs: string[] = [];
    const mockRunner: GitRunner = (args) => {
      capturedArgs = args;
      return '';
    };

    const result = triggerDeploy({
      dryRun: false,
      environment: 'prod',
      runner: mockRunner,
      source: 'release/v2',
    });

    expect(result.status).to.equal('pushed');
    expect(result.ref).to.equal('environments/prod');
    expect(capturedArgs).to.deep.equal([
      'push',
      'origin',
      'release/v2:environments/prod',
    ]);
  });

  it('skips execution in dry-run mode', () => {
    let runnerCalled = false;
    const mockRunner: GitRunner = () => {
      runnerCalled = true;
      return '';
    };

    const result = triggerDeploy({
      dryRun: true,
      environment: 'dev',
      runner: mockRunner,
      source: 'main',
    });

    expect(runnerCalled).to.equal(false);
    expect(result.status).to.equal('skipped');
    expect(result.message).to.equal('git push origin main:environments/dev');
    expect(result.source).to.equal('main');
    expect(result.ref).to.equal('environments/dev');
  });

  it('wraps stderr in error message on failure', () => {
    expect(() =>
      triggerDeploy({
        dryRun: false,
        environment: 'dev',
        runner: failRunner,
        source: 'main',
      }),
    ).to.throw(
      'Deploy failed for environment "dev": error: src refspec main does not match any',
    );
  });
});
