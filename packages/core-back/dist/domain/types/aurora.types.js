"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromiseSettledResultStatus = exports.CoreSearchKeyLang = exports.AuditingSideEffectEvent = void 0;
var AuditingSideEffectEvent;
(function (AuditingSideEffectEvent) {
    AuditingSideEffectEvent["CREATED"] = "CREATED";
    AuditingSideEffectEvent["BULK_CREATED"] = "BULK_CREATED";
    AuditingSideEffectEvent["UPDATED"] = "UPDATED";
    AuditingSideEffectEvent["BULK_UPDATED"] = "BULK_UPDATED";
    AuditingSideEffectEvent["DELETED"] = "DELETED";
    AuditingSideEffectEvent["BULK_DELETED"] = "BULK_DELETED";
    AuditingSideEffectEvent["RESTORED"] = "RESTORED";
    AuditingSideEffectEvent["BULK_RESTORED"] = "BULK_RESTORED";
    AuditingSideEffectEvent["UPSERTED"] = "UPSERTED";
})(AuditingSideEffectEvent || (exports.AuditingSideEffectEvent = AuditingSideEffectEvent = {}));
var CoreSearchKeyLang;
(function (CoreSearchKeyLang) {
    CoreSearchKeyLang["ID"] = "id";
    CoreSearchKeyLang["IETF"] = "ietf";
    CoreSearchKeyLang["ISO6392"] = "iso6392";
    CoreSearchKeyLang["ISO6393"] = "iso6393";
})(CoreSearchKeyLang || (exports.CoreSearchKeyLang = CoreSearchKeyLang = {}));
var PromiseSettledResultStatus;
(function (PromiseSettledResultStatus) {
    PromiseSettledResultStatus["FULFILLED"] = "fulfilled";
    PromiseSettledResultStatus["REJECTED"] = "rejected";
})(PromiseSettledResultStatus || (exports.PromiseSettledResultStatus = PromiseSettledResultStatus = {}));
//# sourceMappingURL=aurora.types.js.map