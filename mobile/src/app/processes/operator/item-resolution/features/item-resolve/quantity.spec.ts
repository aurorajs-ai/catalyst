import { MAX_QUANTITY, parseQuantity } from './quantity';

describe('parseQuantity', () => {
  it.each(['1', '3', '250', ' 7 ', '2147483647'])(
    'accepts %j as a positive whole number',
    (text) => {
      expect(parseQuantity(text)).toEqual({ ok: true, value: Number(text.trim()) });
    },
  );

  it.each(['', '   '])('asks for a quantity when %j is empty', (text) => {
    expect(parseQuantity(text)).toEqual({ ok: false, kind: 'required' });
  });

  it.each(['abc', '1.5', '1,5', '-3', '+3', '1e3', '3 4', '٣'])(
    'rejects %j as not a whole number',
    (text) => {
      expect(parseQuantity(text)).toEqual({ ok: false, kind: 'integer' });
    },
  );

  it.each(['0', '00'])('rejects %j: the quantity is at least 1', (text) => {
    expect(parseQuantity(text)).toEqual({ ok: false, kind: 'min' });
  });

  it('rejects what the server cannot store', () => {
    expect(MAX_QUANTITY).toBe(2_147_483_647);
    expect(parseQuantity('2147483648')).toEqual({ ok: false, kind: 'max' });
    expect(parseQuantity('99999999999999999999')).toEqual({ ok: false, kind: 'max' });
  });
});
