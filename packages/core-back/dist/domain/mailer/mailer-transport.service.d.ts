/**
 * Fallback shape of a nodemailer transport spec: a connection URL, or an options object.
 *
 * Only the DEFAULT of the type parameter below. A consumer that depends on
 * `@nestjs-modules/mailer` should parameterise the service with the precise
 * `NonNullable<MailerOptions['transport']>` instead of relying on this.
 */
export type MailerTransport = string | Record<string, unknown>;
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
export declare abstract class MailerTransportService<TTransport = MailerTransport> {
    abstract getTransport(): TTransport;
}
//# sourceMappingURL=mailer-transport.service.d.ts.map