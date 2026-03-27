# WHERE Operators Reference

All examples use the `Operator` enum for type safety:

```typescript
import { Operator } from '@aurorajs.dev/core-common';
```

## Logical Operators

```typescript
// AND - All conditions must match
{
    where: {
        [Operator.and]: [
            { status: 'PRODUCTION' },
            { year: { [Operator.gte]: 2020 } },
        ],
    },
}

// OR - Any condition must match
{
    where: {
        [Operator.or]: [
            { status: 'PRODUCTION' },
            { status: 'PREPRODUCTION' },
        ],
    },
}

// NOT - Negate condition
{
    where: {
        [Operator.not]: {
            deletedAt: { [Operator.is]: null },
        },
    },
}
```

## Equality & Nulls

```typescript
// Simple equality (implicit Operator.eq)
{ where: { id: 'uuid-here' } }

// Explicit equality
{ where: { id: { [Operator.eq]: 'uuid-here' } } }

// Not equal
{ where: { status: { [Operator.ne]: 'DISCLAIMER' } } }

// IS NULL / IS NOT NULL
{ where: { deletedAt: { [Operator.is]: null } } }
{ where: { deletedAt: { [Operator.is]: `${Operator.not}null` } } }
```

## Comparison Operators

```typescript
// Greater than
{ where: { year: { [Operator.gt]: 2020 } } }

// Greater than or equal
{ where: { year: { [Operator.gte]: 2020 } } }

// Less than
{ where: { year: { [Operator.lt]: 2025 } } }

// Less than or equal
{ where: { year: { [Operator.lte]: 2024 } } }

// Combined range
{
    where: {
        year: {
            [Operator.gte]: 2020,
            [Operator.lte]: 2024,
        },
    },
}
```

## Range Operators

```typescript
// BETWEEN (inclusive)
{ where: { year: { [Operator.between]: [2020, 2024] } } }

// NOT BETWEEN
{ where: { year: { [Operator.notBetween]: [2000, 2010] } } }
```

## Set Operators

```typescript
// IN - Value in list
{ where: { status: { [Operator.in]: ['PRODUCTION', 'PREPRODUCTION'] } } }

// NOT IN - Value not in list
{ where: { status: { [Operator.notIn]: ['DISCLAIMER', 'CONCEPTION'] } } }
```

## String Pattern Matching

```typescript
// LIKE - Case-sensitive pattern (% = wildcard)
{ where: { name: { [Operator.like]: '%Model%' } } }

// NOT LIKE
{ where: { name: { [Operator.notLike]: 'Admin%' } } }

// ILIKE - Case-insensitive pattern
{ where: { name: { [Operator.iLike]: '%roadster%' } } }

// NOT ILIKE
{ where: { name: { [Operator.notILike]: 'test%' } } }

// STARTS WITH - Convenience for LIKE "value%"
{ where: { name: { [Operator.startsWith]: 'Model' } } }

// ENDS WITH - Convenience for LIKE "%value"
{ where: { name: { [Operator.endsWith]: 'S' } } }

// SUBSTRING - Convenience for LIKE "%value%"
{ where: { name: { [Operator.substring]: 'Air' } } }

// REGEXP - Regular expression
{ where: { sku: { [Operator.regexp]: '^[A-Z]{3}-[0-9]+$' } } }

// IREGEXP - Case-insensitive regex
{ where: { sku: { [Operator.iRegexp]: 'abc' } } }
```

## Column Comparison

```typescript
// Compare with another column
{ where: { updatedAt: { [Operator.col]: 'createdAt' } } }
```

## Array Operators (PostgreSQL)

```typescript
// OVERLAP - Arrays have common elements
{ where: { tags: { [Operator.overlap]: ['react', 'node'] } } }

// CONTAINS - Array contains all specified elements
{ where: { tags: { [Operator.contains]: ['graphql'] } } }

// ANY - Value matches any array element
{ where: { roles: { [Operator.any]: ['admin', 'editor'] } } }
```
