/**
 * TDD spec for the `task-model-selector` flow (design D6, add-gap-finder-ai-costs-view, FR-27).
 * Two pure concerns, no DOM/Angular/Apollo:
 *  - `deriveAvailableModelOptions`: which `(provider, model)` options the `<select>` offers.
 *  - `applyTaskModelChange`: the async orchestration — mutation THEN refetch (NOT optimistic); a
 *    refetch failure after a successful mutation must surface as an error, never a silent success.
 *
 * `of`/`throwError` emit synchronously, so every assertion below runs synchronously after
 * `subscribe` — no `done()` callback needed (Vitest treats a single-arg `it` callback as a
 * `TestContext`, not a Jest-style done callback).
 */
import { of, throwError } from 'rxjs';
import type { AiCostsModelOption } from '../../data-access/ai-costs.graphql';
import { applyTaskModelChange, deriveAvailableModelOptions } from './task-model-selector.flow';

describe('deriveAvailableModelOptions', () => {
  const current = { provider: 'anthropic', model: 'claude-sonnet-4-5' };

  it('returns the ai_price-derived catalogue when it is non-empty (design D6)', () => {
    const available: AiCostsModelOption[] = [
      { provider: 'anthropic', model: 'claude-sonnet-4-5' },
      { provider: 'openai', model: 'gpt-5' },
    ];

    expect(deriveAvailableModelOptions(current, available)).toEqual(available);
  });

  it('falls back to ONLY the current model when ai_price is empty — never a fabricated option (design D6)', () => {
    expect(deriveAvailableModelOptions(current, [])).toEqual([current]);
  });

  it('UNIONS the current model into a non-empty catalogue when it is absent — never a dead-end select (F2 fix)', () => {
    // The task is pinned to a model that has since been dropped from ai_price (e.g. retired) — a
    // non-empty catalogue that doesn't include it must still offer it, appended after the
    // catalogue (catalogue order stays primary; the task's own current value is never lost).
    const available: AiCostsModelOption[] = [{ provider: 'openai', model: 'gpt-5' }];
    const currentNotInCatalogue = { provider: 'anthropic', model: 'claude-3-haiku' };

    expect(deriveAvailableModelOptions(currentNotInCatalogue, available)).toEqual([
      ...available,
      currentNotInCatalogue,
    ]);
  });

  it('does NOT duplicate the current model when it is already present in the catalogue', () => {
    const available: AiCostsModelOption[] = [
      current,
      { provider: 'openai', model: 'gpt-5' },
    ];

    expect(deriveAvailableModelOptions(current, available)).toEqual(available);
  });
});

describe('applyTaskModelChange', () => {
  const change = { id: 'cfg-1', provider: 'openai', model: 'gpt-5' };

  it('invokes the mutation with the config id + new provider/model, then triggers a refetch (NOT optimistic)', () => {
    const updateFn = vi
      .fn()
      .mockReturnValue(of({ id: 'cfg-1', provider: 'openai', model: 'gpt-5' }));
    const refetchFn = vi.fn().mockReturnValue(of(undefined));

    let result: { ok: boolean } | undefined;
    applyTaskModelChange(change, updateFn, refetchFn).subscribe((r) => (result = r));

    expect(updateFn).toHaveBeenCalledWith('cfg-1', 'openai', 'gpt-5');
    expect(refetchFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ ok: true });
  });

  it('surfaces an error when the mutation itself fails, WITHOUT ever calling refetch', () => {
    const updateFn = vi.fn().mockReturnValue(throwError(() => new Error('mutation failed')));
    const refetchFn = vi.fn().mockReturnValue(of(undefined));

    let result: { ok: boolean } | undefined;
    applyTaskModelChange(change, updateFn, refetchFn).subscribe((r) => (result = r));

    expect(result).toEqual({ ok: false });
    expect(refetchFn).not.toHaveBeenCalled();
  });

  it('surfaces an error when the mutation SUCCEEDS but the refetch fails — a persisted-but-unconfirmed config must never render as applied (design D6)', () => {
    const updateFn = vi
      .fn()
      .mockReturnValue(of({ id: 'cfg-1', provider: 'openai', model: 'gpt-5' }));
    const refetchFn = vi.fn().mockReturnValue(throwError(() => new Error('refetch failed')));

    let result: { ok: boolean } | undefined;
    applyTaskModelChange(change, updateFn, refetchFn).subscribe((r) => (result = r));

    expect(result).toEqual({ ok: false });
  });
});
