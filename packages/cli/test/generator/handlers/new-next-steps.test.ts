/**
 * The text `catalyst new` prints after creating a project: the documented path from the scaffold to
 * its first boot (empty database, `DATABASE_*` values, a package, the first migration, boot).
 */

import { expect } from 'chai';

import { newNextSteps } from '../../../src/generator/handlers/new-next-steps.js';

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

  it('tells the developer to create an empty PostgreSQL database', () => {
    expect(text).to.match(/empty PostgreSQL database/);
  });
});
