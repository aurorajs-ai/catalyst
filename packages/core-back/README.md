# @aurorajs.dev/core-back

Shared TypeScript library for Aurora backend projects. Provides the DDD and CQRS building blocks
that NestJS applications generated with Aurora compile against: value objects, repository and bus
contracts, the query DSL, decorators, and the Drizzle persistence layer.

It is a library, not a standalone application.

## Installation

```bash
npm install @aurorajs.dev/core-back
```

The package is native ESM and has no CommonJS entry point. NestJS, Drizzle and the other runtime
libraries are peer dependencies; `package.json` lists the supported ranges.

## License

[Apache License 2.0](LICENSE)
