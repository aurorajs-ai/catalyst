const API_BASE = 'http://localhost:8000/api/v1/';
const METHODS = ['DELETE', 'GET', 'PATCH', 'POST'] as const;
const TOKEN = /^\d+\|[\dA-Za-z]+$/;
/** Segments and a query of plain characters: nothing a shell or a URL parser would reinterpret. */
const API_PATH = /^[\dA-Za-z][\w./-]*(?:\?[\w.=&-]*)?$/;

export type CurlMethod = (typeof METHODS)[number];

/** Escapes a value for a double-quoted string of a curl config file (`\\`, `"`, and control characters). */
export function escapeCurlConfig(value: string): string {
  return value
    .replaceAll('\\', String.raw`\\`)
    .replaceAll('"', String.raw`\"`)
    .replaceAll('\n', String.raw`\n`)
    .replaceAll('\r', String.raw`\r`)
    .replaceAll('\t', String.raw`\t`);
}

/**
 * The curl config that travels on stdin: the token, the method and the JSON
 * body never reach an argument list. The result holds the token, so it must
 * only be handed to a process's stdin.
 */
export function buildCurlConfig(options: {
  body?: unknown;
  method: CurlMethod;
  token: string;
}): string {
  if (!TOKEN.test(options.token)) {
    throw new Error('The Coolify token has an unexpected shape.');
  }

  if (!METHODS.includes(options.method)) {
    throw new Error(`The HTTP method "${String(options.method)}" is not allowed.`);
  }

  const lines = [
    `header = "Authorization: Bearer ${options.token}"`,
    'header = "Accept: application/json"',
  ];

  if (options.body === undefined) {
    lines.push(`request = "${options.method}"`);
  } else {
    lines.push(
      'header = "Content-Type: application/json"',
      `request = "${options.method}"`,
      `data = "${escapeCurlConfig(JSON.stringify(options.body))}"`,
    );
  }

  return `${lines.join('\n')}\n`;
}

/** The curl command line: constants plus a validated path. The config is read from stdin. */
export function buildCurlArgv(path: string): string[] {
  if (!API_PATH.test(path) || path.includes('..')) {
    throw new Error(`The API path "${path}" is not allowed.`);
  }

  return [
    'curl',
    '--silent',
    '--show-error',
    '--max-time',
    '60',
    '--config',
    '-',
    '--write-out',
    '\n%{http_code}',
    `${API_BASE}${path}`,
  ];
}

/** Splits curl's stdout (`--write-out '\n%{http_code}'`) into the body and the status code. */
export function parseCurlResponse(stdout: string): { body: string; status: number } {
  const trimmed = stdout.replace(/\n+$/, '');
  const split = trimmed.lastIndexOf('\n');
  const status = Number(trimmed.slice(split + 1));

  if (split === -1 && !/^\d{3}$/.test(trimmed)) {
    throw new Error('The API call returned no HTTP status.');
  }

  if (!Number.isInteger(status) || status < 100 || status > 599) {
    throw new Error('The API call returned no HTTP status.');
  }

  return { body: split === -1 ? '' : trimmed.slice(0, split), status };
}
