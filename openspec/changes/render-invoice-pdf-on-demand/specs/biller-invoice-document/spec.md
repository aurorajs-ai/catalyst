## Purpose

Defines the printable invoice of the `biller` bounded context: what its summary page and its per-device
detail pages contain, how the customer's bank account is masked on it, which figures must reconcile with the
stored invoice, the fact that it is rendered on demand and never stored, and how an operator asks for it from
the panel and receives it.

## ADDED Requirements

### Requirement: An invoice's document is obtained by an authenticated request

The backend SHALL expose an endpoint that takes an invoice identifier and responds with that invoice's
rendered PDF. The endpoint SHALL require an authenticated caller holding the permission to read an invoice,
and SHALL respond with the PDF media type and an attachment disposition whose filename derives from the
invoice's `number`.

Authorization is the caller's own credential, carried on the request. It is NOT a signature embedded in a
URL: the platform's only other download route is signature-authorized precisely because an image tag cannot
carry a credential, and a panel action can. That reasoning does not transfer here, and the document carries
the customer's bank account, tax identifier and postal address.

#### Scenario: An authorized caller receives the document

- **WHEN** an authenticated caller holding the invoice read permission requests an existing invoice's document
- **THEN** the response carries the PDF media type, an attachment disposition naming the invoice's `number`, and a PDF body

#### Scenario: An unauthenticated request is refused

- **WHEN** the endpoint is called with no credential
- **THEN** the request is refused as unauthenticated and no part of the document is produced or streamed

#### Scenario: A caller without the permission is refused

- **WHEN** an authenticated caller lacking the invoice read permission requests a document
- **THEN** the request is refused as unauthorized, and the refusal does not reveal whether the invoice exists

#### Scenario: An unknown invoice is a not-found

- **WHEN** an authorized caller requests the document of an identifier that matches no invoice
- **THEN** the response is a not-found, with no document body

#### Scenario: The filename identifies the invoice

- **WHEN** a document is downloaded for the invoice numbered `CI0012081237-0725`
- **THEN** the saved file is named after that number, so a folder of downloaded invoices is readable without opening them

### Requirement: The panel downloads the document from the list and from the detail

The invoice list SHALL offer a per-row action that downloads that row's invoice document, and the read-only
invoice detail screen SHALL offer an action that downloads the document of the invoice being viewed. Both
SHALL produce the same document for the same invoice.

The panel is authenticated, so both actions carry the caller's credential with the request and hand the
received document to the browser as a download. A failed request SHALL surface through the panel's existing
error path and SHALL NOT leave a partial or empty file behind.

#### Scenario: The list downloads a row's invoice

- **WHEN** an operator opens the actions menu of an invoice row and chooses the download action
- **THEN** that invoice's document is downloaded, named after its `number`

#### Scenario: The detail downloads the invoice being viewed

- **WHEN** an operator on the read-only detail screen of an invoice chooses the download action
- **THEN** the same document that row's action would have produced is downloaded

#### Scenario: A refused download does not produce a file

- **WHEN** the request behind either action fails
- **THEN** the panel surfaces the failure through its usual error path and no file is written, rather than saving a zero-length or error-bodied file with a `.pdf` name

### Requirement: Every page carries the corporate header and the legal footer

Every page of the document SHALL carry, at the top, the corporate logo on the left and the corporate contact
line on the right, with the page's position in the form `Pág. N / M` below it; and, at the foot, the two
legal lines of the issuing company: its registered name and address, and its registry and tax
identification.

`M` is the total page count of the document, so the numbering is only correct once the whole document is
laid out.

#### Scenario: A two-page document numbers both pages

- **WHEN** an invoice renders to two pages
- **THEN** the first page reads `Pág. 1 / 2` and the second `Pág. 2 / 2`, and both carry the logo, the contact line and the two legal footer lines

#### Scenario: A one-page document is numbered too

- **WHEN** an invoice renders to a single page
- **THEN** that page reads `Pág. 1 / 1` and carries the same header and footer as any other

### Requirement: Page one identifies the customer with the bank account masked

The first page SHALL carry a customer block with the holder's name, the tax identifier, the address on two
lines (street, then postal code and city), and the direct-debit account **masked**: every character replaced
by an asterisk except the last four, which are shown. Beside that block the document SHALL carry the
customer's unique identifier and, below it, the postal address repeated on three lines as a mailing window.

The stored account is unmasked — the customer aggregate keeps it in full because the remittance needs it —
so the masking is the document's own responsibility and applies on every render.

#### Scenario: The account is masked to its last four digits

- **WHEN** a document is rendered for a customer whose stored account ends in `7491`
- **THEN** the customer block shows a run of asterisks followed by `7491`, and the full account appears nowhere in the document

#### Scenario: A customer with no account on file prints no account

- **WHEN** a document is rendered for a customer whose account is absent
- **THEN** the direct-debit row shows no value rather than a row of asterisks that would imply an account exists

#### Scenario: The mailing window repeats the address

- **WHEN** any document is rendered
- **THEN** the mailing block carries the holder on one line, the street on the next, and the postal code and city on the third

### Requirement: Page one states the invoice's identity and its total

The first page SHALL carry an invoice block with the invoice number, the issue date, the billed period as a
pair of dates, and the due date; and, set apart from that block, the invoice total.

Every one of those values is read from the stored invoice. The number in particular is assigned by the
backend from its sequence (implements BR-BILLER-017) and the document neither assigns nor reformats it.

#### Scenario: The invoice block prints the stored values

- **WHEN** a document is rendered for an invoice
- **THEN** its number, its issue date, its period start and end, and its due date are those stored on the invoice, and the highlighted total equals the invoice's gross total

### Requirement: Page one prints the summary as the invoice's own lines

The summary section SHALL print one row per stored invoice line, in the line's own recorded order, each row
carrying the line's concept, its device count and its net amount. The document SHALL NOT add, merge, split,
reorder or recompute a line, and SHALL NOT print a concept that has no line.

The set of concepts and their order are a property of the calculation, not of the page (implements
BR-BILLER-023): a concept whose amount came out zero has no line, so it does not appear. A line whose device
count is zero — every service line and every charge line — prints a dash.

#### Scenario: Eight lines print as eight rows in order

- **WHEN** a document is rendered for an invoice carrying eight lines
- **THEN** the summary shows eight rows in the lines' stored order, and no row for any concept absent from the lines

#### Scenario: A line with no devices prints a dash

- **WHEN** a summary row corresponds to a line whose device count is zero
- **THEN** the device-count column of that row shows a dash rather than `0`

#### Scenario: A negative line prints negative

- **WHEN** an invoice carries a refund line with a negative amount
- **THEN** that row prints the negative amount as stored, and it is not suppressed or shown as a positive

### Requirement: The printed totals reconcile with the stored invoice

The document SHALL print, below the summary, the total before tax, the tax with its rate, and the invoice
total, and SHALL print the payable total equal to the invoice total. Those figures SHALL reconcile:

- the sum of the printed line amounts SHALL equal the printed total before tax;
- the printed tax SHALL equal the tax stored on the invoice, and the printed rate SHALL be the rate the
  invoice's lines carry;
- the printed invoice total SHALL equal the printed total before tax plus the printed tax.

The reconciliation is an assertion over stored values, not a recalculation: the tax and the totals were
computed and frozen when the invoice was produced (implements BR-BILLER-024), and the document reads them.
The page sums the NET line amounts and shows a single tax figure, never the sum of the lines' gross amounts
— under total-level rounding those two can legitimately differ by a cent, and it is `base + tax` that
balances.

#### Scenario: A multi-line, multi-device invoice balances

- **WHEN** a document is rendered for an invoice with several lines covering several devices
- **THEN** the sum of the printed line amounts equals the printed total before tax, the printed total equals that plus the printed tax, and both match the invoice's stored totals

#### Scenario: The rate printed is the invoice's own rate

- **WHEN** an invoice was produced under a tax rate other than the default
- **THEN** the tax caption names that rate, rather than a rate written into the layout

#### Scenario: Line gross amounts are never summed

- **WHEN** an invoice's lines are such that their gross amounts sum to one cent more than the invoice's gross total
- **THEN** the document prints the invoice's stored gross total, and the discrepancy is invisible because the page never sums gross amounts

#### Scenario: A negative invoice balances too

- **WHEN** a document is rendered for an invoice whose total is negative
- **THEN** the three figures are negative and still satisfy `total = base + tax`

### Requirement: The detail prints one section per device with activity in the period

After the summary page, the document SHALL print a device list identifying every device of the customer,
then one detail section per device that had activity in the billed period. Each section SHALL be titled with
that device's identifier and SHALL contain, for the device's highway transits, a table with the date, the
time, the concept, the amount and the discount, one row per transit ordered by date and time, closed by a
total row summing the amount and the discount columns; and, when the device also has service consumption in
the period, an equivalently structured table under its own heading, with parking and regulated-zone services
separated from other services.

A device's activity is read back from the transit and service records of the period, because an invoice line
does not reference the records that produced it. Transits of the period are printed whether or not the
device was registered at the time (implements BR-BILLER-022), and their amounts are printed as stored
(implements BR-BILLER-003).

#### Scenario: Two active devices produce two sections

- **WHEN** a document is rendered for a customer with two devices that both had transits in the period
- **THEN** the device list names both, and two detail sections follow, one per device, each with its own transit table and its own total row

#### Scenario: A device with no activity has no section

- **WHEN** a customer has three devices and only one of them had transits or services in the period
- **THEN** the device list names all three and exactly one detail section is printed

#### Scenario: A deregistered device still shows its transits

- **WHEN** a device was deregistered before the billed period and still has transits dated inside it
- **THEN** those transits appear in that device's detail section, because a transit of the period is always billed

#### Scenario: A negative transit prints as a row

- **WHEN** the period carries a credit or bonus transit with a negative amount
- **THEN** it appears as a row of the device's table with its negative amount, and the total row reflects it

#### Scenario: Services are grouped by their kind

- **WHEN** a device's period carries both regulated-parking services and other services
- **THEN** two tables are printed under separate headings, never merged into one combined figure

### Requirement: A customer with no device gets a services section with no device identifier

When the customer has no device, the detail SHALL be printed as a single services section carrying no device
identifier, and the device list SHALL be omitted. A service consumption that names no device, or names one
absent from the device master, SHALL be printed in that same customer-level section rather than dropped.

The service record stores the device it was consumed with as free text, never as a foreign key, precisely
because the source may leave it empty or name something the device master does not hold. The document
therefore cannot assume every service belongs to a device, and losing a row would be worse than printing it
without one.

#### Scenario: An app-only customer gets one services section

- **WHEN** a document is rendered for a customer with no device and service consumption in the period
- **THEN** the detail is a single services section with no device identifier in its title and no device list above it

#### Scenario: An unattributable service is still printed

- **WHEN** a customer with devices has a service consumption whose device reference is empty or matches no device of that customer
- **THEN** that consumption is printed in a customer-level services section, and the total of every printed detail table still accounts for it

### Requirement: An invoice with no detail activity is a single page

When the billed period produced no transit and no service for the customer, the document SHALL consist of
the summary page alone, with no device list and no detail section.

#### Scenario: A fee-only invoice is one page

- **WHEN** a document is rendered for an invoice whose only line is a device fee, with no transits and no services in the period
- **THEN** the document has exactly one page, carrying the summary and its totals and nothing else

### Requirement: Amounts, dates and times follow the document's own formats

Every monetary amount SHALL be printed with a comma as the decimal separator, two decimals, a thousands
separator and the currency symbol after a space; every date as day, month and four-digit year separated by
slashes; and every time as hours, minutes and seconds. The formats SHALL NOT vary with the caller's locale
or the server's.

The document is a fixed Spanish-market invoice layout, not a localized screen: a caller browsing the panel
in another language still downloads the same document.

#### Scenario: An amount is printed in the document's format

- **WHEN** an amount of one thousand two hundred thirty four euros and five cents is printed
- **THEN** it reads `1.234,05 €`

#### Scenario: The caller's language does not change the document

- **WHEN** the same invoice is downloaded by a caller whose panel language is English and by one whose panel language is Spanish
- **THEN** both receive byte-comparable documents with identical captions, number formats and date formats

### Requirement: The document is rendered on demand and nothing is stored

The document SHALL be produced at the moment it is requested and streamed in the response. No file SHALL be
written, no storage provider SHALL be called, and the invoice SHALL gain no property recording a document,
its location or its state. The billing run's `PDF` stage SHALL continue to produce no document.

This is what keeps the document always consistent with the invoice it prints: there is no stored copy to go
stale, and no state to reconcile when an invoice's billing is deleted and re-run. Because the render writes
nothing, requesting the same document twice is safe and changes nothing (relies on BR-BILLER-014, which is
what makes the invoice behind it stable).

#### Scenario: No artifact survives a download

- **WHEN** a document is downloaded
- **THEN** no file exists on the server afterwards attributable to that render, and no record of the render is stored

#### Scenario: The invoice model gains nothing

- **WHEN** the invoice aggregate is inspected after this capability ships
- **THEN** it carries no property naming a document, a path, a rendered-at timestamp or a render status, and no schema migration was produced for one

#### Scenario: The billing run's PDF stage still produces nothing

- **WHEN** a billing run completes
- **THEN** its `PDF` stage has opened, closed and moved its counters exactly as before, and has produced no document for any invoice of the run

#### Scenario: Two downloads of one invoice agree

- **WHEN** the same invoice is downloaded twice with no change to the underlying data in between
- **THEN** the two documents carry the same figures, because both were rendered from the same stored rows

### Requirement: The detail is read back rather than derived, and a discrepancy is not an error

The detail sections SHALL be composed from the transit and service records of the customer and period, and
the summary SHALL be composed from the invoice's own lines. The render SHALL NOT be validated against a
comparison of the two, and SHALL NOT fail when a per-device detail total differs from the corresponding
summary line.

An invoice line records the text of its origin, not a reference to it, so the two sides are necessarily
separate reads. The alternative — refusing to deliver an invoice because a sum taken now differs from a sum
taken when the invoice was produced — would withhold the document exactly when an operator most needs to
look at it. The disagreement is recorded as a known limitation, not guarded against.

#### Scenario: A detail total that disagrees still renders

- **WHEN** the transits read back for a device sum to an amount other than that device's share of the summary's toll line
- **THEN** the document is produced and delivered, printing each side as computed, with no error and no warning inserted into the page

#### Scenario: The summary never comes from the detail

- **WHEN** a document is rendered
- **THEN** every summary figure comes from the invoice and its lines, and no summary figure is recomputed from the transit or service records
