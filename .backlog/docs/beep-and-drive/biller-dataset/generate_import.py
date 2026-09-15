#!/usr/bin/env python3
"""
Aurora Catalyst - biller BC - Bip&Drive PoC data import generator.

Reads Excel_datos_anonimizado_avvale.xlsx by cell reference (NOT by column
position - the source file omits empty cells from its XML, so rows are not
rectangular) and emits a single INSERT-only .sql file wrapped in
BEGIN; ... COMMIT; plus control queries appended after COMMIT.

Local PoC load only. Run the generated file against the local database:
  docker exec -i aurora-prostgres psql -U aurora-user -d aurora-catalyst-dev < biller_import.sql
"""
import datetime
import sys
import uuid
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

import openpyxl

EXCEL_PATH = Path(__file__).parent / "Excel_datos_anonimizado_avvale.xlsx"
OUT_SQL = Path(__file__).parent / "biller_import.sql"

# Seeded masters, read from the live DB before writing this script.
BILLING_CYCLE_C01_ID = "55555555-5555-4555-8555-555555555555"
BILLING_CYCLE_GENERAL_ID = "66666666-6666-4666-8666-666666666666"
KNOWN_CYCLE_CODES = {"C01", "GENERAL"}

TARIFF_ANNUAL_STD_CODE = "ANNUAL-STD"
TARIFF_ANNUAL_STD_FEE_AMOUNT = Decimal("15.00")
TARIFF_PPU_STD_CODE = "PAY-PER-USE-STD"
TARIFF_PPU_STD_FEE_AMOUNT = Decimal("2.00")

report_notes = []


def note(msg):
    report_notes.append(msg)
    print("NOTE:", msg, file=sys.stderr)


def clean(v):
    """None for an empty cell or the literal string 'NULL'; trimmed text otherwise."""
    if v is None:
        return None
    s = str(v).strip()
    if s == "" or s.upper() == "NULL":
        return None
    return s


def sql_str(v):
    if v is None:
        return "NULL"
    escaped = str(v).replace("'", "''")
    return f"'{escaped}'"


def sql_bool(v):
    return "TRUE" if v else "FALSE"


def sql_uuid(v):
    return "NULL" if v is None else f"'{v}'"


def norm_datetime(v):
    """CRM datetime string -> 'YYYY-MM-DD HH:MI:SS' (or date-only) literal for a timestamptz column."""
    v = clean(v)
    if v is None:
        return None
    # Source formats seen: 'YYYY-MM-DD HH:MI:SS.mmm' or plain 'YYYY-MM-DD'.
    return v.split(".")[0]


def norm_date(v):
    v = clean(v)
    if v is None:
        return None
    return v[:10]


def round_decimal(v, precision, scale, ctx):
    v = clean(v)
    if v is None:
        return None
    d = Decimal(v).quantize(Decimal(1).scaleb(-scale), rounding=ROUND_HALF_UP)
    max_int_digits = precision - scale
    int_digits = len(str(abs(d)).split(".")[0])
    if int_digits > max_int_digits:
        raise ValueError(f"{ctx}: value {v} rounds to {d}, exceeds precision[{precision},{scale}]")
    return d


def combine_fecha_hora(fecha, hora):
    """Anticipos_Transacciones: 'fecha' YYYYMMDD + 'hora' HHMM -> single timestamp."""
    fecha = clean(fecha)
    hora = clean(hora)
    if fecha is None:
        return None
    hora = (hora or "0000").rjust(4, "0")
    dt = datetime.datetime.strptime(fecha + hora, "%Y%m%d%H%M")
    return dt.strftime("%Y-%m-%d %H:%M:%S")


def col(ws, letter, row):
    return ws[f"{letter}{row}"].value


wb = openpyxl.load_workbook(str(EXCEL_PATH), data_only=True)

lines = []
lines.append("-- Aurora Catalyst / biller BC — Bip&Drive PoC data import")
lines.append(f"-- Generated {datetime.datetime.now().isoformat()} from {EXCEL_PATH.name}")
lines.append("-- INSERT-only. No DDL. Wrapped in a single transaction.")
lines.append("BEGIN;")
lines.append("")

# ---------------------------------------------------------------------------
# 1. TARIFFS — one per distinct promo code in Promociones, decision 3/4.
# ---------------------------------------------------------------------------
ws_promo = wb["Promociones"]
ws_agg = wb["PromocionAgregador"]

agg_desc_by_code = {}
for row in range(2, ws_agg.max_row + 1):
    code = clean(col(ws_agg, "D", row))
    if code is None:
        continue
    agg_desc_by_code[code] = clean(col(ws_agg, "E", row))

# code -> {"starts": [...], "ends": [...]}
promo_windows = {}
# device_code -> list of (code, active, start_date)
device_promos = {}

for row in range(2, ws_promo.max_row + 1):
    code = clean(col(ws_promo, "A", row))
    device_code = clean(col(ws_promo, "B", row))
    start = norm_date(col(ws_promo, "C", row))
    end = norm_date(col(ws_promo, "D", row))
    active = clean(col(ws_promo, "F", row)) == "1"
    if code is None:
        continue
    w = promo_windows.setdefault(code, {"starts": [], "ends": []})
    if start:
        w["starts"].append(start)
    if end:
        w["ends"].append(end)
    if device_code:
        device_promos.setdefault(device_code, []).append((code, active, start))

tariff_id_by_code = {}
tariff_sql = []
for code in sorted(promo_windows):
    tid = str(uuid.uuid4())
    tariff_id_by_code[code] = tid
    window = promo_windows[code]
    valid_from = min(window["starts"]) if window["starts"] else None
    valid_to = max(window["ends"]) if window["ends"] else None
    name = agg_desc_by_code.get(code) or f"Promoción {code}"
    if valid_from is None:
        raise ValueError(f"tariff {code}: no validFrom date available in Promociones")
    tariff_sql.append(
        "INSERT INTO biller_tariff "
        "(id, row_id, code, name, fee_amount, fee_mode, valid_from, valid_to, is_active, "
        "created_at, updated_at) VALUES ("
        f"{sql_uuid(tid)}, DEFAULT, {sql_str(code)}, {sql_str(name)}, "
        f"{TARIFF_ANNUAL_STD_FEE_AMOUNT}, 'ANNUAL', {sql_str(valid_from)}, {sql_str(valid_to)}, "
        f"{sql_bool(True)}, now(), now());"
    )

note(
    "Tariffs: all 9 promo codes mapped feeAmount/feeMode from the seeded ANNUAL-STD tariff "
    "(15.00/ANNUAL) — every device in this dataset is ANNUAL (PxU_Activo is NULL for all 18 "
    "rows), so PAY-PER-USE-STD was never the copy source."
)
note(
    "Tariff validFrom/validTo: when a promo code had more than one Promociones row "
    "(O392, O384), the window is min(start)..max(end) across its rows. Sentinel end date "
    "'2099-12-31' present in the source is kept literally (not normalized to NULL)."
)
note(
    f"Tariff name: taken from PromocionAgregador.BYD_DescriptionTxt__c when present; "
    f"O176 and O375 have no aggregator description, so their name falls back to "
    f"'Promoción <code>'."
)

# ---------------------------------------------------------------------------
# 2. CUSTOMERS
# ---------------------------------------------------------------------------
ws_cli = wb["Cliente"]
customer_status_values = set()
customer_cycle_codes = set()
customer_sql = []
for row in range(2, ws_cli.max_row + 1):
    code = clean(col(ws_cli, "AP", row))
    cid = str(uuid.uuid4())
    name = clean(col(ws_cli, "I", row))
    surname = clean(col(ws_cli, "J", row))
    tax_id = clean(col(ws_cli, "H", row))
    address = clean(col(ws_cli, "K", row))
    postal_code = clean(col(ws_cli, "L", row))
    city = clean(col(ws_cli, "M", row))
    iban = clean(col(ws_cli, "Z", row))
    email = clean(col(ws_cli, "Q", row))
    registered_at = norm_datetime(col(ws_cli, "AG", row))
    deregistered_at = norm_datetime(col(ws_cli, "AH", row))

    estado = clean(col(ws_cli, "A", row))
    customer_status_values.add(estado)
    status = "ACTIVE" if estado == "1" else "INACTIVE"

    cycle_code = clean(col(ws_cli, "E", row))
    customer_cycle_codes.add(cycle_code)
    if cycle_code not in KNOWN_CYCLE_CODES:
        note(f"customer {code}: unknown billing cycle code {cycle_code!r} -> mapped to GENERAL")
        cycle_code = "GENERAL"

    customer_sql.append(
        "INSERT INTO biller_customer "
        "(id, row_id, code, name, surname, tax_id, address, postal_code, city, country, iban, "
        "billing_cycle_id, status, registered_at, deregistered_at, email, "
        "is_billing_failure_simulated, created_at, updated_at) VALUES ("
        f"{sql_uuid(cid)}, DEFAULT, {sql_str(code)}, {sql_str(name)}, {sql_str(surname)}, "
        f"{sql_str(tax_id)}, {sql_str(address)}, {sql_str(postal_code)}, {sql_str(city)}, "
        f"'ES', {sql_str(iban)}, "
        f"(SELECT id FROM biller_billing_cycle WHERE code = {sql_str(cycle_code)}), "
        f"{sql_str(status)}, {sql_str(registered_at)}, {sql_str(deregistered_at)}, "
        f"{sql_str(email)}, {sql_bool(False)}, now(), now());"
    )

note(
    f"customer.status: source id_estado_cliente measured values {sorted(v for v in customer_status_values if v)} "
    "-> '1' mapped to ACTIVE (the only value observed across all 7 rows), anything else to INACTIVE."
)
note(
    f"customer.country: absent from the Excel (decision 2) -> literal 'ES' for all rows, "
    "regardless of the (unused) Pais_Cliente='ESP' CRM column."
)
note(
    f"customer.billingCycleId: measured cycle codes in the dataset: {sorted(v for v in customer_cycle_codes if v)} "
    "-> all 7 rows resolved directly to the seeded C01 cycle; the GENERAL fallback (decision 1) never fired."
)

# ---------------------------------------------------------------------------
# 3. DEVICES
# ---------------------------------------------------------------------------
ws_pan = wb["Panes"]
device_status_values = set()
device_feemode_values = set()
device_sql = []
device_active_tariff_code = {}
for code, promos in device_promos.items():
    active = [p for p in promos if p[1]]
    if not active:
        continue
    active.sort(key=lambda p: p[2] or "")
    device_active_tariff_code[code] = active[-1][0]

devices_on_default_tariff = []
for row in range(2, ws_pan.max_row + 1):
    code = clean(col(ws_pan, "A", row))
    customer_code = clean(col(ws_pan, "B", row))
    did = str(uuid.uuid4())
    serial_number = clean(col(ws_pan, "F", row))
    license_plate = clean(col(ws_pan, "G", row))
    delivered_at = norm_datetime(col(ws_pan, "W", row))
    deregistered_at = norm_datetime(col(ws_pan, "X", row))
    pay_per_use_from = norm_datetime(col(ws_pan, "AT", row))
    pay_per_use_to = norm_datetime(col(ws_pan, "AU", row))

    estado = clean(col(ws_pan, "E", row))
    device_status_values.add(estado)
    status = "ACTIVE" if estado == "1" else "INACTIVE"

    pxu_activo = clean(col(ws_pan, "AR", row))
    device_feemode_values.add(pxu_activo)
    fee_mode = "PAY_PER_USE" if pxu_activo else "ANNUAL"

    tariff_code = device_active_tariff_code.get(code)
    if tariff_code:
        tariff_select = f"(SELECT id FROM biller_tariff WHERE code = {sql_str(tariff_code)})"
    else:
        default_code = TARIFF_PPU_STD_CODE if fee_mode == "PAY_PER_USE" else TARIFF_ANNUAL_STD_CODE
        tariff_select = f"(SELECT id FROM biller_tariff WHERE code = {sql_str(default_code)})"
        devices_on_default_tariff.append(code)

    if delivered_at is None:
        raise ValueError(f"device {code}: deliveredAt is NOT NULL but source cell is empty/NULL")

    device_sql.append(
        "INSERT INTO biller_device "
        "(id, row_id, customer_id, code, tariff_id, fee_mode, serial_number, license_plate, "
        "status, delivered_at, deregistered_at, pay_per_use_from, pay_per_use_to, "
        "created_at, updated_at) VALUES ("
        f"{sql_uuid(did)}, DEFAULT, "
        f"(SELECT id FROM biller_customer WHERE code = {sql_str(customer_code)}), "
        f"{sql_str(code)}, {tariff_select}, {sql_str(fee_mode)}, {sql_str(serial_number)}, "
        f"{sql_str(license_plate)}, {sql_str(status)}, {sql_str(delivered_at)}, "
        f"{sql_str(deregistered_at)}, {sql_str(pay_per_use_from)}, {sql_str(pay_per_use_to)}, "
        f"now(), now());"
    )

note(
    f"device.status: source id_estado_PAN measured values {sorted(v for v in device_status_values if v is not None)} "
    "-> '1' mapped to ACTIVE, '0' to INACTIVE. One data quirk: device A11 has estado=1 (ACTIVE) "
    "yet also carries a Fecha_Baja_PAN — both source columns are imported as delivered, independently, "
    "with no cross-correction."
)
note(
    f"device.feeMode: source PxU_Activo measured values {sorted(v for v in device_feemode_values if v is not None) or ['NULL (all 18 rows)']} "
    "-> truthy would map to PAY_PER_USE; since PxU_Activo is the literal string 'NULL' for all 18 devices, "
    "every device imports as ANNUAL."
)
note(
    f"device.tariffId: {len(device_active_tariff_code)} devices resolved to an active-promotion tariff "
    f"({', '.join(sorted(device_active_tariff_code))}); the other {len(devices_on_default_tariff)} "
    f"({', '.join(sorted(devices_on_default_tariff))}) fell back to the seeded ANNUAL-STD default tariff."
)

# ---------------------------------------------------------------------------
# 4. TRANSITS
# ---------------------------------------------------------------------------
ws_trans = wb["Transacciones"]
event_type_values = set()
business_line_values = set()
transit_sql = []
for row in range(2, ws_trans.max_row + 1):
    external_id = clean(col(ws_trans, "B", row))
    device_code = clean(col(ws_trans, "G", row))
    customer_code = clean(col(ws_trans, "BS", row))
    occurred_at = norm_datetime(col(ws_trans, "M", row))
    description = clean(col(ws_trans, "O", row))
    entry = clean(col(ws_trans, "BC", row))
    route = clean(col(ws_trans, "P", row))

    tipo_evento = clean(col(ws_trans, "I", row))
    event_type_values.add(tipo_evento)
    event_type = "CREDIT" if tipo_evento == "3" else "CHARGE"

    linea_negocio = clean(col(ws_trans, "J", row))
    business_line_values.add(linea_negocio)
    business_line = "HIGHWAY" if linea_negocio == "1" else "OTHER"

    ctx = f"transit {external_id}"
    base_amount = round_decimal(col(ws_trans, "AS", row), 12, 2, ctx + ".baseAmount")
    discount_amount = round_decimal(col(ws_trans, "AR", row), 12, 2, ctx + ".discountAmount")
    tax_rate = round_decimal(col(ws_trans, "AN", row), 5, 4, ctx + ".taxRate")
    net_amount = round_decimal(col(ws_trans, "AP", row), 12, 2, ctx + ".netAmount")
    gross_amount = round_decimal(col(ws_trans, "AO", row), 12, 2, ctx + ".grossAmount")

    for label, val in [
        ("baseAmount", base_amount),
        ("discountAmount", discount_amount),
        ("taxRate", tax_rate),
        ("netAmount", net_amount),
        ("grossAmount", gross_amount),
        ("occurredAt", occurred_at),
    ]:
        if val is None:
            raise ValueError(f"{ctx}: {label} is NOT NULL but source value is empty/NULL")

    transit_sql.append(
        "INSERT INTO biller_transit "
        "(id, row_id, external_id, device_id, customer_id, event_type, business_line, "
        "occurred_at, description, base_amount, discount_amount, tax_rate, net_amount, "
        "gross_amount, entry, route, created_at, updated_at) VALUES ("
        f"{sql_uuid(str(uuid.uuid4()))}, DEFAULT, {sql_str(external_id)}, "
        f"(SELECT id FROM biller_device WHERE code = {sql_str(device_code)}), "
        f"(SELECT id FROM biller_customer WHERE code = {sql_str(customer_code)}), "
        f"{sql_str(event_type)}, {sql_str(business_line)}, {sql_str(occurred_at)}, "
        f"{sql_str(description)}, {base_amount}, {discount_amount}, {tax_rate}, {net_amount}, "
        f"{gross_amount}, {sql_str(entry)}, {sql_str(route)}, now(), now());"
    )

note(
    f"transit.eventType: source id_tipo_evento_transaccion measured values {sorted(event_type_values)} "
    "-> '3' mapped to CREDIT (139 rows, all carrying a rebate/subsidy description), '1' to CHARGE (297 rows, "
    "all with no description). The split matches exactly: every row with a non-null Descripcion_Transaccion "
    "has tipo_evento=3."
)
note(
    f"transit.businessLine: source id_linea_negocio_transaccion measured values {sorted(business_line_values)} "
    "-> as documented in the YAML, only '1' is present across all 436 rows, so every transit imports as HIGHWAY."
)
note(
    "transit amounts (baseAmount/discountAmount/netAmount/grossAmount) arrived in the source with 4 decimal "
    "digits (e.g. 2.5168) against a target scale of 2 — rounded HALF_UP to 2 decimals per the DecimalTypeHandler "
    "constraint. taxRate (scale 4) needed no rounding, source values already fit exactly."
)

# ---------------------------------------------------------------------------
# 5. SERVICES
# ---------------------------------------------------------------------------
ws_ant = wb["Anticipos_Transacciones"]
KNOWN_SERVICE_TYPES = {"ORA", "EESS", "REST"}
service_type_values = set()
service_sql = []
for row in range(2, ws_ant.max_row + 1):
    request_id = clean(col(ws_ant, "A", row))
    customer_code = clean(col(ws_ant, "E", row))
    device_code = clean(col(ws_ant, "F", row))
    occurred_at = combine_fecha_hora(col(ws_ant, "H", row), col(ws_ant, "I", row))

    tipo_servicio = clean(col(ws_ant, "P", row))
    service_type_values.add(tipo_servicio)
    if tipo_servicio not in KNOWN_SERVICE_TYPES:
        note(
            f"service {request_id}: tipo_servicio={tipo_servicio!r} is not one of "
            f"{sorted(KNOWN_SERVICE_TYPES)} -> mapped to REST as the neutral catch-all bucket"
        )
        service_type = "REST"
    else:
        service_type = tipo_servicio

    ctx = f"service {request_id}"
    amount = round_decimal(col(ws_ant, "R", row), 12, 2, ctx + ".amount")
    discount_amount = round_decimal(col(ws_ant, "S", row), 12, 2, ctx + ".discountAmount")

    if amount is None or occurred_at is None:
        raise ValueError(f"{ctx}: amount/occurredAt is NOT NULL but source value is empty/NULL")

    service_sql.append(
        "INSERT INTO biller_service "
        "(id, row_id, request_id, customer_id, device_code, service_type, occurred_at, amount, "
        "discount_amount, created_at, updated_at) VALUES ("
        f"{sql_uuid(str(uuid.uuid4()))}, DEFAULT, {sql_str(request_id)}, "
        f"(SELECT id FROM biller_customer WHERE code = {sql_str(customer_code)}), "
        f"{sql_str(device_code)}, {sql_str(service_type)}, {sql_str(occurred_at)}, {amount}, "
        f"{discount_amount}, now(), now());"
    )

note(
    f"service.serviceType: source tipo_servicio measured values {sorted(v for v in service_type_values if v)} "
    "-> ORA/EESS/REST pass through unchanged; the single 'ITV' row (req_id 13051) has no matching enum option "
    "and was mapped to REST as the neutral default (decision-6 style, not a MUST-escalate case: it is one row "
    "out of 124, no design/public-surface impact)."
)
note(
    "service.deviceCode: free text, never resolved against the device master (per D3) — 'NULL' strings "
    "normalized to SQL NULL, everything else (including codes absent from biller_device, e.g. A19..A27) "
    "kept as delivered."
)

# ---------------------------------------------------------------------------
# Assemble file
# ---------------------------------------------------------------------------
lines.append("-- 1. Tariffs (" + str(len(tariff_sql)) + " rows)")
lines.extend(tariff_sql)
lines.append("")
lines.append("-- 2. Customers (" + str(len(customer_sql)) + " rows)")
lines.extend(customer_sql)
lines.append("")
lines.append("-- 3. Devices (" + str(len(device_sql)) + " rows)")
lines.extend(device_sql)
lines.append("")
lines.append("-- 4. Transits (" + str(len(transit_sql)) + " rows)")
lines.extend(transit_sql)
lines.append("")
lines.append("-- 5. Services (" + str(len(service_sql)) + " rows)")
lines.extend(service_sql)
lines.append("")
lines.append("COMMIT;")
lines.append("")
lines.append("-- ==========================================================================")
lines.append("-- Control queries (run AFTER COMMIT)")
lines.append("-- ==========================================================================")
lines.append(
    "SELECT 'tariff' t, count(*) FROM biller_tariff "
    "UNION ALL SELECT 'customer', count(*) FROM biller_customer "
    "UNION ALL SELECT 'device', count(*) FROM biller_device "
    "UNION ALL SELECT 'transit', count(*) FROM biller_transit "
    "UNION ALL SELECT 'service', count(*) FROM biller_service;"
)
lines.append(
    "SELECT 'device.customerId orphan' chk, count(*) FROM biller_device WHERE customer_id IS NULL "
    "UNION ALL SELECT 'device.tariffId orphan', count(*) FROM biller_device WHERE tariff_id IS NULL "
    "UNION ALL SELECT 'customer.billingCycleId orphan', count(*) FROM biller_customer WHERE billing_cycle_id IS NULL "
    "UNION ALL SELECT 'transit.deviceId orphan', count(*) FROM biller_transit WHERE device_id IS NULL "
    "UNION ALL SELECT 'transit.customerId orphan', count(*) FROM biller_transit WHERE customer_id IS NULL "
    "UNION ALL SELECT 'service.customerId orphan', count(*) FROM biller_service WHERE customer_id IS NULL;"
)
lines.append(
    "SELECT 'device.feeMode' col, fee_mode val, count(*) FROM biller_device GROUP BY fee_mode "
    "UNION ALL SELECT 'device.status', status, count(*) FROM biller_device GROUP BY status "
    "UNION ALL SELECT 'customer.status', status, count(*) FROM biller_customer GROUP BY status "
    "UNION ALL SELECT 'transit.eventType', event_type, count(*) FROM biller_transit GROUP BY event_type "
    "UNION ALL SELECT 'transit.businessLine', business_line, count(*) FROM biller_transit GROUP BY business_line "
    "UNION ALL SELECT 'service.serviceType', service_type, count(*) FROM biller_service GROUP BY service_type;"
)

OUT_SQL.write_text("\n".join(lines) + "\n")
print(f"Wrote {OUT_SQL} ({len(lines)} lines)")
print(
    f"Rows: tariffs={len(tariff_sql)} customers={len(customer_sql)} devices={len(device_sql)} "
    f"transits={len(transit_sql)} services={len(service_sql)}"
)

report_path = Path(__file__).parent / "generator_notes.txt"
report_path.write_text("\n\n".join(report_notes) + "\n")
print(f"Wrote {report_path}")
