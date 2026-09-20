/**
 * Pins the process timezone BEFORE any test file's top-level code runs, which is the only
 * place a TZ pin takes effect: a `process.env.TZ = '...'` written inside an `it()` never
 * reaches V8's date cache in time and silently does nothing. Vitest evaluates every
 * `setupFiles` entry before it imports a test file, so this assignment lands before any
 * module-scope date computation the suite depends on.
 *
 * A POSITIVE-offset zone is what makes a period-boundary guard real: under UTC a local-time
 * date and its UTC serialisation agree, so the defect the guard checks for is invisible.
 * Europe/Madrid is this project's own zone, so pinning it changes nothing on a developer
 * machine and protects the suite anywhere else.
 */
process.env.TZ = 'Europe/Madrid';
