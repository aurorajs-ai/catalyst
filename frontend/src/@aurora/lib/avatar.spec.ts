import {
  AVATAR_COLOR_PALETTE,
  avatarColorClass,
  avatarFallbackClass,
  avatarInitials,
} from './avatar';

describe('avatarFallbackClass', () => {
  it('pairs the colour of the account with white text', () => {
    expect(avatarFallbackClass('acc-1')).toBe(`${avatarColorClass('acc-1')} text-white`);
  });

  it('falls back to the muted style while there is no account id', () => {
    expect(avatarFallbackClass(null)).toBe('bg-muted text-muted-foreground');
    expect(avatarFallbackClass('')).toBe('bg-muted text-muted-foreground');
  });
});

describe('avatarInitials', () => {
  it('takes the first letter of the name and of the surname, uppercased', () => {
    expect(avatarInitials('Ana', 'López')).toBe('AL');
    expect(avatarInitials('ana', 'lópez')).toBe('AL');
  });

  it('uses only the first word of each part', () => {
    expect(avatarInitials('Ana María', 'López García')).toBe('AL');
  });

  it('trims surrounding whitespace before picking the letters', () => {
    expect(avatarInitials('  Ana ', '  López  ')).toBe('AL');
  });

  it('gives a single letter when there is no surname', () => {
    expect(avatarInitials('Ana', '')).toBe('A');
    expect(avatarInitials('Ana', null)).toBe('A');
    expect(avatarInitials('Ana', '   ')).toBe('A');
  });

  it('uppercases accented and non-ASCII letters', () => {
    expect(avatarInitials('ángel', 'ñoño')).toBe('ÁÑ');
  });

  it('keeps a whole code point instead of half a surrogate pair', () => {
    expect(avatarInitials('𝒜da', null)).toBe('𝒜');
  });

  it('falls back to the first letter of the fallback when the name is blank', () => {
    expect(avatarInitials('', '', 'jdoe')).toBe('J');
    expect(avatarInitials(null, undefined, 'jdoe')).toBe('J');
  });

  it('ignores the fallback when the name is present', () => {
    expect(avatarInitials('Ana', 'López', 'jdoe')).toBe('AL');
  });

  it('is blank when nothing is known', () => {
    expect(avatarInitials('', '')).toBe('');
    expect(avatarInitials(null, null, '  ')).toBe('');
  });
});

describe('avatarColorClass', () => {
  it('always returns a class of the palette', () => {
    for (const seed of ['', 'a', 'account-1', crypto.randomUUID()]) {
      expect(AVATAR_COLOR_PALETTE).toContain(avatarColorClass(seed));
    }
  });

  it('maps the same seed to the same class every time', () => {
    const seed = '3f6c1d9e-7a2b-4c58-9e0f-1b2a3c4d5e6f';
    expect(avatarColorClass(seed)).toBe(avatarColorClass(seed));
  });

  it('keeps the mapping stable across releases (FNV-1a 32-bit of "a" is 0xe40c292c, mod 12 is 4)', () => {
    // A change here recolours every user's avatar: update on purpose, never as a side effect.
    expect(AVATAR_COLOR_PALETTE).toHaveLength(12);
    expect(avatarColorClass('a')).toBe(AVATAR_COLOR_PALETTE[4]);
    expect(avatarColorClass('a')).toBe('bg-teal-700');
  });

  it('spreads different accounts over the palette', () => {
    const used = new Set(Array.from({ length: 300 }, () => avatarColorClass(crypto.randomUUID())));
    expect(used.size).toBe(AVATAR_COLOR_PALETTE.length);
  });

  describe('palette accessibility', () => {
    // Hex of each Tailwind 4 `*-700` colour (oklch converted to sRGB), against `text-white`.
    const HEX: Record<string, string> = {
      'bg-red-700': '#c10007',
      'bg-orange-700': '#ca3500',
      'bg-amber-700': '#bb4d00',
      'bg-green-700': '#008236',
      'bg-teal-700': '#00786f',
      'bg-cyan-700': '#007595',
      'bg-sky-700': '#0069a8',
      'bg-blue-700': '#1447e6',
      'bg-indigo-700': '#432dd7',
      'bg-violet-700': '#7008e7',
      'bg-fuchsia-700': '#a800b7',
      'bg-rose-700': '#c70036',
    };

    const channel = (value: number): number => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luminance = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };

    it('declares a colour for every class of the palette', () => {
      for (const cls of AVATAR_COLOR_PALETTE) {
        expect(HEX[cls], `no hex declared for ${cls}`).toBeDefined();
      }
    });

    it('gives white initials a WCAG AA contrast (4.5:1) on every class', () => {
      for (const cls of AVATAR_COLOR_PALETTE) {
        const ratio = 1.05 / (luminance(HEX[cls]) + 0.05);
        expect(ratio, `${cls} contrast`).toBeGreaterThanOrEqual(4.5);
      }
    });
  });
});
