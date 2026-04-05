# Type Handlers

A type-based data processing system that automatically validates, sanitizes, and formats the values
of each entity field based on a field schema (FieldSchema).

## Problem it solves

In an application with many entities, each field has type-specific rules: a `varchar` must be
trimmed, a `password` must be hashed, a `timestamp` must be normalized to UTC on write and have
timezone applied on read, an `id` must be a valid UUID v4, etc.

Without Type Handlers, this logic is manually repeated in every handler of every CRUD operation.
With Type Handlers, you define the module schema **once** and the decorators apply the
transformations automatically.

## Architecture

```
                        FieldSchema (per module)
                              |
                              v
┌─────────────────────────────────────────────────────────┐
│                     DECORATORS                          │
│                                                         │
│  @Sanitize ──────> sanitizeRecord()  (INPUT: before)    │
│  @Format   ──────> formatRecord()    (OUTPUT: after)    │
│  @ApplySchema ──> combines both (Sanitize + Format)     │
└─────────────────────────────────────────────────────────┘
                              |
                              v
┌─────────────────────────────────────────────────────────┐
│              typeHandlers[field.type]                    │
│                                                         │
│  Aurora type → TypeHandler map                          │
│  { id, varchar, text, timestamp, password, ... }        │
│                                                         │
│  Each handler implements:                               │
│    validate?()  → throws if the value is invalid        │
│    sanitize?()  → transforms the value before saving    │
│    format?()    → transforms the value before returning │
└─────────────────────────────────────────────────────────┘
```

## Complete flow

### 1. INPUT direction (write: create, update)

```
Client request
       │
       ▼
  @Sanitize / @ApplySchema
       │
       ▼
  For each field in the FieldSchema:
       │
       ├── 1. Look up handler in typeHandlers[field.type]
       │
       ├── 2. handler.validate(value, options)
       │       → If it fails, accumulate the error
       │
       └── 3. handler.sanitize(value, options)
               → Replace the value in the payload
       │
       ▼
  If there are errors → throw BadRequestException with all messages
  If no errors → continue with the sanitized payload
       │
       ▼
  Original handler method executes (business logic)
```

**Concrete example** - Updating a Tag with `name = "  Hello  "`:

1. `VarcharTypeHandler.validate("  Hello  ")` → passes (is string, length ok)
2. `VarcharTypeHandler.sanitize("  Hello  ")` → returns `"Hello"` (trim)
3. The method receives the payload with `name: "Hello"`

### 2. OUTPUT direction (read: get, find, paginate)

```
  Original handler method executes
       │
       ▼
  @Format / @ApplySchema
       │
       ▼
  Detects the result shape:
       ├── Single object   → formatRecord(obj)
       ├── Array           → formatRecord() for each element
       └── Pagination      → formatRecord() for each .rows[]
       │
       ▼
  For each field in the FieldSchema:
       │
       ├── 1. Look up handler in typeHandlers[field.type]
       │
       └── 2. handler.format(value, options)
               → Replace the value in the result
       │
       ▼
  Returns the formatted result to the client
```

**Concrete example** - Getting a Tag with `createdAt = "2026-04-05T12:00:00.000Z"` and timezone `"America/Mexico_City"`:

1. `TimestampTypeHandler.format("2026-04-05T12:00:00.000Z", { timezone: "America/Mexico_City" })`
2. Returns `"4/5/2026, 7:00:00 AM"` (UTC-5)

### 3. BIDIRECTIONAL (create, update)

When an operation both receives and returns data, use `@ApplySchema`:

```
  @ApplySchema = @Sanitize + @Format

  Request → Sanitize(payload) → method() → Format(result) → Response
```

## Main components

### FieldSchema

Defines the fields of an entity and their rules. One is created **per module** in the domain directory:

```typescript
// backend/src/@app/iam/tag/domain/iam-tag.field-schema.ts
export const IamTagFieldSchema: FieldSchema[] = [
  { name: 'id',        type: 'id',        nullable: false },
  { name: 'name',      type: 'varchar',   maxLength: 64, nullable: false, rules: { minLength: 1 } },
  { name: 'createdAt', type: 'timestamp', nullable: true },
  { name: 'updatedAt', type: 'timestamp', nullable: true },
  { name: 'deletedAt', type: 'timestamp', nullable: true },
];
```

Each field can have:

| Property      | Type                | Description                                    |
| ------------- | ------------------- | ---------------------------------------------- |
| `name`        | `string`            | Field name in the payload                      |
| `type`        | `string`            | Aurora type (key in the `typeHandlers` map)     |
| `nullable`    | `boolean`           | Whether it accepts null/undefined              |
| `maxLength`   | `number`            | Maximum length (varchar, char, text)           |
| `enumOptions` | `string[]`          | Valid values for enum type                     |
| `decimals`    | `[number, number]`  | [precision, scale] for decimal type            |
| `rules`       | `Record<string, ?>` | Additional rules (minLength, etc.)             |

### TypeHandler

Interface that each type handler implements:

```typescript
interface TypeHandler {
  validate?(value: unknown, options?: TypeHandlerOptions): void;   // throws if invalid
  sanitize?(value: unknown, options?: TypeHandlerOptions): unknown; // transforms on input
  format?(value: unknown, options?: TypeHandlerOptions): unknown;   // transforms on output
}
```

All three methods are optional. If a handler doesn't need to sanitize (e.g., `BooleanTypeHandler`),
it simply doesn't implement `sanitize`.

### Decorators

| Decorator        | When it runs        | Typical use                          |
| ---------------- | ------------------- | ------------------------------------ |
| `@Sanitize`      | BEFORE the method   | Write-only operations                |
| `@Format`        | AFTER the method    | Read-only operations                 |
| `@ApplySchema`   | BEFORE and AFTER    | Read + write operations              |

### HandlerMeta

Object passed as the **last argument** of handler methods:

```typescript
interface HandlerMeta {
  timezone?: string;           // e.g., "America/Mexico_City"
  repositoryOptions?: { ... }; // repository options
  meta?: Record<string, ?>;    // extra data
}
```

The decorators automatically read `timezone` from the last argument and pass it to the handlers.

## Available handlers

| Type        | validate             | sanitize              | format              |
| ----------- | -------------------- | --------------------- | ------------------- |
| `id`        | UUID v4              | lowercase + trim      | -                   |
| `varchar`   | string + maxLength   | trim                  | -                   |
| `text`      | string               | trim                  | -                   |
| `char`      | string + maxLength   | trim                  | -                   |
| `password`  | string + minLength   | bcrypt hash           | returns `undefined` |
| `int`       | integer              | -                     | -                   |
| `smallint`  | integer + range      | -                     | -                   |
| `bigint`    | number/string        | -                     | -                   |
| `decimal`   | precision + scale    | -                     | -                   |
| `boolean`   | boolean              | -                     | -                   |
| `date`      | valid date           | -                     | -                   |
| `timestamp` | valid date           | normalize to UTC ISO  | apply timezone      |
| `enum`      | value in options     | -                     | -                   |
| `json`      | -                    | -                     | -                   |
| `jsonb`     | -                    | -                     | -                   |
| `array`     | is array             | -                     | -                   |

## Usage in handlers

### Read-only (get, find, paginate)

```typescript
@Injectable()
export class IamGetTagsHandler {
  constructor(private readonly getService: IamGetTagsService) {}

  @Format(IamTagFieldSchema)
  async main(query?, constraint?, meta?: HandlerMeta): Promise<IamTag[]> {
    return await this.getService.main(query, constraint, meta);
  }
}
```

### Write + read (create, update)

```typescript
@Injectable()
export class IamUpdateTagByIdHandler {
  constructor(...) {}

  @ApplySchema(IamTagFieldSchema)
  async main(payload, constraint?, meta?: HandlerMeta): Promise<IamTag> {
    // payload is already sanitized here
    // the result is formatted before being returned
  }
}
```

### Non-standard payload position

If the payload is not the first argument, specify it with `payloadIndex`:

```typescript
@ApplySchema({ schema: MyFieldSchema, payloadIndex: 1 })
async main(otherArg, payload, meta?: HandlerMeta) { }
```

## How to add a new type

1. Create the handler in `handlers/my-type.type-handler.ts` implementing `TypeHandler`
2. Register it in `type-handlers.ts` by adding a line to the map:
   ```typescript
   export const typeHandlers: Record<string, TypeHandler> = {
     // ... existing
     myType: MyTypeTypeHandler,
   };
   ```
3. Export it in `index.ts`

## How to create a FieldSchema for a new module

1. Create the file at `@app/<bounded-context>/<module>/domain/<module>.field-schema.ts`
2. Import `FieldSchema` from `@aurora/services/type-handlers`
3. Define the array with the fields and their types according to the `*.aurora.yaml`
4. Use the `@Format`, `@Sanitize`, or `@ApplySchema` decorators in the module's handlers
