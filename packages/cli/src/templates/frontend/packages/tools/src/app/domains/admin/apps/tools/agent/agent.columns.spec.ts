import '@angular/compiler';
import { type TranslocoService } from '@jsverse/transloco';
import { getAgentStandaloneColumns } from './agent.columns';

const translator = {
  translate: (key: string) => key,
  getActiveLang: () => 'en',
} as unknown as TranslocoService;

function limitCell(value: number | null): unknown {
  const column = getAgentStandaloneColumns({ translator }).find(
    (candidate) => candidate.id === 'monthlyTokenLimit',
  )!;

  return (column.cell as (info: unknown) => unknown)({ getValue: () => value });
}

describe('agent list columns', () => {
  it('says that an agent without a monthly limit has no limit', () => {
    expect(limitCell(null)).toBe('tools.agent.NoLimit');
  });

  it('shows the limit, zero included', () => {
    expect(limitCell(0)).toBe('0');
    expect(limitCell(5000)).toBe('5000');
  });
});
