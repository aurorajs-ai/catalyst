import {
  BODY_CAPTURE_CEILING_BYTES,
  BODY_STORED_MAX_BYTES,
  classifyBody,
  maskFormBody,
  maskJsonBody,
  processBody,
  truncateUtf8,
} from './http-communication-body.function.js';

const bytes = (text: string) => Buffer.byteLength(text, 'utf8');

describe('classifyBody', () => {
  it.each([
    ['application/json', undefined, 'json'],
    ['application/json; charset=utf-8', undefined, 'json'],
    ['APPLICATION/JSON', undefined, 'json'],
    ['application/problem+json', undefined, 'json'],
    ['application/vnd.api+json;x=1', undefined, 'json'],
    ['application/x-www-form-urlencoded', undefined, 'form'],
    ['text/plain', undefined, 'text'],
    ['text/xml', undefined, 'text'],
    ['application/xml', undefined, 'text'],
    ['application/atom+xml', undefined, 'text'],
    ['text/event-stream', undefined, 'text'],
    ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', undefined, 'binary'],
    [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      undefined,
      'binary',
    ],
    ['application/atom+xml', undefined, 'text'],
    ['application/xml', undefined, 'text'],
    ['text/xml', undefined, 'text'],
    ['application/javascript', undefined, 'text'],
    ['application/pdf', undefined, 'binary'],
    ['image/png', undefined, 'binary'],
    ['application/octet-stream', undefined, 'binary'],
    [undefined, '{"a":1}', 'json'],
    [undefined, '[1,2]', 'json'],
    [undefined, 'plain words', 'text'],
    [undefined, '', 'text'],
    ['', '{"a":1}', 'json'],
  ])('content type %s with body %s is %s', (contentType, body, expected) => {
    expect(classifyBody(contentType, body)).toBe(expected);
  });

  it('does not classify a scalar JSON text without content type as JSON', () => {
    expect(classifyBody(undefined, '123')).toBe('text');
  });
});

/** The masked text, or the verdict itself when the body is not stored as masked text. */
const jsonResult = (text: string, fields: string[]) => {
  const out = maskJsonBody(text, fields);
  return out.verdict === 'masked' ? out.body : out.verdict;
};

describe('maskJsonBody', () => {
  it('masks nested objects and arrays at any depth, compactly', () => {
    const input = JSON.stringify({
      data: { access_token: 'x', expires_in: 3600 },
      list: [{ access_token: 'y' }, { other: { access_token: 'z' } }],
    });
    expect(jsonResult(input, ['access_token'])).toBe(
      '{"data":{"access_token":"[masked]","expires_in":3600},"list":[{"access_token":"[masked]"},{"other":{"access_token":"[masked]"}}]}',
    );
  });

  it('masks an object value and an array value by key', () => {
    expect(jsonResult('{"secret":{"a":1},"other":2}', ['secret'])).toBe(
      '{"secret":"[masked]","other":2}',
    );
  });

  it('matches keys exactly and case-sensitively', () => {
    expect(jsonResult('{"Access_Token":"x","access_token":"y"}', ['access_token'])).toBe(
      '{"Access_Token":"x","access_token":"[masked]"}',
    );
  });

  it('returns null for a body that does not parse, so the caller can fail closed', () => {
    expect(jsonResult('{not json', ['a'])).toBe('unparseable');
  });

  it.each([
    ['a note naming a declared field', '{"note":"access_token=SECRET"}'],
    ['a JSON string stringified inside a value', '{"payload":"{\\"access_token\\":\\"SECRET\\"}"}'],
    ['a nested array value', '{"a":[{"b":"x access_token y"}]}'],
  ])('gives the omit verdict for %s', (_label, text) => {
    expect(jsonResult(text, ['access_token'])).toBe('omit');
  });

  it('stores a body masked by key when no unmasked value names a declared field', () => {
    expect(jsonResult('{"access_token":"access_token","n":"ok"}', ['access_token'])).toBe(
      '{"access_token":"[masked]","n":"ok"}',
    );
  });

  it('gives the omit verdict instead of throwing on deeply nested JSON', () => {
    const depth = 6000;
    const text = '['.repeat(depth) + '1' + ']'.repeat(depth);
    expect(() => maskJsonBody(text, ['a'])).not.toThrow();
    expect(jsonResult(text, ['a'])).toBe('omit');
  });

  it('strips a leading byte order mark before parsing', () => {
    expect(jsonResult('\uFEFF{"a":1}', ['a'])).toBe('{"a":"[masked]"}');
  });

  it('does not pollute the prototype with a __proto__ key', () => {
    const out = jsonResult('{"__proto__":{"polluted":true},"a":1}', ['a']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(out).toBe('{"__proto__":{"polluted":true},"a":"[masked]"}');
  });

  it('returns the body re-serialized when no field is declared', () => {
    expect(jsonResult('{ "a" : 1 }', [])).toBe('{"a":1}');
  });
});

describe('maskFormBody', () => {
  it('masks the declared field as form-encoded [masked]', () => {
    const out = maskFormBody('grant_type=client_credentials&client_secret=s3cr3t', [
      'client_secret',
    ]);
    expect(out).toEqual({
      verdict: 'masked',
      body: 'grant_type=client_credentials&client_secret=%5Bmasked%5D',
    });
    expect(JSON.stringify(out)).not.toContain('s3cr3t');
  });

  it('masks every occurrence of a repeated key and keeps order', () => {
    expect(maskFormBody('a=1&k=2&b=3&k=4', ['k'])).toEqual({
      verdict: 'masked',
      body: 'a=1&k=%5Bmasked%5D&b=3&k=%5Bmasked%5D',
    });
  });

  it('gives the omit verdict when a decoded key or value still names a declared field', () => {
    expect(maskFormBody('note=access%5Ftoken%3DSECRET', ['access_token'])).toEqual({
      verdict: 'omit',
    });
  });

  it('gives the not-form verdict for a JSON or XML head', () => {
    expect(maskFormBody('{"a":1}', ['a'])).toEqual({ verdict: 'not-form' });
  });
});

describe('truncateUtf8', () => {
  it('keeps a body within the limit untouched', () => {
    expect(truncateUtf8('héllo', 100)).toEqual({ text: 'héllo', truncated: false });
  });

  it('cuts at the limit for ASCII', () => {
    const out = truncateUtf8('a'.repeat(100), 10);
    expect(out).toEqual({ text: 'a'.repeat(10), truncated: true });
  });

  it.each([
    ['2-byte', 'é', 2],
    ['3-byte', '€', 3],
    ['4-byte', '😀', 4],
  ])('steps back to a character boundary with %s characters at the cut', (_l, ch, width) => {
    for (let offset = 1; offset < width; offset++) {
      const text = 'a'.repeat(10 - offset) + ch.repeat(5);
      const out = truncateUtf8(text, 10);
      expect(out.truncated).toBe(true);
      expect(out.text).toBe('a'.repeat(10 - offset));
      expect(out.text).not.toContain('�');
    }
  });

  it('keeps a whole character that ends exactly at the limit', () => {
    const out = truncateUtf8('aaaa' + '€€', 10);
    expect(out.text).toBe('aaaa€€');
    expect(out.truncated).toBe(false);
    const cut = truncateUtf8('aaaa' + '€€€', 10);
    expect(cut.text).toBe('aaaa€€');
    expect(bytes(cut.text)).toBeLessThanOrEqual(10);
  });
});

describe('processBody', () => {
  const masked = ['access_token'];

  it('stores a small body whole with its size', () => {
    const text = JSON.stringify({ a: 'x'.repeat(980) });
    const out = processBody({ contentType: 'application/json', text, byteLength: bytes(text) }, []);
    expect(out.truncated).toBe(false);
    expect(out.size).toBe(bytes(text));
    expect(out.body).toBe(text);
  });

  it('records the size before masking, not after', () => {
    const text = '{"access_token":"' + 'x'.repeat(100) + '"}';
    const out = processBody(
      { contentType: 'application/json', text, byteLength: bytes(text) },
      masked,
    );
    expect(out.size).toBe(bytes(text));
    expect(out.body).toBe('{"access_token":"[masked]"}');
  });

  it('truncates a large JSON body to 65,536 bytes on a character boundary', () => {
    const text = JSON.stringify({ blob: '€'.repeat(70000) });
    const out = processBody({ contentType: 'application/json', text, byteLength: bytes(text) }, []);
    expect(out.truncated).toBe(true);
    expect(out.size).toBe(bytes(text));
    expect(bytes(out.body as string)).toBeLessThanOrEqual(BODY_STORED_MAX_BYTES);
    expect(out.body).not.toContain('�');
  });

  it('masks before truncating, so a secret past the cut never leaks nor survives before it', () => {
    const text = JSON.stringify({ access_token: 'secret-value', filler: 'f'.repeat(70000) });
    const out = processBody(
      { contentType: 'application/json', text, byteLength: bytes(text) },
      masked,
    );
    expect(out.body).toContain('"access_token":"[masked]"');
    expect(out.body).not.toContain('secret-value');
  });

  it('stores only the size of a binary body', () => {
    const out = processBody(
      { contentType: 'application/pdf', text: undefined, byteLength: 300000 },
      [],
    );
    expect(out).toEqual({ body: null, size: 300000, truncated: false });
  });

  it('never stores a text body above the 8 MiB ceiling', () => {
    const out = processBody(
      {
        contentType: 'application/json',
        text: undefined,
        byteLength: BODY_CAPTURE_CEILING_BYTES + 1,
      },
      masked,
    );
    expect(out).toEqual({ body: null, size: BODY_CAPTURE_CEILING_BYTES + 1, truncated: true });
  });

  it('stores text and XML as received when they hold no declared field name', () => {
    const xml = '<user>hunter2</user>';
    const out = processBody({ contentType: 'text/xml', text: xml, byteLength: bytes(xml) }, [
      'password',
    ]);
    expect(out.body).toBe(xml);
  });

  it('stores text and XML as received when no field is declared at all', () => {
    const xml = '<password>hunter2</password>';
    const out = processBody({ contentType: 'text/xml', text: xml, byteLength: bytes(xml) }, []);
    expect(out.body).toBe(xml);
  });

  it.each([
    ['XML', 'text/xml', '<password>hunter2</password>'],
    ['plain text', 'text/plain', 'password=hunter2 in a sentence'],
    ['an event stream', 'text/event-stream', 'data: {"password":"hunter2"}\n\n'],
    ['an untyped non-JSON body', undefined, 'password: hunter2'],
  ])('omits %s that holds a declared field name, keeping its size', (_label, contentType, text) => {
    const out = processBody({ contentType, text, byteLength: bytes(text) }, ['password']);
    expect(out).toEqual({ body: null, size: bytes(text), truncated: true });
  });

  it.each([
    ['a JSON string', '{"access_token":"x"}', '{"access_token":"[masked]"}'],
    ['a JSON array', '[{"access_token":"x"}]', '[{"access_token":"[masked]"}]'],
    ['a BOM-prefixed JSON string', '\uFEFF {"access_token":"x"}', '{"access_token":"[masked]"}'],
    [
      'a JSON string with an escaped key',
      '{"access\\u005ftoken":"x"}',
      '{"access_token":"[masked]"}',
    ],
  ])('masks %s labelled as a form through the JSON path', (_label, text, expected) => {
    const out = processBody(
      { contentType: 'application/x-www-form-urlencoded', text, byteLength: bytes(text) },
      masked,
    );
    expect(out.body).toBe(expected);
    expect(out.truncated).toBe(false);
  });

  it('omits an XML string labelled as a form when it names a declared field', () => {
    const text = '<r><access_token>x</access_token></r>';
    const out = processBody(
      { contentType: 'application/x-www-form-urlencoded', text, byteLength: bytes(text) },
      masked,
    );
    expect(out).toEqual({ body: null, size: bytes(text), truncated: true });
  });

  it.each([
    ['a stray percent next to an encoded declared name', 'access%5Ftoken%zz'],
    ['an invalid UTF-8 escape in a text body', 'status 100% ok access%5Ftoken=%E0%A4%A'],
  ])('omits %s when decoding fails (fail closed)', (_label, text) => {
    const out = processBody({ contentType: 'text/plain', text, byteLength: bytes(text) }, masked);
    expect(out).toEqual({ body: null, size: bytes(text), truncated: true });
  });

  it('stores a JSON string labelled as a form as received when it names no declared field', () => {
    const text = '{"a":1}';
    const out = processBody(
      { contentType: 'application/x-www-form-urlencoded', text, byteLength: bytes(text) },
      masked,
    );
    expect(out.body).toBe(text);
  });

  it('omits a form whose unmasked key or value still names a declared field', () => {
    const text = 'note=access_token%3Dleak&ok=1';
    const out = processBody(
      { contentType: 'application/x-www-form-urlencoded', text, byteLength: bytes(text) },
      masked,
    );
    expect(out).toEqual({ body: null, size: bytes(text), truncated: true });
  });

  it.each([
    [
      'a percent-encoded declared key with a percent-encoded note',
      'access%5Ftoken=SECRET&note=access%5Ftoken',
    ],
    ['a percent-encoded declared name inside a value', 'note=access%5Ftoken%3DSECRET'],
    ['a plus-and-percent encoded declared name in a key', 'x=1&access%5Ftoken%2Bmore=SECRET'],
  ])('omits a form with %s, never storing the raw encoded text', (_label, text) => {
    const out = processBody(
      { contentType: 'application/x-www-form-urlencoded', text, byteLength: bytes(text) },
      masked,
    );
    expect(out).toEqual({ body: null, size: bytes(text), truncated: true });
  });

  it('omits an encoded JSON head labelled as a form when its decoded text names a declared field', () => {
    const text = '%7B%22access%5Ftoken%22%3A%22x%22%7D';
    const out = processBody(
      { contentType: 'application/x-www-form-urlencoded', text, byteLength: bytes(text) },
      masked,
    );
    expect(out).toEqual({ body: null, size: bytes(text), truncated: true });
  });

  it.each([
    ['json', 'application/json', '{"note":"access_token=SECRET"}'],
    ['an untyped JSON', undefined, '{"payload":"{\\"access_token\\":\\"SECRET\\"}"}'],
    [
      'a JSON labelled as a form',
      'application/x-www-form-urlencoded',
      '{"note":"access_token=SECRET"}',
    ],
  ])('omits %s whose unmasked value names a declared field', (_label, contentType, text) => {
    const out = processBody({ contentType, text, byteLength: bytes(text) }, masked);
    expect(out).toEqual({ body: null, size: bytes(text), truncated: true });
  });

  it('masks a form body', () => {
    const form = 'a=1&access_token=zzz';
    const out = processBody(
      { contentType: 'application/x-www-form-urlencoded', text: form, byteLength: bytes(form) },
      masked,
    );
    expect(out.body).toBe('a=1&access_token=%5Bmasked%5D');
  });

  it('treats an untyped JSON body as JSON and masks it', () => {
    const text = '{"access_token":"x"}';
    const out = processBody({ contentType: undefined, text, byteLength: bytes(text) }, masked);
    expect(out.body).toBe('{"access_token":"[masked]"}');
  });

  it('keeps an unparseable JSON body as is when it holds no declared field name', () => {
    const text = '{broken';
    const out = processBody(
      { contentType: 'application/json', text, byteLength: bytes(text) },
      masked,
    );
    expect(out.body).toBe(text);
  });

  it('omits an unparseable JSON body that holds a declared field name', () => {
    const text = '{"access_token":"x", broken';
    const out = processBody(
      { contentType: 'application/json', text, byteLength: bytes(text) },
      masked,
    );
    expect(out).toEqual({ body: null, size: bytes(text), truncated: true });
  });

  it('masks a JSON body that starts with a byte order mark', () => {
    const text = '\uFEFF{"access_token":"x"}';
    const out = processBody(
      { contentType: 'application/json', text, byteLength: bytes(text) },
      masked,
    );
    expect(out.body).toBe('{"access_token":"[masked]"}');
  });

  it('returns null body and size 0 for an absent body', () => {
    expect(processBody({ contentType: undefined, text: undefined, byteLength: 0 }, [])).toEqual({
      body: null,
      size: 0,
      truncated: false,
    });
  });
});
