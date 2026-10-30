import { ablationVariants, ablationVerdict } from './ablation.js';

describe('ablationVariants', () => {
  it('returns the full prompt first and one variant per instruction line, each without that line', () => {
    const variants = ablationVariants('first rule\nsecond rule\nthird rule');

    expect(variants.map((variant) => variant.system)).toEqual([
      'first rule\nsecond rule\nthird rule',
      'second rule\nthird rule',
      'first rule\nthird rule',
      'first rule\nsecond rule',
    ]);
    expect(variants[0].label).toBe('full');
    expect(variants[2].label).toBe('without: second rule');
  });

  it('shortens long instructions in the label', () => {
    const [, variant] = ablationVariants(`${'x'.repeat(100)}\nother`);

    expect(variant.label.length).toBeLessThanOrEqual('without: '.length + 60);
  });
});

describe('ablationVerdict', () => {
  const run = (passedIds: string[], failedIds: string[]) => ({ passedIds, failedIds });

  it('marks the instruction as surplus when nothing changed', () => {
    expect(ablationVerdict(run(['a', 'b'], ['c']), run(['a', 'b'], ['c']))).toBe('surplus');
  });

  it('marks it as needed when removing it loses questions', () => {
    expect(ablationVerdict(run(['a', 'b'], []), run(['a'], ['b']))).toBe('needed');
  });

  it('marks it as harmful when removing it gains questions', () => {
    expect(ablationVerdict(run(['a'], ['b']), run(['a', 'b'], []))).toBe('harmful');
  });

  it('marks it as changed when the pass count is equal but the questions differ', () => {
    expect(ablationVerdict(run(['a'], ['b']), run(['b'], ['a']))).toBe('changed');
  });
});
