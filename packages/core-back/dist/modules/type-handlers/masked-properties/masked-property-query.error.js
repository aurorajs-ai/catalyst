"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaskedPropertyQueryError = void 0;
const common_1 = require("@nestjs/common");
/**
 * A translated 403 — never the generic 500 `QueryDslError` would surface as (design D6). Follows
 * the body shape `drizzle-base.repository.ts` already emits for `Errors.UniqueConstraint`
 * (`mapUniqueConstraintError`), and the same warning that shape carries: NEVER copy a driver
 * message or any fragment of the stored value into `message` — the client-facing detail travels
 * only in `translation` + `params`.
 */
class MaskedPropertyQueryError extends common_1.ForbiddenException {
    constructor({ property, aggregate }) {
        super({
            statusCode: 403,
            error: 'Forbidden',
            message: `Query on masked property "${property}" of ${aggregate} is not allowed.`,
            translation: 'Errors.MaskedPropertyNotQueryable',
            params: { property, aggregate },
        });
    }
}
exports.MaskedPropertyQueryError = MaskedPropertyQueryError;
//# sourceMappingURL=masked-property-query.error.js.map