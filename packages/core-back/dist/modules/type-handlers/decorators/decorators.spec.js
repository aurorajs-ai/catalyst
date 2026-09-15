"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const apply_schema_decorator_1 = require("./apply-schema.decorator");
const format_decorator_1 = require("./format.decorator");
const sanitize_decorator_1 = require("./sanitize.decorator");
describe('decorators with nested schemas (integration)', () => {
    describe('@Format with a relation entry', () => {
        const userSchema = [
            { name: 'id', type: 'id' },
            { name: 'password', type: 'password' },
        ];
        const accountSchema = [
            { name: 'id', type: 'id' },
            { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
        ];
        class AccountHandler {
            main() {
                return {
                    id: 'a1',
                    user: { id: 'u1', password: '$2b$10$hash' },
                };
            }
        }
        __decorate([
            (0, format_decorator_1.Format)(accountSchema),
            __metadata("design:type", Function),
            __metadata("design:paramtypes", []),
            __metadata("design:returntype", Object)
        ], AccountHandler.prototype, "main", null);
        it('masks the nested password in the return value', async () => {
            const handler = new AccountHandler();
            const result = await handler.main();
            const user = result.user;
            expect(user.id).toBe('u1');
            expect(user.password).toBeUndefined();
        });
    });
    describe('@ApplySchema with nested payload', () => {
        const userSchema = [
            { name: 'name', type: 'varchar' },
            { name: 'password', type: 'password' },
        ];
        const accountSchema = [
            { name: 'email', type: 'varchar' },
            { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
        ];
        class AccountHandler {
            main(payload) {
                this.received = payload;
                return {
                    email: payload.email,
                    user: payload.user,
                };
            }
        }
        __decorate([
            (0, apply_schema_decorator_1.ApplySchema)({ schema: accountSchema, operation: 'create' }),
            __metadata("design:type", Function),
            __metadata("design:paramtypes", [Object]),
            __metadata("design:returntype", Object)
        ], AccountHandler.prototype, "main", null);
        it('sanitizes both levels on the way in and formats both levels on the way out', async () => {
            const handler = new AccountHandler();
            const result = await handler.main({
                email: '  root@example.com  ',
                user: { name: '  Bob  ', password: 'super-secret' },
            });
            // in-bound: varchar trimmed at both levels, password hashed at nested level
            const captured = handler.received;
            expect(captured.email).toBe('root@example.com');
            const capturedUser = captured.user;
            expect(capturedUser.name).toBe('Bob');
            expect(typeof capturedUser.password).toBe('string');
            expect(capturedUser.password.startsWith('$2')).toBe(true);
            // out-bound: password masked on the response
            const responseUser = result.user;
            expect(responseUser.password).toBeUndefined();
        });
    });
    describe('@Sanitize with a nested validation error', () => {
        const userSchema = [
            { name: 'password', type: 'password', rules: { minLength: 8 } },
        ];
        const accountSchema = [
            { name: 'email', type: 'varchar' },
            { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
        ];
        class AccountHandler {
            main(payload) {
                return payload;
            }
        }
        __decorate([
            (0, sanitize_decorator_1.Sanitize)({ schema: accountSchema, operation: 'create' }),
            __metadata("design:type", Function),
            __metadata("design:paramtypes", [Object]),
            __metadata("design:returntype", Object)
        ], AccountHandler.prototype, "main", null);
        it('throws a BadRequestException from the decorator with a dot-path message', async () => {
            const handler = new AccountHandler();
            expect.assertions(3);
            try {
                await handler.main({
                    email: 'x@y.z',
                    user: { password: 'short' },
                });
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message).toHaveLength(1);
                expect(response.message[0]).toMatch(/^user\.password: /);
            }
        });
    });
    describe('readonly rejection only reaches DECORATED methods (non-editable-field-codegen, design D13/D16)', () => {
        const statusSchema = [
            { name: 'name', type: 'varchar' },
            {
                name: 'status',
                type: 'enum',
                nullable: false,
                enumOptions: ['PENDING', 'DONE'],
                readonly: true,
            },
        ];
        class UpdateByIdHandler {
            // Mirrors the generated HANDLER a client's REST/GraphQL request reaches.
            main(payload) {
                return payload;
            }
        }
        __decorate([
            (0, apply_schema_decorator_1.ApplySchema)({ schema: statusSchema, operation: 'update' }),
            __metadata("design:type", Function),
            __metadata("design:paramtypes", [Object]),
            __metadata("design:returntype", Object)
        ], UpdateByIdHandler.prototype, "main", null);
        it('the identical payload entering through a decorated handler is REJECTED', async () => {
            const handler = new UpdateByIdHandler();
            expect.assertions(2);
            try {
                await handler.main({ name: 'x', status: 'DONE' });
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message[0]).toMatch(/^status: /);
            }
        });
    });
    describe('the operation option on ApplySchema/Sanitize (add-create-only-property-semantics)', () => {
        const codeSchema = [
            { name: 'name', type: 'varchar' },
            { name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true },
        ];
        it("object-form @ApplySchema({ schema, operation: 'create' }) accepts a createOnly key", async () => {
            class CreateHandler {
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, apply_schema_decorator_1.ApplySchema)({ schema: codeSchema, operation: 'create' }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object]),
                __metadata("design:returntype", Object)
            ], CreateHandler.prototype, "main", null);
            const handler = new CreateHandler();
            const result = await handler.main({ name: 'x', code: 'C-1' });
            expect(result.code).toBe('C-1');
        });
        it("object-form @ApplySchema({ schema, operation: 'update' }) rejects a createOnly key", async () => {
            class UpdateHandler {
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, apply_schema_decorator_1.ApplySchema)({ schema: codeSchema, operation: 'update' }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object]),
                __metadata("design:returntype", Object)
            ], UpdateHandler.prototype, "main", null);
            const handler = new UpdateHandler();
            expect.assertions(2);
            try {
                await handler.main({ name: 'x', code: 'C-1' });
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message[0]).toMatch(/^code: /);
            }
        });
        it("object-form @Sanitize({ schema, operation: 'update' }) rejects a createOnly key", async () => {
            class UpdateHandler {
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, sanitize_decorator_1.Sanitize)({ schema: codeSchema, operation: 'update' }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object]),
                __metadata("design:returntype", Object)
            ], UpdateHandler.prototype, "main", null);
            const handler = new UpdateHandler();
            expect.assertions(1);
            try {
                await handler.main({ name: 'x', code: 'C-1' });
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
            }
        });
        // A regression that swapped which positional argument `operation`
        // gets threaded through (or that dropped it for any index but 0) would
        // have passed every existing test above — this test exercises `operation`
        // together with a non-zero `payloadIndex`.
        it('operation together with a non-zero payloadIndex rejects the createOnly key at the correct argument position', async () => {
            class UpdateHandler {
                main(_account, payload) {
                    return payload;
                }
            }
            __decorate([
                (0, sanitize_decorator_1.Sanitize)({ schema: codeSchema, payloadIndex: 1, operation: 'update' }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object, Object]),
                __metadata("design:returntype", Object)
            ], UpdateHandler.prototype, "main", null);
            const handler = new UpdateHandler();
            expect.assertions(2);
            try {
                await handler.main({ id: 'acc-1' }, { name: 'x', code: 'C-1' });
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message[0]).toMatch(/^code: /);
            }
        });
        // The `Array.isArray(payload)` bulk branch (sanitize.decorator.ts)
        // forwards `operation` per item via `.map(...)`.
        // A regression that forgot to forward `operation`
        // into the per-item `sanitizeRecord` call (defaulting every item to
        // 'create') would have passed every existing test above, since none of
        // them exercise the array shape at all.
        it('the Array.isArray bulk branch forwards operation to EVERY item — a createOnly key in ANY item is rejected', async () => {
            class BulkUpdateHandler {
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, sanitize_decorator_1.Sanitize)({ schema: codeSchema, operation: 'update' }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Array]),
                __metadata("design:returntype", Array)
            ], BulkUpdateHandler.prototype, "main", null);
            const handler = new BulkUpdateHandler();
            expect.assertions(2);
            try {
                await handler.main([{ name: 'a' }, { name: 'b', code: 'C-2' }]);
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message[0]).toMatch(/^code: /);
            }
        });
        it("the Array.isArray bulk branch accepts createOnly keys when operation is explicitly 'create'", async () => {
            class BulkCreateHandler {
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, sanitize_decorator_1.Sanitize)({ schema: codeSchema, operation: 'create' }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Array]),
                __metadata("design:returntype", Array)
            ], BulkCreateHandler.prototype, "main", null);
            const handler = new BulkCreateHandler();
            const result = await handler.main([
                { name: 'a', code: 'C-1' },
                { name: 'b', code: 'C-2' },
            ]);
            expect(result.map((item) => item.code)).toEqual(['C-1', 'C-2']);
        });
    });
    describe('the object form is mandatory and `operation` is required (add-create-only-property-semantics, design D1/D2)', () => {
        const codeSchema = [
            { name: 'name', type: 'varchar' },
            { name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true },
        ];
        // Compile-time-only assertions: no runtime check can express "this must
        // NOT compile". Each `@ts-expect-error` FAILS the type-check when the
        // guarded line still compiles — that is the only way to pin these two
        // requirements (design.md D8). The class bodies never execute; only
        // `tsc` (via ts-jest) evaluates them.
        it('rejects the array form and an omitted `operation` at compile time', () => {
            class ArrayFormApplySchemaHandler {
                // @ts-expect-error — the array form was removed from ApplySchema; only the options object compiles.
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, apply_schema_decorator_1.ApplySchema)(codeSchema),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object]),
                __metadata("design:returntype", Object)
            ], ArrayFormApplySchemaHandler.prototype, "main", null);
            class ArrayFormSanitizeHandler {
                // @ts-expect-error — the array form was removed from Sanitize; only the options object compiles.
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, sanitize_decorator_1.Sanitize)(codeSchema),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object]),
                __metadata("design:returntype", Object)
            ], ArrayFormSanitizeHandler.prototype, "main", null);
            class MissingOperationApplySchemaHandler {
                // @ts-expect-error — `operation` is mandatory in ApplySchemaOptions.
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, apply_schema_decorator_1.ApplySchema)({ schema: codeSchema }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object]),
                __metadata("design:returntype", Object)
            ], MissingOperationApplySchemaHandler.prototype, "main", null);
            class MissingOperationSanitizeHandler {
                // @ts-expect-error — `operation` is mandatory in SanitizeOptions.
                main(_account, payload) {
                    return payload;
                }
            }
            __decorate([
                (0, sanitize_decorator_1.Sanitize)({ schema: codeSchema, payloadIndex: 1 }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object, Object]),
                __metadata("design:returntype", Object)
            ], MissingOperationSanitizeHandler.prototype, "main", null);
            // Reached only if the four classes above type-checked; the assertions
            // themselves are the four @ts-expect-error lines.
            expect(ArrayFormApplySchemaHandler).toBeDefined();
            expect(ArrayFormSanitizeHandler).toBeDefined();
            expect(MissingOperationApplySchemaHandler).toBeDefined();
            expect(MissingOperationSanitizeHandler).toBeDefined();
        });
    });
    describe('a createOnly key reached through a relation is rejected on an update through the parent (acceptance criterion #4)', () => {
        // The parent declares NO createOnly property of its own — the runtime
        // recursion (sanitize-record.function.ts:174/:184) forwards the SAME
        // `operation` scalar into the relation, at every depth, without
        // recomputing it. This is the defect this change exists for: the old
        // generation-time gate (`hasCreateOnlyProperties`) only inspected the
        // aggregate's OWN properties and would have emitted the array form here,
        // silently defaulting to 'create' and accepting the child's frozen key.
        const childSchema = [
            { name: 'name', type: 'varchar' },
            { name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true },
        ];
        describe('cardinality: "one"', () => {
            const parentSchema = [
                { name: 'label', type: 'varchar' },
                { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
            ];
            class ParentHandler {
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, apply_schema_decorator_1.ApplySchema)({ schema: parentSchema, operation: 'update' }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object]),
                __metadata("design:returntype", Object)
            ], ParentHandler.prototype, "main", null);
            it("rejects the nested child's createOnly key, dot-pathed under the relation name", async () => {
                const handler = new ParentHandler();
                expect.assertions(2);
                try {
                    await handler.main({ label: 'x', child: { name: 'a', code: 'C-1' } });
                }
                catch (error) {
                    expect(error).toBeInstanceOf(common_1.BadRequestException);
                    const response = error.getResponse();
                    expect(response.message[0]).toMatch(/^child\.code: /);
                }
            });
        });
        describe('cardinality: "many"', () => {
            const parentSchema = [
                { name: 'label', type: 'varchar' },
                { name: 'children', type: 'relation', cardinality: 'many', target: () => childSchema },
            ];
            class ParentHandler {
                main(payload) {
                    return payload;
                }
            }
            __decorate([
                (0, apply_schema_decorator_1.ApplySchema)({ schema: parentSchema, operation: 'update' }),
                __metadata("design:type", Function),
                __metadata("design:paramtypes", [Object]),
                __metadata("design:returntype", Object)
            ], ParentHandler.prototype, "main", null);
            it('rejects a createOnly key on any item, with the array index in the dot-path', async () => {
                const handler = new ParentHandler();
                expect.assertions(2);
                try {
                    await handler.main({
                        label: 'x',
                        children: [{ name: 'a' }, { name: 'b', code: 'C-2' }],
                    });
                }
                catch (error) {
                    expect(error).toBeInstanceOf(common_1.BadRequestException);
                    const response = error.getResponse();
                    expect(response.message[0]).toMatch(/^children\[1\]\.code: /);
                }
            });
        });
    });
});
//# sourceMappingURL=decorators.spec.js.map