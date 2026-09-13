## Purpose

This capability defines how the widget dashboard grid (Gridstack-driven) behaves as the viewport
narrows: it reduces its column count at fixed breakpoints (12 columns at desktop, 6 at tablet, 1 at
phone) instead of shrinking a fixed 12-column layout into unusable slivers. It measures those
breakpoints against the grid's own rendered width rather than the browser window, so the reflow stays
correct regardless of surrounding chrome such as an expanded sidebar, and it disables layout editing
below desktop width so the persisted layout is always authored and saved in 12-column terms.

## Introduction

The widget dashboard grid (Gridstack-driven) reflows responsively by reducing its column count at width breakpoints rather than shrinking a fixed 12-column layout into uselessness. This spec defines the breakpoint behavior (12 / 6 / 1 columns), the rule that breakpoints are measured against the grid's own width, and the gating of layout editing to desktop width so the persisted layout is always authored in 12-column terms.

## Requirements

### Requirement: Responsive column-count breakpoints

The widget dashboard grid SHALL reduce its column count at width breakpoints instead of shrinking a fixed 12-column layout, so widgets remain usable as the viewport narrows. The grid SHALL use 12 columns at desktop width, 6 columns at tablet width, and 1 column at phone width.

#### Scenario: Desktop width keeps the full layout

- **WHEN** the grid's width is above the tablet breakpoint
- **THEN** the grid renders with 12 columns and every widget keeps its authored span and position

#### Scenario: Tablet width halves the column count

- **WHEN** the grid's width is at or below the tablet breakpoint and above the phone breakpoint
- **THEN** the grid renders with 6 columns and widgets scale proportionally (a widget spanning 6 of 12 columns still occupies half the width)

#### Scenario: Phone width stacks widgets full-width

- **WHEN** the grid's width is at or below the phone breakpoint
- **THEN** the grid renders with 1 column and every widget occupies the full width, stacked vertically in order

### Requirement: Breakpoints measured against the grid width

The grid SHALL evaluate its responsive breakpoints against its own rendered width, NOT the browser window width, so the dashboard reflows correctly regardless of the surrounding chrome (e.g. an expanded or collapsed sidebar).

#### Scenario: Sidebar state does not distort the breakpoint

- **WHEN** the window is wide but the grid's own available width falls below a breakpoint (for example because a sidebar is expanded)
- **THEN** the grid applies the breakpoint for its own width, not the window's

### Requirement: Layout editing gated to desktop width

Layout editing — drag, resize, delete, and add-widget — SHALL be available only at desktop width. Below the tablet breakpoint the dashboard SHALL be read-only, so the persisted layout is only ever authored and saved in 12-column terms and a responsive collapse can never be saved as the canonical layout.

#### Scenario: Editing is disabled below desktop

- **WHEN** the grid's width is at or below the tablet breakpoint
- **THEN** drag, resize, delete, and the add-widget affordance are unavailable and the grid is static

#### Scenario: Collapsed layout is never persisted

- **WHEN** the dashboard is displayed at tablet or phone width
- **THEN** no save of the collapsed (6- or 1-column) geometry occurs, and the canonical 12-column layout is preserved for when the grid returns to desktop width
