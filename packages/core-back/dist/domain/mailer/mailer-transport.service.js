"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MailerTransportService = void 0;
/**
 * Contract for supplying the mail transport. Generic on purpose: core-back must NOT import
 * `MailerOptions` from `@nestjs-modules/mailer` just to annotate a return type. That import cost
 * this package a dependency for a TYPE ALONE, and it forked the peer tree — the package pulls
 * nunjucks, whose optional `chokidar ^3.3.0` peer resolved differently here than in the consumer,
 * splitting @nestjs-modules/mailer into two physical copies (scripts/check-peer-singleton.ts).
 *
 * The consumer owns that dependency, so the consumer supplies the precise type:
 *
 *   class MailerSMTPTransportService
 *     extends MailerTransportService<NonNullable<MailerOptions['transport']>> {}
 */
class MailerTransportService {
}
exports.MailerTransportService = MailerTransportService;
//# sourceMappingURL=mailer-transport.service.js.map