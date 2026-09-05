/**
 * Pins the process timezone BEFORE the runtime starts, which is the only place a TZ pin takes
 * effect: jest's node environment replaces `process.env` with a detached plain object, so a
 * `process.env.TZ = '...'` written inside a test never reaches V8's date cache and silently does
 * nothing. Three specs in `biller/billing-run` were relying on exactly that, and the defect they
 * claimed to guard against — a period bound built in local time and then serialised as UTC —
 * passed all of them under `TZ=UTC`.
 *
 * A POSITIVE-offset zone is what makes those guards real: under UTC a local-time date and its UTC
 * serialisation agree, so the defect is invisible. Europe/Madrid is this project's own zone, so
 * pinning it changes nothing on a developer machine and protects the suite anywhere else.
 */
export default function globalSetup(): void {
  process.env.TZ = 'Europe/Madrid';
}
