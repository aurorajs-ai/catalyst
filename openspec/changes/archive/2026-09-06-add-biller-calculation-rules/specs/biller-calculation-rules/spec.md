## Purpose

Defines what a customer's monthly invoice contains and why: when each of the two device fee modes is
due, how an early termination is refunded, how transits, services and one-off charges are aggregated
into the six summary concepts, how VAT is applied so the invoice balances, when a period produces no
invoice at all, and when its total comes out negative.

## ADDED Requirements

### Requirement: An annual device is charged its full fee in its anniversary month

A device whose fee mode is `ANNUAL` SHALL be charged the full `feeAmount` of its tariff exactly once a year, in the period whose month matches the month of the device's `deliveredAt`, and that fee SHALL never be prorated on charge.

The anniversary is the device's delivery date and nothing else (implements BR-BILLER-001). In every
other month of the year the device contributes no fee, only its transits and services. The amount
charged is the tariff's `feeAmount` as it stands, because the tariff already carries any commercial
discount (implements BR-BILLER-006), and because a device references exactly one tariff with no
assignment history (implements BR-BILLER-007).

#### Scenario: The anniversary month charges the whole year

- **WHEN** a period is billed for an annual device whose `deliveredAt` falls in the same calendar month as the period
- **THEN** the invoice carries a `Cuota de Servicio` concept for the tariff's full `feeAmount`, with no reduction for the days of the month already elapsed

#### Scenario: A month that is not the anniversary charges no fee

- **WHEN** a period is billed for an annual device whose `deliveredAt` falls in a different calendar month
- **THEN** the invoice carries no fee concept for that device, and only its transits, services and charges reach the invoice

#### Scenario: The delivery month is itself an anniversary

- **WHEN** the period being billed is the very month in which an annual device was delivered
- **THEN** the full annual fee is charged in that period, because the first anniversary is the delivery date itself

#### Scenario: The annual fee concept names the year it covers

- **WHEN** an annual fee is charged in a period
- **THEN** its concept names the twelve-month window the fee covers, starting at the period's own month, in the form `Cuota de Servicio (anual MM/AAAA – MM/AAAA)`

### Requirement: A pay-per-use device is charged a monthly fee only in a month it used a highway

A device whose fee mode is `PAY_PER_USE` SHALL be charged the `feeAmount` of its tariff as a monthly fee in every period in which it recorded at least one transit that is both on the `HIGHWAY` business line and of event type `CHARGE`, and SHALL be charged no fee in a period in which it recorded none.

One-off services — parking, fuel, restaurant — never trigger this fee, however many the customer
consumed. They are billed on their own account as consumption. The pay-per-use fee concept carries no
covered-window suffix, because it covers the month being billed.

The trigger requires BOTH conditions because the product definition states them together — "solo
tránsitos de autopista (`id_linea_negocio = 1`, `tipo_evento = 1`)" — and because a month whose only
highway movement is a rebate is not a month of use. A `CREDIT` transit is still billed, inside the
`Peajes Autopistas` concept; it simply does not, on its own, make the month chargeable.

#### Scenario: A month with a highway transit charges the monthly fee

- **WHEN** a period is billed for a pay-per-use device with at least one highway transit in it
- **THEN** the invoice carries a `Cuota de Servicio` concept for that device's tariff `feeAmount`, whatever the number of transits

#### Scenario: A month with no highway transit charges nothing

- **WHEN** a period is billed for a pay-per-use device with no highway transit in it
- **THEN** the invoice carries no fee concept for that device

#### Scenario: Services alone do not trigger the fee

- **WHEN** a period is billed for a pay-per-use device whose customer consumed one-off services but recorded no highway transit
- **THEN** the services are billed and the fee is not charged, because only a highway transit triggers it

#### Scenario: A highway rebate alone does not trigger the fee

- **WHEN** a period is billed for a pay-per-use device whose only highway transit is of event type `CREDIT`
- **THEN** that credit is billed inside the `Peajes Autopistas` concept and no fee concept is charged, because a month whose only highway movement is a rebate is not a month of use

#### Scenario: Annual and pay-per-use fees are two separate concepts

- **WHEN** a customer has an annual device in its anniversary month and a pay-per-use device with a highway transit in the same period
- **THEN** the invoice carries two fee concepts — the annual one with its covered window, the pay-per-use one without — and never merges them into one line

### Requirement: Registration and deregistration bound the fee obligation

A device SHALL accrue a fee only in a period that overlaps its subscription window, which opens on `deliveredAt` and closes on `deregisteredAt`, and a device deregistered before the period starts SHALL accrue no fee in that period.

A device deregistered part-way through a period still accrues that period's fee in full, in either fee
mode: no proration exists on charge. The only proration in the engine is the early-termination refund.

#### Scenario: A device deregistered before the period accrues no fee

- **WHEN** a period is billed for a device whose `deregisteredAt` is earlier than the period's first day
- **THEN** no fee concept is produced for that device, in either fee mode

#### Scenario: A device deregistered inside the period still pays that period

- **WHEN** a period is billed for a device whose `deregisteredAt` falls inside it, and whose fee is otherwise due that period
- **THEN** the fee is charged in full, with no reduction for the part of the month after the deregistration

#### Scenario: A device delivered after the period accrues no fee

- **WHEN** a period is billed for a device whose `deliveredAt` is later than the period's last day
- **THEN** no fee concept is produced for that device, because the obligation had not opened yet

### Requirement: An early termination refunds the unconsumed whole months of the annual fee

An annual device deregistered before completing the year it was charged for SHALL produce a negative refund concept in the period of its deregistration, for `feeAmount × (unconsumed months / 12)`, where the unconsumed months are the whole months remaining after the month of the deregistration.

The month in which the device is deregistered is **consumed**, not refunded. Counting runs from the
device's anniversary month, which is consumed too: an annual fee charged in January and a
deregistration in March leaves nine unconsumed months (April to December), not ten. This is the only
proration in the engine. `parameters.prorationBase` selects the unit it counts in: `MONTHLY`, the
default, counts whole months as described; `DAILY` counts the calendar days strictly after the
deregistration date up to the end of the annual window, over the days that window contains.

#### Scenario: A deregistration part-way through the year refunds the rest

- **WHEN** an annual device charged at its January anniversary is deregistered in March, and March is the period being billed
- **THEN** the invoice carries a negative `Devolución cuota` concept for nine twelfths of the tariff `feeAmount`, because March itself is not refunded

#### Scenario: The refund appears only in the period of the deregistration

- **WHEN** a period other than the one containing the device's `deregisteredAt` is billed
- **THEN** no refund concept is produced, however recently the device was deregistered

#### Scenario: A deregistration in the anniversary month refunds eleven twelfths

- **WHEN** an annual device is deregistered in the same calendar month as its anniversary, in a later year
- **THEN** the refund covers eleven twelfths of the fee, because the anniversary month itself is consumed

#### Scenario: The refund concept names the window it covers

- **WHEN** a refund is produced
- **THEN** its concept names the refunded window in the form `Devolución cuota (prorrateo dd/mm/aaaa – dd/mm/aaaa)`, and its amount is negative

#### Scenario: The proration base is read from the run's frozen parameters

- **WHEN** the same deregistration is billed under `prorationBase` `MONTHLY` and under `DAILY`
- **THEN** the two runs produce different refund amounts, each computed by the base frozen on its own run, and neither reads configuration at calculation time (implements BR-BILLER-012)

### Requirement: Transits of the period are always billed, whatever the device's lifecycle

Every transit recorded in the period SHALL be billed at the amount delivered by the motorway operator, whether or not its device was registered on the date of the transit or on the date of the run, and no transit amount SHALL be recomputed, rounded or re-signed by the calculation.

Deregistering a device stops its fee; it does not stop its consumption from being billed (implements
BR-BILLER-003). A motorway credit arrives already carrying a negative amount and is aggregated as it
stands, so it lowers the transit total without any sign handling of its own.

#### Scenario: A deregistered device's transits still reach the invoice

- **WHEN** a period is billed containing transits of a device deregistered months earlier
- **THEN** those transits are aggregated into the `Peajes Autopistas` concept exactly as any other transit, while the device accrues no fee

#### Scenario: A credit lowers the transit total

- **WHEN** a period contains a highway credit alongside ordinary highway transits
- **THEN** the `Peajes Autopistas` amount is the sum of them all, with the credit's negative amount reducing it, and no amount is altered on the way in

#### Scenario: The transit concept counts the devices that used a highway

- **WHEN** a period contains highway transits belonging to three different devices
- **THEN** the `Peajes Autopistas` concept reports three devices, whatever the number of transits

### Requirement: One-off charges are incorporated, never computed

Every pending one-off charge dated inside the period SHALL become its own invoice concept, named `Cargos adicionales – <concepto>`, for the exact amount the charge carries, and the calculation SHALL never derive, adjust or split that amount.

A charge is issued by the CRM face and priced there. The billing engine's whole responsibility is to
carry it into the invoice of its period. A charge is not attributed to a device count, because it may
be issued against the customer with no device at all.

#### Scenario: Each charge becomes one line

- **WHEN** a period contains two pending charges for the same customer
- **THEN** the invoice carries two `Cargos adicionales` concepts, one per charge, each naming its own concept text and carrying its own amount

#### Scenario: The charge amount is carried, not recomputed

- **WHEN** a charge of a given amount is billed
- **THEN** the concept's amount equals that amount exactly, with no adjustment of any kind

#### Scenario: A charge reports no device count

- **WHEN** a charge is billed
- **THEN** its concept reports a device count of zero, which the printed invoice renders as a dash, because a charge is not attributed to a set of devices

### Requirement: The invoice summary is six concepts in a fixed order

The invoice summary SHALL be composed of six concepts, always in this order: the service fee, the fee refund, the highway tolls, the parking and regulated-zone services, the other services, and the one-off charges.

The order is fixed by the printed invoice's specification, so it is a property of the result and not
an implementation convenience. Within the first concept the annual fee precedes the pay-per-use fee,
and within the last the charges follow the order of their charge dates, so two runs over the same data
produce byte-identical line sets. Each concept reports how many devices its amount was computed over
and how many source items it aggregated.

#### Scenario: Every concept present appears in the specified order

- **WHEN** a period produces a fee, a refund, transits, parking services, other services and a charge
- **THEN** the invoice's lines appear in that exact order, and the persisted sort of each line matches its position

#### Scenario: The order does not depend on the order the data arrived in

- **WHEN** the same period is billed twice with its transits, services and charges supplied in different orders
- **THEN** the two invoices carry identical lines in identical positions

#### Scenario: Parking and other services are two distinct concepts

- **WHEN** a period contains parking services and fuel or restaurant services
- **THEN** the parking services are aggregated into `Parkings / Zona regulada` and the rest into `Otros servicios`, never into one combined amount

### Requirement: A concept whose amount is zero is not emitted

A concept whose amount for the period comes out zero SHALL NOT appear on the invoice at all, rather than appearing with a zero amount.

The printed invoice shows only the lines that carry an amount, so a customer who consumed no parking
sees no parking line, and a customer in a non-anniversary month sees no fee line.

#### Scenario: A month with only transits carries only the transit concept

- **WHEN** a period produces highway transits and nothing else
- **THEN** the invoice carries exactly one summary line, and no zero-amount line for the fee, the refund, the services or the charges

#### Scenario: Amounts that cancel out are not emitted

- **WHEN** a period's transits and credits for a customer sum to exactly zero
- **THEN** no `Peajes Autopistas` line is emitted, because its amount is zero

### Requirement: VAT is computed over the invoice base and the invoice balances

The invoice's pre-tax base SHALL be the sum of its summary lines, its tax SHALL be `parameters.vatRate` applied to that base, and its gross total SHALL be the base plus that tax.

`parameters.vatRounding` decides where the rounding to two decimals happens: `TOTAL`, the default,
rounds once over the whole base; `LINE` rounds each line's tax and sums them. Both parameters are read
from the values frozen on the run (implements BR-BILLER-012). Every summary line carries the invoice's
own tax rate, including the toll line: a transit arrives with its own rate, but the summary shows the
net sum of the transits and one tax figure over the whole base, which is what the printed invoice does.
The invoice's balancing identity is always `gross total = base + tax`, never the sum of the lines'
gross amounts, which under `TOTAL` rounding may differ from it by at most one cent.

#### Scenario: The lines sum to the pre-tax base

- **WHEN** any invoice is produced
- **THEN** the sum of its lines' net amounts equals its pre-tax total exactly, and its gross total equals that pre-tax total plus its tax total

#### Scenario: Rounding once over the total

- **WHEN** a run is launched with its rounding parameter set to total and produces an invoice
- **THEN** the tax is the rate applied to the whole base and rounded once to two decimals

Total rounding is the product's default, but the engine never assumes it: a run launched with the
parameter missing or empty fails at launch naming the key, per BR-BILLER-012, because a silent
default here is a wrong invoice.

#### Scenario: Rounding per line is selectable

- **WHEN** the same data is billed under `vatRounding` `LINE`
- **THEN** each line's tax is rounded to two decimals and the invoice's tax total is their sum, which may differ from the total-rounded figure by a cent

#### Scenario: The toll line does not carry the operator's own tax rate

- **WHEN** a period contains transits delivered with a tax rate different from the invoice's rate
- **THEN** the `Peajes Autopistas` line reports the net sum of those transits and the invoice's own rate, and the invoice's tax is computed over the whole base

### Requirement: Every monetary result is exact at two decimal places

Every amount the calculation produces SHALL be exact at the two decimal places of the bounded context's monetary columns, and no monetary value SHALL be computed by binary floating-point arithmetic.

This covers the multiplications and divisions the change introduces — the annual fraction of a refund
and the tax over a base — as much as the additions that already exist. A value that reaches the
persistence boundary carrying more precision than the column holds is truncated silently there, which
turns a rounding decision into an invisible one.

#### Scenario: A fraction of a fee lands on an exact cent

- **WHEN** a refund is computed for a fee amount that does not divide evenly by twelve
- **THEN** the refund is an exact two-decimal amount, rounded at a single named step, and the result is identical on every run

#### Scenario: Rates keep four decimals

- **WHEN** a line reports its tax rate
- **THEN** the rate is exact at four decimal places, the precision the bounded context stores rates at

### Requirement: A period that produces no line produces no invoice

A customer whose period yields no fee, no refund, no transit amount, no service amount and no one-off charge SHALL produce no invoice, no invoice number and no remittance entry, and SHALL still be counted by the run as processed.

This refines the criterion, not the invariant, of the run's existing nothing-to-bill behaviour (extends
BR-BILLER-015). Until now a customer produced no invoice only when the period supplied no devices, no
transits, no services and no charges at all — a test on the input. From now on a customer who has
devices, but whose period produces no summary line, also produces no invoice — a test on the result.
The invariant the earlier rule fixed is untouched: no invoice, no number, no remittance entry, but
processed all the same.

#### Scenario: A device that carries no fee this month is not enough to invoice

- **WHEN** a period is billed for a customer whose only device is an annual device outside its anniversary month, with no transit, no service and no charge
- **THEN** no invoice is created and the customer is still counted as processed by the run

#### Scenario: A customer with no data at all still produces no invoice

- **WHEN** a period is billed for a customer with no device, no transit, no service and no pending charge
- **THEN** no invoice is created, exactly as before this change

#### Scenario: One line is enough to invoice

- **WHEN** a period produces a single non-zero concept for a customer
- **THEN** an invoice is created with that one line, its number and its totals

### Requirement: A period whose lines sum to a negative total is marked for refund

An invoice whose summary lines sum to a negative pre-tax total SHALL be produced with that negative total and flagged for refund, so the run excludes it from the remittance it collects.

The flag and the exclusion already exist (implements BR-BILLER-016); this requirement is what makes
the case reachable, because the early-termination refund is the first concept that can outweigh a
period's consumption.

#### Scenario: A refund larger than the month's consumption inverts the invoice

- **WHEN** a period's early-termination refund exceeds the sum of its transits, services and charges
- **THEN** the invoice's pre-tax total, its tax and its gross total are all negative, and the invoice is flagged for refund

#### Scenario: A positive total is not flagged

- **WHEN** a period's lines sum to a positive total
- **THEN** the invoice is not flagged for refund and is collected by the run's remittance as usual

#### Scenario: A total of exactly zero is not a refund

- **WHEN** a period produces lines that sum to exactly zero
- **THEN** an invoice is produced with a zero total and is not flagged for refund, because nothing is owed back
