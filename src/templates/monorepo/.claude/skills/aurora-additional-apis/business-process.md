# Business Process APIs

Additional APIs for domain operations, specific data queries, validation checks,
and any endpoint that requires dedicated business logic beyond standard CRUD.

---

## When to Apply

- **Domain operations**: approve, reject, cancel, provision, change status
- **Specific data queries**: get operators, get users by role, check uniqueness
- **Validation checks**: check unique email, check password
- **Side-effect operations**: send email, reset password, trigger external
  service
- **Cross-aggregate operations**: update account + user in one action

**Key principle**: Each business process API gets its **own handler** with
custom logic, unlike tenant APIs which reuse CRUD handlers.

---

## YAML Definition

```yaml
additionalApis:
  # State transition
  - path: production-planning/order/approve
    resolverType: mutation
    httpMethod: post

  # Validation query
  - path: iam/account/check-unique-email
    resolverType: query
    httpMethod: post

  # Side-effect mutation
  - path: iam/user/forgot-password
    resolverType: mutation
    httpMethod: post

  # Cross-aggregate update
  - path: iam/account/update-me
    resolverType: mutation
    httpMethod: post
```

---

## Backend Implementation

### Generated Files

For each business process API, Aurora generates 3 files + registrations:

```
src/@api/<bc>/<module>/
├── controllers/<bc>-<operation>-<module>.controller.ts
├── resolvers/<bc>-<operation>-<module>.resolver.ts
├── handlers/<bc>-<operation>-<module>.handler.ts
├── graphql/<bc>-<module>.graphql          # Updated: new Query/Mutation entry
└── index.ts                                # Updated: exports + arrays
```

### Handler Patterns

The handler is where your business logic lives. There are two approaches
depending on complexity:

#### Approach A: Logic Directly in @api Handler

For **simple operations** (validation checks, specific queries):

```typescript
// handlers/iam-check-unique-email-account.handler.ts
@Injectable()
export class IamCheckUniqueEmailAccountHandler {
  constructor(private readonly queryBus: IQueryBus) {}

  async main(email: string, avoidEmails: string[] = []): Promise<boolean> {
    const account = await this.queryBus.ask(
      new IamFindAccountQuery({
        where: {
          [Operator.and]: [
            { email },
            { email: { [Operator.notIn]: avoidEmails } },
            { email: { [Operator.ne]: null } },
          ],
        },
      }),
    );

    return !account;
  }
}
```

#### Approach B: Delegate to @app Command (RECOMMENDED for domain operations)

For **complex domain operations** (state transitions, cross-aggregate,
side-effects):

```typescript
// @api handler — thin dispatcher
@Injectable()
export class ProductionPlanningApproveOrderHandler {
  constructor(private readonly commandBus: ICommandBus) {}

  async main(payload: ApproveOrderInput, timezone?: string): Promise<boolean> {
    await this.commandBus.dispatch(
      new ApproveOrderByIdCommand(payload, { timezone }),
    );
    return true;
  }
}

// @app command handler — business logic here
@CommandHandler(ApproveOrderByIdCommand)
export class ApproveOrderByIdCommandHandler {
  constructor(
    private readonly repository: IOrderRepository,
    private readonly service: ApproveOrderByIdService,
  ) {}

  async execute(command: ApproveOrderByIdCommand): Promise<void> {
    /* #region AI-generated code */
    const order = await this.repository.findById(
      new OrderId(command.payload.id),
    );

    if (order.status.value !== 'PENDING') {
      throw new BadRequestException('Only PENDING orders can be approved');
    }
    /* #endregion AI-generated code */

    await this.service.main(command.payload, command.cQMetadata);
  }
}
```

**When to use which approach:**

```
Is it a read-only check or simple query?
├─ YES → Approach A (logic in @api handler)
│
└─ NO → Is it a domain operation that modifies state?
   ├─ YES → Approach B (delegate to @app Command + Handler + Service)
   └─ Does it orchestrate multiple commands?
      └─ YES → Approach B
```

### Controller Pattern

```typescript
@ApiTags('[production-planning] order')
@Controller('production-planning/order/approve')
@Auth('productionPlanning.order.approve')
export class ProductionPlanningApproveOrderController {
  constructor(
    private readonly handler: ProductionPlanningApproveOrderHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Approve a production order' })
  @ApiCreatedResponse({
    description: 'Order approved successfully',
    type: Boolean,
  })
  async main(
    @Body() payload: ApproveOrderDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, timezone);
  }
}
```

### Resolver Pattern

```typescript
@Resolver()
@Auth('productionPlanning.order.approve')
export class ProductionPlanningApproveOrderResolver {
  constructor(
    private readonly handler: ProductionPlanningApproveOrderHandler,
  ) {}

  @Mutation('productionPlanningApproveOrder')
  async main(
    @Args('payload') payload: ApproveOrderInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, timezone);
  }
}
```

### GraphQL Schema

Aurora adds the entry to the `.graphql` file:

```graphql
type Mutation {
  # ... standard CRUD mutations ...

  # additionalApis
  productionPlanningApproveOrder(
    payload: ProductionPlanningUpdateOrderByIdInput!
    constraint: QueryStatement
  ): Boolean!
}
```

For queries:

```graphql
type Query {
  # ... standard CRUD queries ...

  # additionalApis
  iamCheckUniqueEmailAccount(
    email: GraphQLString!
    avoidEmails: [GraphQLString]
  ): Boolean!
}
```

### @Auth Permission Convention

Business process APIs use **specific permission strings** distinct from CRUD:

| Operation Type   | Permission Pattern                  | Example                                         |
| ---------------- | ----------------------------------- | ----------------------------------------------- |
| State transition | `bc.module.action`                  | `productionPlanning.order.approve`              |
| Validation check | `bc.module.get` or multi-permission | `iam.account.get`, `iam.accountSettings.update` |
| Self-update      | `bc.moduleSettings.update`          | `iam.accountSettings.update`                    |
| Public endpoint  | No `@Auth()` decorator              | `forgot-password`, `reset-password`             |

Multi-permission example:

```typescript
@Auth('iam.account.get', 'iam.accountSettings.update')
```

---

## Frontend Implementation

### GraphQL File (`*.graphql.ts`)

Aurora generates query/mutation constants at the end of the file, marked with
comments:

```typescript
// Queries additionalApis
export const checkUniqueEmailAccountQuery = gql`
  query IamCheckUniqueEmailAccount(
    $email: GraphQLString!
    $avoidEmails: [GraphQLString]
  ) {
    iamCheckUniqueEmailAccount(email: $email, avoidEmails: $avoidEmails)
  }
`;

// Mutation additionalApis
export const updateMeAccountMutation = gql`
  mutation IamUpdateMeAccount($payload: IamUpdateMeAccountInput!) {
    iamUpdateMeAccount(payload: $payload)
  }
`;
```

**Naming convention:**

| YAML path                        | Export name                    | GraphQL operation name       |
| -------------------------------- | ------------------------------ | ---------------------------- |
| `iam/account/check-unique-email` | `checkUniqueEmailAccountQuery` | `IamCheckUniqueEmailAccount` |
| `iam/account/update-me`          | `updateMeAccountMutation`      | `IamUpdateMeAccount`         |
| `iam/user/forgot-password`       | `forgotPasswordUserMutation`   | `IamForgotPasswordUser`      |

### Service File (`*.service.ts`)

Aurora generates service methods at the end of the file, marked with comments:

#### Query Method (returns specific data)

```typescript
// Queries additionalApis
checkUniqueEmailAccount({
    graphqlStatement = checkUniqueEmailAccountQuery,
    email = null,
    avoidEmails = [],
    headers = {},
}: {
    graphqlStatement?: DocumentNode;
    email?: string;
    avoidEmails?: string[];
    headers?: GraphQLHeaders;
} = {}): Observable<boolean>
{
    return this.graphqlService
        .client()
        .watchQuery<{
            iamCheckUniqueEmailAccount: boolean;
        }>({
            query: graphqlStatement,
            variables: {
                email,
                avoidEmails,
            },
            context: {
                headers,
            },
        })
        .valueChanges.pipe(
            first(),
            map(result => result.data.iamCheckUniqueEmailAccount),
        );
}
```

#### Mutation Method (modifies data)

```typescript
// Mutation additionalApis
updateMeAccount<T>({
    graphqlStatement = updateMeAccountMutation,
    object = null,
    headers = {},
}: {
    graphqlStatement?: DocumentNode;
    object?: IamUpdateAccountByIdInput;
    headers?: GraphQLHeaders;
} = {}): Observable<FetchResult<T>>
{
    return this.graphqlService.client().mutate({
        mutation: graphqlStatement,
        variables: {
            payload: object,
        },
        context: {
            headers,
        },
    });
}
```

**Key differences from standard CRUD methods:**

| Aspect      | Standard CRUD                                    | Business Process                           |
| ----------- | ------------------------------------------------ | ------------------------------------------ |
| Method name | `create()`, `findById()`, `pagination()`         | Custom: `checkUniqueEmail()`, `updateMe()` |
| Parameters  | Standard `query`, `constraint`                   | Custom: `email`, `password`, `avoidEmails` |
| Return type | Entity or `GridData<T>`                          | Often `boolean`, or custom types           |
| Variables   | `{ payload: object }` or `{ query, constraint }` | Custom per operation                       |

### Component Consumption

```typescript
// In a detail component
this.accountService
  .checkUniqueEmailAccount({
    email: this.fg.get('email').value,
    avoidEmails: [this.currentEmail],
  })
  .subscribe((isUnique) => {
    if (!isUnique) {
      this.fg.get('email').setErrors({ notUnique: true });
    }
  });
```

---

## Real-World Examples

### Example 1: Inherit Permissions (Role → Role)

**Purpose**: Copy permissions from parent role to child role.

```yaml
# iam/role.aurora.yaml
additionalApis:
  - path: iam/role/inherit-permissions-role
    resolverType: mutation
    httpMethod: post
```

**Handler logic**:

1. Fetch parent role with eager-loaded permissions
2. Fetch child role with eager-loaded permissions
3. Calculate delta (permissions in parent NOT in child)
4. If delta exists, dispatch bulk create command
5. Return `true`

### Example 2: Forgot Password (Public, Side-Effects)

**Purpose**: Public endpoint that sends password reset email.

```yaml
# iam/user.aurora.yaml
additionalApis:
  - path: iam/user/forgot-password
    resolverType: mutation
    httpMethod: post
```

**Handler logic**:

1. Search account by email OR username
2. Generate time-based token
3. Store token in user's `rememberToken` field
4. Send email asynchronously (fire-and-forget)
5. Always return `true` (no user enumeration)

**Security**: No `@Auth()` decorator — public endpoint.

### Example 3: Check Unique Email (Validation Query)

**Purpose**: Validate email uniqueness excluding current user's email.

```yaml
# iam/account.aurora.yaml
additionalApis:
  - path: iam/account/check-unique-email
    resolverType: query
    httpMethod: post
```

**Handler logic**: Query with `Operator.and` + `Operator.notIn` + `Operator.ne`,
return boolean.

---

## Checklist for Business Process APIs

- [ ] Define `additionalApis` entry in YAML with correct `resolverType` and
      `httpMethod`
- [ ] Regenerate backend: `aurora load back module -n=bc/module -ft`
- [ ] Regenerate frontend: `aurora load front module -n=bc/module -fw`
- [ ] Implement handler logic (Approach A or B based on complexity)
- [ ] Set appropriate `@Auth` permission on controller and resolver
- [ ] If domain operation → create Command + Handler + Service in `@app/`
- [ ] If public endpoint → remove `@Auth()` decorator
- [ ] Add permission to seeder and assign to roles
- [ ] Run Prettier on all modified files
