import type { SudoMode } from './preflight.ts';

export interface Privilege {
  /** Words that put a command in root context. */
  prefix: string[];
  /** The first stdin line `sudo -S` consumes, or an empty string. */
  stdinHead: string;
}

/** How a command reaches root on the server, given what the preflight found. */
export function privilegeFor(sudoMode: SudoMode, sudoPassword: string | undefined): Privilege {
  switch (sudoMode) {
    case 'password-required': {
      return { prefix: ['sudo', '-S', '-p', ''], stdinHead: `${sudoPassword}\n` };
    }

    case 'passwordless': {
      return { prefix: ['sudo', '-n'], stdinHead: '' };
    }

    default: {
      return { prefix: [], stdinHead: '' };
    }
  }
}
