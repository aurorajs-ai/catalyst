import type { IToolsKeyValueConfig } from '@bridges/tools/key-value/ports/index.js';
import type { Logger } from '@nestjs/common';

/**
 * V1 (design D5) — anti-escalation veto broadened from a single permission
 * (`oAuth.credential.impersonalize`) to a DENY-LIST of privilege-granting permissions (security
 * review finding F2, MEDIUM). The original check only refused impersonating another account that
 * could itself impersonate; it said nothing about an account that could mint equivalent privilege
 * by a different door — creating a new admin role, resetting another admin's password, minting a
 * new OAuth client/application. This module owns:
 *
 *   - `DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST` — the hard-coded list, also the FLOOR the
 *     operator-tunable override can never weaken (see below).
 *   - `permissionGrantsPrivilege` — the pure matching predicate (module-prefix minus the
 *     read-only `.access`/`.get` pair, plus a small number of exact/verb-level entries).
 *   - `resolveImpersonationPrivilegeDenylist` — computes `FLOOR ∪ configured`, so the key-value
 *     override can only ADD entries, never remove ones the floor requires. Absence, a read error,
 *     or malformation all fall back to the floor itself.
 *
 * Deliberately NOT the strict "target's permissions must be a subset of the actor's" check
 * (design.md, "Risks" / D5's own out-of-scope note) — that compares two denormalized snapshots
 * and breaks the moment a role changes, producing a veto nobody can explain. A deny-list of KNOWN
 * privilege-granting permissions is coarser but stable and legible; the strict subset check
 * remains recorded as future hardening.
 *
 * **NEW-1 fix (security review, post-F2).** The broadened deny-list introduced a NEW hole: the
 * key-value key this module reads back (`oAuth.impersonation.privilegeDenylist`) lives in the
 * SAME `tools_key_value` table guarded by `tools.keyValue.create/update/upsert/delete`. Before
 * this fix, neither `tools.keyValue.` nor `oAuth.authorizationCode.` were denylisted, so a
 * compromised or careless impersonation of a target holding `tools.keyValue.update` could set this
 * very key to `[]` from INSIDE the impersonated session — and because the old resolver honored an
 * explicit empty array as "the operator's call to make", V1 became a permanent no-op for every
 * subsequent impersonation, forever, with no redeploy needed. `resolveImpersonationPrivilegeDenylist`
 * now computes a UNION (`FLOOR ∪ configured`) instead of a REPLACEMENT, so the stored value can add
 * coverage but can never remove the floor's. `tools.keyValue.` was added to the floor to close the
 * mutation path itself. `oAuth.authorizationCode.` was added for a related but independent reason
 * (RESIDUAL-2, MEDIUM): a target holding `oAuth.authorizationCode.create` could mint an
 * authorization-code row for any admin account and exchange it at `POST /api/o-auth/token` for a
 * FULL 1-hour access token plus a refresh token, with no `act` claim and an audit row logged as an
 * ordinary `AUTHORIZATION_CODE` grant — escaping both the 900s TTL and the impersonation trail that
 * V1 exists to enforce.
 *
 * **RESIDUAL-3 fix (security review, retraction, HIGH) — `oAuth.accessToken.` /
 * `oAuth.refreshToken.` were wrongly EXCLUDED; the comment claiming otherwise was wrong and is
 * corrected here.** The original comment argued JWT bearer validation is stateless — TRUE — and
 * concluded minting a row in either table therefore grants no additional access. That conclusion
 * does not follow, for two independent reasons the reviewer confirmed against the actual code:
 *
 *   1. **The refresh grant reads the row back.** `o-auth-create-token-refresh.service.ts` looks
 *      up the refresh row BY ITS `token` VALUE (attacker-chosen at insert time), loads the linked
 *      access row via `refreshRow.accessTokenId` (also attacker-chosen), checks only that the
 *      access row's `clientId` belongs to the authenticated application, and signs a full 1-hour
 *      access token PLUS a fresh refresh token — no `act` claim, audited as an ordinary
 *      `REFRESH_TOKEN` grant. A target holding `oAuth.refreshToken.create` can mint that row
 *      directly; stateless bearer validation is irrelevant to this path, because the row is never
 *      validated as a bearer credential — it is read by primary-key-shaped lookup instead.
 *   2. **The `token`/`code` column IS the credential, and it is stored in plaintext.** `token` is
 *      `type: 'text'` (unmasked) on both `o-auth-access-token.field-schema.ts` and
 *      `o-auth-refresh-token.field-schema.ts`. A target holding only `oAuth.accessToken.get` — no
 *      write permission at all — can read an unexpired admin's raw JWT back through the ordinary
 *      GraphQL/REST query surface and use it directly as a Bearer token: stateless validation
 *      never consults `isRevoked`, and since the row carries no `act` claim, V2 does not even
 *      apply to it — a full admin session outliving the 900s impersonation window on its own
 *      1-hour clock, with no impersonation trail for the escalation itself. `oAuth.refreshToken.get`
 *      is the same shape one step longer (read the token, replay it at `/token`).
 *
 * Both modules were added to the deny-list, PAIRED with exact `.get`/`.access` entries so the
 * read-only carve-out (`READ_ONLY_SUFFIXES`) does NOT apply to them: unlike every other
 * denylisted module, where reading a row exposes only metadata, the read verb IS the exposure
 * here. `oAuth.authorizationCode.get`/`.access` are covered the same way, for consistency — `code`
 * is `type: 'text'` too, and a code row is a credential artifact exactly like the other two.
 * PKCE (S256) does blunt a stolen code somewhat, since the verifier is never persisted, but that
 * caveat is about how hard the artifact is to use, not whether it is one — treating this module
 * differently from its two siblings would be an inconsistency nobody could explain later.
 *
 * OUT OF SCOPE (separate change, recorded in design.md D5 Risks/Follow-ups): masking `token`/
 * `code` on the read surface and storing refresh tokens hashed. That is a change to the o-auth
 * read contract, not to this deny-list — an audit UI should never hand back a usable credential,
 * but closing that hole belongs to whoever owns the read/storage contract, not to V1's veto list.
 */

/** Key-value key (tools BC) an operator can set to override the deny-list without a redeploy. */
export const IMPERSONATION_PRIVILEGE_DENYLIST_KEY = 'oAuth.impersonation.privilegeDenylist';

/**
 * Read-only permission suffixes that a module-prefix entry must NEVER match, even though they
 * share the module prefix. Verified against the actual seeded permission naming convention
 * (`backend/src/@app/iam/iam.seed.ts`, `backend/src/@app/o-auth/o-auth.seed.ts`): every module
 * consistently emits `.access` (menu/section gate) and `.get` (read) alongside the write verbs
 * `.create`/`.update`/`.upsert`/`.delete`. If a future module introduces a differently-named
 * read-only verb, it needs its own entry here — this list is an assumption about the CURRENT
 * seeded vocabulary, not a structural guarantee.
 */
const READ_ONLY_SUFFIXES = ['.access', '.get'];

/**
 * Default, hard-coded deny-list — the fallback used when the key-value override is absent,
 * unreadable, or malformed, AND the non-overridable FLOOR unioned into any configured override
 * (fail CLOSED, never to an empty list, never to LESS than this list — see
 * `resolveImpersonationPrivilegeDenylist`).
 *
 * Two entry shapes:
 *   - A MODULE PREFIX ending in `.` (e.g. `'iam.role.'`) matches every permission under that
 *     module EXCEPT the read-only pair — i.e. every current and future write verb. Preferred
 *     over enumerating each verb: shorter, and automatically covers a write verb added later.
 *   - An EXACT entry (no trailing `.`) matches only that literal permission name.
 *
 * Modules covered (verified against the real seeded names, nothing invented):
 *   - `oAuth.credential.impersonalize` — the founding veto, kept verbatim.
 *   - `iam.role.` / `iam.account.` / `iam.permission.` — full write surface. Creating a role,
 *     creating/promoting an account, or writing a permission is direct privilege-minting from
 *     inside the impersonated session.
 *   - `oAuth.client.` / `oAuth.application.` / `oAuth.credential.` — full write surface. Minting
 *     a new OAuth client, application, or credential row is the o-auth side of the same risk.
 *   - `iam.user.update` / `iam.user.upsert` / `iam.user.delete` — deliberately NARROWER than the
 *     full `iam.user.` prefix (create/get/access are NOT included). `update` and `upsert` can set
 *     `IamUser.password`, closing the password-reset takeover path onto another admin account.
 *     `delete` is live (the user is deleted before its account, see BR-IAM-ACCOUNT-024) and ends the
 *     target's sessions; the account delete is already covered by `iam.account.`. `.create` is
 *     excluded on purpose — new-account privilege already requires `iam.account.create`
 *     (denylisted above), so it would duplicate that coverage without closing a distinct gap.
 *   - `tools.keyValue.` — full write surface (NEW-1 fix). This is the table
 *     `resolveImpersonationPrivilegeDenylist` itself reads back on every request; without this
 *     entry, a target holding `tools.keyValue.update` could mutate THIS very deny-list from inside
 *     the impersonated session, turning V1 into a permanent no-op. Closing the mutation path is
 *     what makes the union-with-floor design in `resolveImpersonationPrivilegeDenylist` sound —
 *     the floor is worthless if the door to editing it is left open.
 *   - `oAuth.authorizationCode.` — full write surface (RESIDUAL-2 fix). A target holding
 *     `oAuth.authorizationCode.create` could insert a code bound to an arbitrary admin account and
 *     exchange it at the standard token endpoint for a full, non-impersonation access token AND a
 *     refresh token — escaping both the 900s TTL and the `act` audit trail V1 exists to enforce.
 *     Additionally covers `.get`/`.access` (RESIDUAL-3 fix, for consistency with the two entries
 *     below): `code` is an unmasked credential column, like `token` on the other two modules.
 *   - `oAuth.accessToken.` / `oAuth.refreshToken.` — full write surface PLUS `.get`/`.access`
 *     (RESIDUAL-3 fix, retraction — see the module doc comment above for the full exploit chains).
 *     The `token` column is `type: 'text'` (unmasked) on both, so the read verb alone hands back a
 *     usable JWT; the write verbs additionally let the refresh grant mint a full token pair from an
 *     attacker-inserted row. This is the one pair of modules in this list where the read-only
 *     carve-out does NOT apply — every other entry above only guards write verbs because reading
 *     those rows exposes metadata, not a credential.
 */
export const DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST: readonly string[] = [
  'oAuth.credential.impersonalize',
  'iam.role.',
  'iam.account.',
  'iam.permission.',
  'oAuth.client.',
  'oAuth.application.',
  'oAuth.credential.',
  'iam.user.update',
  'iam.user.upsert',
  'iam.user.delete',
  'tools.keyValue.',
  'oAuth.authorizationCode.',
  'oAuth.authorizationCode.get',
  'oAuth.authorizationCode.access',
  'oAuth.accessToken.',
  'oAuth.accessToken.get',
  'oAuth.accessToken.access',
  'oAuth.refreshToken.',
  'oAuth.refreshToken.get',
  'oAuth.refreshToken.access',
];

/**
 * The non-overridable FLOOR (NEW-1 fix): an alias of `DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST`,
 * named separately to make the intent at each call site explicit — "the list used when there is no
 * override" vs. "the list that survives every override, hostile or honest". The two are the SAME
 * array on purpose: the floor an operator's override can never weaken is exactly the shipped
 * default, nothing more curated and nothing less.
 */
export const IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR: readonly string[] =
  DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST;

/**
 * Pure predicate: does `permissionName` fall inside `denylist`? A module-prefix entry (ends in
 * `.`) matches every permission under it EXCEPT the read-only `.access`/`.get` pair; any other
 * entry matches only by exact equality.
 */
export function permissionGrantsPrivilege(
  permissionName: string,
  denylist: readonly string[],
): boolean {
  return denylist.some((entry) => {
    if (entry.endsWith('.')) {
      return (
        permissionName.startsWith(entry) &&
        !READ_ONLY_SUFFIXES.some((suffix) => permissionName.endsWith(suffix))
      );
    }
    return permissionName === entry;
  });
}

/**
 * Resolves the effective deny-list as `FLOOR ∪ configured` (NEW-1 fix). The operator-configured
 * override, when present and well-formed, can only ADD permissions on top of
 * `IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR` — it can never remove one the floor requires. FAILS
 * CLOSED — any absence, read error, or malformation (not an array, or an array containing a
 * non-string) returns the floor itself, never less.
 *
 * An explicitly configured EMPTY array (`[]`) is still honored as a deliberate, well-formed
 * override rather than treated as malformed — but under union semantics "add nothing" is all it
 * can mean now: `FLOOR ∪ [] === FLOOR`. This SUPERSEDES the previous design, where an empty array
 * REPLACED the default and silently disabled V1 for every permission not the operator's business
 * to weaken in the first place (NEW-1, see the module doc comment above for the exploit chain).
 */
export async function resolveImpersonationPrivilegeDenylist(
  toolsConfig: IToolsKeyValueConfig,
  logger: Logger,
): Promise<readonly string[]> {
  let configured: unknown;
  try {
    configured = await toolsConfig.getKeyValue(IMPERSONATION_PRIVILEGE_DENYLIST_KEY);
  } catch (error) {
    logger.warn(
      `[impersonation-privilege-denylist] failed to read key "${IMPERSONATION_PRIVILEGE_DENYLIST_KEY}" — ` +
        `falling back to the floor deny-list`,
      error instanceof Error ? error.stack : String(error),
    );
    return IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR;
  }

  if (configured === null || configured === undefined) {
    // Absent (never seeded a value, or isActive=false) — expected, not an error. No warning.
    return IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR;
  }

  if (Array.isArray(configured) && configured.every((entry) => typeof entry === 'string')) {
    // Union, not replacement: the configured list can only ADD to the floor. Deduped via Set so
    // the resulting list does not carry duplicate entries when the operator re-lists a floor
    // permission (harmless either way for `permissionGrantsPrivilege`, but keeps the list clean).
    return Array.from(new Set([...IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR, ...configured]));
  }

  logger.warn(
    `[impersonation-privilege-denylist] key "${IMPERSONATION_PRIVILEGE_DENYLIST_KEY}" is present ` +
      `but malformed (expected an array of strings) — falling back to the floor deny-list`,
  );
  return IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR;
}
