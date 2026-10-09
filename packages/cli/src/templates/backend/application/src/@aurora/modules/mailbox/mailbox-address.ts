// One `@` between a local part and a domain, and no path, query, fragment, escape character or
// whitespace anywhere: adapters interpolate the address into URLs and error messages, and legal
// local parts such as `o'neill` or `a&b` must pass.
const ADDRESS_PATTERN = /^[^@/?#%\\\s]+@[^@/?#%\\\s]+$/;

export function isMailboxAddress(address: string): boolean {
  return ADDRESS_PATTERN.test(address);
}
