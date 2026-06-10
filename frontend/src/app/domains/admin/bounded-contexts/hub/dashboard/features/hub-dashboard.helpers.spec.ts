/**
 * TDD spec for hub-dashboard.helpers.ts pure functions.
 */
import { sortAppsBySort } from './hub-dashboard.helpers';
import type { HubApp } from '@src/src/app/aurora.types';

function makeApp(overrides: Partial<HubApp>): HubApp {
  return {
    __typename: 'HubApp',
    id: 'test-id',
    rowId: 1,
    code: 'test',
    name: 'Test App',
    applicationId: 'test-application-id',
    description: null,
    url: 'https://test.example.com',
    icon: null,
    color: null,
    sort: null,
    isActive: true,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  };
}

describe('sortAppsBySort — stability for equal non-null values', () => {
  it('preserves relative insertion order for apps with identical non-null sort values', () => {
    // B(1) then A(1) then C(0): C should be first (sort=0), then B and A in original order.
    const apps = [
      makeApp({ code: 'b', name: 'B', sort: 1 }),
      makeApp({ code: 'a', name: 'A', sort: 1 }),
      makeApp({ code: 'c', name: 'C', sort: 0 }),
    ];

    const result = sortAppsBySort(apps);

    // C comes first (sort=0 < 1), then B before A because B appeared before A in input.
    // This test FAILS if the comparator does not preserve insertion order for equal values.
    expect(result.map((app) => app.name)).toEqual(['C', 'B', 'A']);
  });
});
