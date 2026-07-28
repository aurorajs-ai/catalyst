"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DrizzleCriteriaConfigModule = void 0;
const common_1 = require("@nestjs/common");
const persistence_1 = require("../../../domain/persistence");
const drizzle_criteria_1 = require("./drizzle.criteria");
/**
 * The documented `ICriteria` → `DrizzleCriteria` DI swap point.
 *
 * STILL NOT ACTIVATED as of F5: the consumer's `CriteriaConfigModule`
 * (`backend/src/@aurora/modules/criteria/criteria-config.module.ts`) wires
 * `DrizzleCriteria` directly (registered under both its own class token AND
 * the `ICriteria` port token via `useExisting`) instead of importing this
 * module — the generated Drizzle repositories inject the CONCRETE
 * `DrizzleCriteria` class, not the `ICriteria` abstraction (a CLI template
 * gap tracked as a follow-up, not this module's concern). Kept as the
 * documented swap point regardless — a future consumer wiring against the
 * `ICriteria` port directly can import this module verbatim.
 */
let DrizzleCriteriaConfigModule = class DrizzleCriteriaConfigModule {
};
exports.DrizzleCriteriaConfigModule = DrizzleCriteriaConfigModule;
exports.DrizzleCriteriaConfigModule = DrizzleCriteriaConfigModule = __decorate([
    (0, common_1.Module)({
        providers: [
            {
                provide: persistence_1.ICriteria,
                useClass: drizzle_criteria_1.DrizzleCriteria,
            },
        ],
        exports: [persistence_1.ICriteria],
    })
], DrizzleCriteriaConfigModule);
//# sourceMappingURL=drizzle-criteria-config.module.js.map