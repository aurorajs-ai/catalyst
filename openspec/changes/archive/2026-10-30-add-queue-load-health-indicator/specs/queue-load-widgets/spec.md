## Purpose

Shows the queue load indicator on the dashboard through two widgets: the current load of every queue with the worst one highlighted, and the hourly occupancy history with a selectable range.

## ADDED Requirements

### Requirement: Widget "Carga de las colas"

The dashboard catalog SHALL offer a widget titled "Carga de las colas". It MUST show a 0 to 100 gauge, colored from green to red, for the worst queue, together with that queue's name, its state, its pending jobs and its time to drain. Below the gauge it MUST show one horizontal bar per registered queue with its occupancy percentage and its state. A queue with the "no workers" condition MUST show that condition instead of a percentage.

#### Scenario: Gauge shows the bottleneck

- **WHEN** queue B is the worst queue with occupancy 85 %, state "Ocupada", pending 40 and time to drain 120 s
- **THEN** the gauge reads 85 and displays the name of queue B, "Ocupada", 40 pending and 120 s to drain

#### Scenario: One bar per queue

- **WHEN** 9 queues are registered
- **THEN** the widget shows 9 bars, each with its queue name, percentage and state

#### Scenario: Saturated queue is visible

- **WHEN** a queue has occupancy 100 % and pending grows
- **THEN** its bar shows 100 % and the state "Saturada", and the gauge does not hide the pending and time-to-drain data

#### Scenario: Queue without workers

- **WHEN** a queue has no active workers
- **THEN** its bar shows "sin workers" instead of a percentage

### Requirement: Widget "Ocupación por hora"

The dashboard catalog SHALL offer a widget titled "Ocupación por hora" showing one line per registered queue, a horizontal reference line at the 70 % threshold, and an in-tile selector with the ranges 1 d, 7 d, 15 d and 30 d.

#### Scenario: Lines and threshold

- **WHEN** the widget renders with 9 registered queues
- **THEN** it shows 9 lines and one reference line at 70 %

#### Scenario: Range selected in the tile

- **WHEN** the user selects 7 d in the tile selector
- **THEN** the chart reloads for the last 7 days without leaving the dashboard

### Requirement: Hourly and daily resolution by range

For the ranges 1 d and 7 d the widget MUST plot one point per hour, equal to that hour's occupancy. For the ranges 15 d and 30 d it MUST plot one point per day, equal to the peak (maximum) hourly occupancy of that day, and MUST NOT plot the daily average.

#### Scenario: One day range

- **WHEN** the user selects 1 d
- **THEN** each queue line has up to 24 points, one per hour

#### Scenario: Daily peak instead of average

- **WHEN** the user selects 15 d and a queue has hourly occupancies of 10 %, 95 % and 20 % on one day, with no other hours
- **THEN** that day's point for the queue is 95 %

#### Scenario: Thirty day range

- **WHEN** the user selects 30 d
- **THEN** each queue line has up to 30 points, one per day

### Requirement: Widgets honor existing permissions

Both widgets MUST be available only to users holding the existing `queue-manager` permission, and MUST NOT appear in the catalog of users without it.

#### Scenario: Authorized user sees the widgets

- **WHEN** a user with the queue-manager permission opens the widget catalog
- **THEN** "Carga de las colas" and "Ocupación por hora" are offered

#### Scenario: Unauthorized user does not

- **WHEN** a user without that permission opens the widget catalog
- **THEN** neither widget is offered
