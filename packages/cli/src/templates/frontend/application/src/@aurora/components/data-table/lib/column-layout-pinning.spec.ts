import { enginePinningToLayout, layoutPinningToEngine } from './column-layout-pinning';

describe('layoutPinningToEngine', () => {
  it('maps left to start and right to end', () => {
    expect(layoutPinningToEngine({ left: ['a'], right: ['b', 'c'] })).toEqual({
      start: ['a'],
      end: ['b', 'c'],
    });
  });

  it('turns missing keys into empty lists', () => {
    expect(layoutPinningToEngine({})).toEqual({ start: [], end: [] });
    expect(layoutPinningToEngine({ left: ['a'] })).toEqual({ start: ['a'], end: [] });
  });

  it('does not share the arrays of the stored layout', () => {
    const left = ['a'];
    layoutPinningToEngine({ left }).start.push('x');
    expect(left).toEqual(['a']);
  });
});

describe('enginePinningToLayout', () => {
  it('maps start to left and end to right, with no start or end key left', () => {
    const layout = enginePinningToLayout({ start: ['a'], end: ['b'] });
    expect(layout).toEqual({ left: ['a'], right: ['b'] });
    expect(Object.keys(layout).sort()).toEqual(['left', 'right']);
  });

  it('turns missing keys into empty lists', () => {
    expect(enginePinningToLayout({})).toEqual({ left: [], right: [] });
  });
});
