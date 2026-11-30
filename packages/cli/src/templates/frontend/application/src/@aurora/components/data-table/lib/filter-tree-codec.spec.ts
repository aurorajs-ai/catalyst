import type { FilterTree } from '../types';
import { decodeFilterParam, encodeFilterTree } from './filter-tree-codec';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

describe('filter tree codec', () => {
  const trees: Array<[string, FilterTree]> = [
    [
      'a flat and',
      {
        and: [
          { c: 'name', o: 'contains', v: 'acme' },
          { c: 'code', o: 'equals', v: 'A-1' },
        ],
      },
    ],
    [
      'an or with a subgroup and non-ASCII values',
      {
        or: [
          { c: 'name', o: 'contains', v: 'año ñandú' },
          { and: [{ c: 'note', o: 'equals', v: 'party 🎉' }] },
        ],
      },
    ],
    [
      'range and list leaves with an open bound',
      {
        and: [
          { c: 'amount', o: 'between', v: ['10', ''] },
          { c: 'status', o: 'in', v: ['open', 'paid'] },
        ],
      },
    ],
    [
      'an and with an or subgroup',
      {
        and: [
          { c: 'name', o: 'contains', v: 'a' },
          {
            or: [
              { c: 'code', o: 'equals', v: '1' },
              { c: 'code', o: 'equals', v: '2' },
            ],
          },
        ],
      },
    ],
  ];

  it.each(trees)('round-trips %s', (_label, tree) => {
    const encoded = encodeFilterTree(tree);

    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(encoded).not.toContain('=');
    expect(decodeFilterParam(encoded)).toEqual({ ok: true, json: tree });
  });

  it('does not interpret the tree: unknown operators and values pass through', () => {
    const odd = { and: [{ c: 'x', o: 'nope', v: 123 }] };
    const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(odd)));

    expect(decodeFilterParam(encoded)).toEqual({ ok: true, json: odd });
  });

  const rejected: Array<[string, string]> = [
    ['an invalid alphabet', '!!!'],
    ['a string longer than 2000 characters', 'A'.repeat(2001)],
    ['a length congruent to 1 mod 4', 'AAAAA'],
    ['invalid UTF-8 bytes', toBase64Url(new Uint8Array([0xff, 0xfe, 0xfd, 0xfc]))],
    ['valid base64url that is not JSON', 'bm90LWpzb24'],
  ];

  it.each(rejected)('rejects %s', (_label, raw) => {
    const result = decodeFilterParam(raw);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason.length).toBeGreaterThan(0);
    }
  });

  it('accepts exactly 2000 characters of alphabet before decoding fails on content only', () => {
    const atLimit = decodeFilterParam('A'.repeat(2000));

    expect(atLimit.ok).toBe(false);
    if (!atLimit.ok) {
      expect(atLimit.reason).not.toMatch(/length/i);
    }
  });
});
