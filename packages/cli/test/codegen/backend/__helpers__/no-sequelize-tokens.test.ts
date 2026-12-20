/**
 * Backend codegen — shared "no Sequelize token" assertion helper (tasks.md §1.2).
 *
 * Every re-targeted Drizzle template gains a render test that must prove the
 * ABSENCE of Sequelize-shaped output, not just the presence of Drizzle output
 * (a template could emit both during a half-finished migration and still pass
 * a presence-only assertion). This helper centralizes the forbidden-token list
 * so every template test file asserts the same contract.
 */

import { expect } from 'chai';

import { assertNoSequelizeTokens } from './no-sequelize-tokens.ts';

describe('assertNoSequelizeTokens', () => {
  it('passes silently for Drizzle-shaped output with none of the forbidden tokens', () => {
    const drizzleOutput = `
      import { pgTable, uuid, varchar } from 'drizzle-orm/pg-core';
      import { DrizzleCatalystRepository } from '@aurorajs.dev/core-back';

      export const iamFooTable = pgTable('iam_foo', {
        id: uuid('id').primaryKey(),
        name: varchar('name', { length: 255 }),
      });

      export class IamDrizzleFooRepository extends DrizzleCatalystRepository<typeof iamFooTable> {}
    `;

    expect(() => assertNoSequelizeTokens(drizzleOutput)).to.not.throw();
  });

  it('throws when the output contains @Table', () => {
    expect(() => assertNoSequelizeTokens("@Table({ tableName: 'x' })")).to.throw(/@Table/);
  });

  it('throws when the output contains DataTypes.', () => {
    expect(() => assertNoSequelizeTokens('type: DataTypes.STRING')).to.throw(/DataTypes\./);
  });

  it('throws when the output contains SequelizeModule.forFeature', () => {
    expect(() => assertNoSequelizeTokens('SequelizeModule.forFeature([])')).to.throw(
      /SequelizeModule\.forFeature/,
    );
  });

  it('throws when the output contains .$add(', () => {
    expect(() => assertNoSequelizeTokens("model.$add('role', ids)")).to.throw(/\.\$add\(/);
  });

  it('throws when the output contains .$set(', () => {
    expect(() => assertNoSequelizeTokens("model.$set('role', ids)")).to.throw(/\.\$set\(/);
  });

  it('throws when the output contains updateOnDuplicate', () => {
    expect(() => assertNoSequelizeTokens("updateOnDuplicate: ['name']")).to.throw(
      /updateOnDuplicate/,
    );
  });

  it('throws when the output contains SequelizeCatalystRepository', () => {
    expect(() =>
      assertNoSequelizeTokens('class Foo extends SequelizeCatalystRepository {}'),
    ).to.throw(/SequelizeCatalystRepository/);
  });

  it('reports every forbidden token found, not just the first', () => {
    expect(() =>
      assertNoSequelizeTokens("@Table({}) type: DataTypes.STRING model.$add('x', y)"),
    ).to.throw(/@Table[\s\S]*DataTypes\.[\s\S]*\.\$add\(/);
  });
});
