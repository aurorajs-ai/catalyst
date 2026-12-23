/**
 * The text `catalyst new` prints after creating a project: the documented path from the scaffold to
 * its first boot (empty database, `DATABASE_*` values, a package, the first migration, boot).
 */

import { expect } from 'chai';

import { newNextSteps } from '../../../src/generator/handlers/new-next-steps.ts';

describe('newNextSteps', () => {
  const text = newNextSteps('my-app');

  it('names every step between creation and the first boot, in order', () => {
    const order = [
      'cd my-app',
      'DATABASE_HOST',
      'catalyst add identity',
      'pnpm db:generate --name',
      'pnpm dev',
    ].map((needle) => text.indexOf(needle));

    expect(order, 'every step is present').to.not.include(-1);
    expect(order, 'the steps keep their order').to.deep.equal([...order].sort((a, b) => a - b));
  });

  it('lists every DATABASE_* key the developer fills in backend/.env', () => {
    expect(text).to.include('backend/.env');
    for (const key of ['DATABASE_HOST', 'DATABASE_PORT', 'DATABASE_USER', 'DATABASE_PASSWORD', 'DATABASE_SCHEMA']) {
      expect(text, key).to.include(key);
    }
  });

  it('allows the web application to sign in: with no origin declared the browser blocks it', () => {
    expect(text).to.match(/APP_CORS_ORIGIN=http:\/\/localhost:4200\n/);
  });

  // identity stops the boot without it, and a project never gets a shared default
  it('tells the developer to create the secret of the application before the first boot', () => {
    expect(text).to.include('OAUTH_APPLICATION_SECRET');
    expect(text).to.include('openssl rand -hex 32');
    expect(text.indexOf('OAUTH_APPLICATION_SECRET')).to.be.greaterThan(text.indexOf('catalyst add identity'));
    expect(text.indexOf('OAUTH_APPLICATION_SECRET')).to.be.lessThan(text.indexOf('pnpm dev'));
  });

  it('tells the developer to create an empty PostgreSQL database', () => {
    expect(text).to.match(/empty PostgreSQL database/);
  });
});

describe('newNextSteps with the mobile application', () => {
  it('adds, after starting the backend and the frontend, the step that starts the mobile application', () => {
    const text = newNextSteps('my-app', true);
    const order = ['catalyst add identity', 'pnpm dev', 'pnpm mobile:dev'].map((needle) => text.indexOf(needle));

    expect(order, 'every step is present').to.not.include(-1);
    expect(order, 'the steps keep their order').to.deep.equal([...order].sort((a, b) => a - b));
    expect(text).to.contain('identity');
  });

  // The seeded `aurora` is confidential: without this step the mobile application cannot sign in
  it('registers the public application of the mobile application before starting it', () => {
    const text = newNextSteps('my-app', true);

    expect(text).to.contain('aurora-mobile (method NONE)');
    expect(text.indexOf('aurora-mobile (method NONE)')).to.be.lessThan(text.indexOf('pnpm mobile:dev'));
  });

  it('allows the mobile application to call the backend too', () => {
    expect(newNextSteps('my-app', true)).to.match(
      /APP_CORS_ORIGIN=http:\/\/localhost:4200,http:\/\/localhost:8100\n/,
    );
  });

  it('prints exactly the same text as before when the project has no mobile application', () => {
    expect(newNextSteps('my-app', false)).to.equal(newNextSteps('my-app'));
    expect(newNextSteps('my-app')).to.not.contain('mobile');
  });
});
