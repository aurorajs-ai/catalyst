## REMOVED Requirements

### Requirement: Seeder upsert uses the Drizzle conflict target

**Reason**: The generator no longer emits a bounded-context seeder. Each bounded context declares its
bounded context and permissions, and the IAM collector performs the upsert.

**Migration**: The `bounded-context-declaration` capability now specifies the conflict target (`root`
for bounded contexts, `name` for permissions) and the update fields, in its requirement "IAM registers
every declared bounded context and permission at boot". Provide the declaration in `<bc>.module.ts`.
Then delete any leftover `@api/<bc>/<bc>.seeder.ts` that registered only the bounded context and its
permissions.
