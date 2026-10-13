# business-partner-portal-purchase-invoice-tax-validation Specification

## Purpose
Defines how the purchase invoice tax validation treats the sign of each tax row: which catalog
candidates a read row considers, and what each breakdown row contributes to the total check, so
that invoices and credit notes (negative bases) are validated with the same rules.

## Requirements

### Requirement: The sign of a read amount against its base decides whether only withholdings are candidates

The tax matching SHALL keep selecting candidates by percentage, territory and fiscal position as
BR-BPP-PURCHASE-INVOICE-HEADER-010 states (this requirement replaces only its sign clause), and
SHALL then narrow them by sign as follows, for every row without a stored `taxId`, both position
taxes and breakdown rows:

- When the read amount, rounded to cents, has the OPPOSITE sign of the row base, only the
  withholdings (categories `WITHHOLDING` and `RENTAL_WITHHOLDING`) SHALL be candidates.
- When the read amount has the same sign as the base, is zero, is missing, or the base is missing
  or zero, every candidate SHALL be considered.

The base of a position tax SHALL be the net amount of its line (`positionTotal`); the base of a
breakdown row SHALL be its own `base`. A negative read amount alone SHALL NOT restrict the
candidates. No other signal (the printed tax label, the line description) SHALL break a tie: two
candidates left after this narrowing stay `TAX_AMBIGUOUS`. The same matching SHALL apply in the
identification step and in the review preview, which runs the same rules over the derived rows.

#### Scenario: A credit line with VAT matches VAT

- **WHEN** a position of net amount −13.18 carries a read tax of 10 % with amount −1.32, and the purchase catalog of the legal entity has one VAT 10 % and no withholding at 10 %
- **THEN** the row takes the VAT 10 % `taxId` and no `TAX_UNMATCHED` trace is raised for it

#### Scenario: A negative amount on a positive base only considers withholdings

- **WHEN** a breakdown row of base 100 at 7 % has a read amount of −7, for a legal entity in the Canary Islands whose catalog has a regional IGIC 7 % and a national IRPF 7 %
- **THEN** the row takes the IRPF 7 % `taxId` and raises no trace

#### Scenario: A positive amount on a negative base only considers withholdings

- **WHEN** a breakdown row of base −100 at 15 % has a read amount of +15, and the catalog has a national IRPF 15 % and another tax at 15 % that is not a withholding
- **THEN** the row takes the IRPF 15 % `taxId`

#### Scenario: Same sign keeps every candidate

- **WHEN** a breakdown row of base −100 at 7 % has a read amount of −7, for a legal entity in the Canary Islands whose catalog has a regional IGIC 7 % and a national IRPF 7 %
- **THEN** the row stays without `taxId` and a `TAX_AMBIGUOUS` trace lists both codes

#### Scenario: A row without base keeps every candidate

- **WHEN** a breakdown row without base at 7 % has a read amount of −7, with a regional IGIC 7 % and a national IRPF 7 % in the catalog
- **THEN** the row stays without `taxId` and a `TAX_AMBIGUOUS` trace lists both codes

#### Scenario: A zero or missing amount keeps every candidate

- **WHEN** a breakdown row of base 100 at 7 % has a read amount of 0, or no amount, with a regional IGIC 7 % and a national IRPF 7 % in the catalog
- **THEN** the row stays without `taxId` and a `TAX_AMBIGUOUS` trace lists both codes

#### Scenario: Opposite sign with no withholding at that rate

- **WHEN** a breakdown row of base 100 at 7 % has a read amount of −7 and the catalog has no withholding at 7 %
- **THEN** the row stays without `taxId` and raises `TAX_UNMATCHED`

#### Scenario: A stored taxId is never re-matched

- **WHEN** a row with a stored `taxId` has a read amount whose sign is opposite to its base
- **THEN** the row keeps its stored `taxId` and raises neither `TAX_UNMATCHED` nor `TAX_AMBIGUOUS`

### Requirement: Each breakdown row contributes to the total with the sign of its base

The total check SHALL compute the expected total as the subtotal plus the contribution of every
breakdown row (this requirement replaces the sign clause of BR-BPP-PURCHASE-INVOICE-HEADER-012), and
the review derivation SHALL compute the invoice `taxAmount` (and from it `totalAmount`) with the
very same contribution. The read amount SHALL give only the magnitude; the base SHALL give the sign:

- A row whose tax is a catalog tax that is not a withholding SHALL contribute
  `sign(base) × |amount|`.
- A row whose tax is a withholding (`WITHHOLDING` or `RENTAL_WITHHOLDING`) SHALL contribute
  `−sign(base) × |amount|`, whatever sign the supplier printed.
- The tax of a row SHALL be its stored `taxId` resolved in the catalog, else the single candidate
  the matching found for it.
- A row without a catalog tax (unmatched, ambiguous, or a stored tax absent from the active
  catalog) SHALL contribute its amount as read, with its sign.
- A row whose base is missing or zero SHALL contribute as before this rule: a tax adds its amount as
  read and a withholding subtracts its absolute amount.
- A row without amount SHALL contribute zero.

The first check (lines against subtotal), the row-amount rule (BR-BPP-PURCHASE-INVOICE-HEADER-011,
magnitudes) and the use of the header `taxAmount` as the tax term when the invoice has no breakdown
rows SHALL NOT change.

#### Scenario: An invoice with a withholding printed negative

- **WHEN** the subtotal is 100, the breakdown has VAT 21 % base 100 amount 21 and IRPF 15 % base 100 amount −15, and the read total is 106
- **THEN** no `TOTAL_AMOUNT_MISMATCH` is raised

#### Scenario: An invoice with a withholding printed positive

- **WHEN** the same invoice reads the IRPF amount as +15
- **THEN** the expected total is still 106 and no `TOTAL_AMOUNT_MISMATCH` is raised

#### Scenario: A credit note with VAT and a withholding

- **WHEN** the lines sum −100, the subtotal is −100, the breakdown has VAT 21 % base −100 amount −21 and IRPF 15 % base −100 amount −15, and the read total is −106
- **THEN** VAT contributes −21, IRPF contributes +15, the expected total is −106 and no `TOTAL_AMOUNT_MISMATCH` is raised

#### Scenario: A credit note whose withholding is printed positive

- **WHEN** the same credit note reads the IRPF amount as +15
- **THEN** the expected total is still −106

#### Scenario: A matched tax printed with the wrong sign takes the sign of its base

- **WHEN** a breakdown row with a stored VAT 21 % `taxId` has base 100 and a read amount of −21, the subtotal is 100 and the read total is 121
- **THEN** the row contributes +21 and no `TOTAL_AMOUNT_MISMATCH` is raised

#### Scenario: An unmatched row adds its amount as read

- **WHEN** a breakdown row at 12 % matches no catalog tax, has base 100 and a read amount of −50, the subtotal is 100 and the read total is 50
- **THEN** the row contributes −50 and no `TOTAL_AMOUNT_MISMATCH` is raised (the row raises its own `TAX_UNMATCHED`)

#### Scenario: A pass-through row without base adds its amount

- **WHEN** a breakdown row matched to a `PASS_THROUGH` tax has no base and an amount of 20, next to VAT 21 % base 100 amount 21, with subtotal 100 and read total 141
- **THEN** no `TOTAL_AMOUNT_MISMATCH` is raised

#### Scenario: The review derives a credit note total with the same signs

- **WHEN** the reviewer edits an invoice whose only line has amount −100 and carries VAT 21 % and IRPF 15 % from the catalog, in automatic mode
- **THEN** the preview returns breakdown rows of base −100 with amounts −21.00 and −15.00, a `taxAmount` of −6.00 and a `totalAmount` of −106.00
