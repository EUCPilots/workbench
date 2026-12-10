---
name: Evergreen Workbench
description: A compact, keyboard-first interface for trusted app version data
colors:
  evergreen-shell: "#0f7b6c"
  evergreen-shell-dark: "#0b3d36"
  evergreen-foreground: "#005d57"
  evergreen-foreground-dark: "#26b9a9"
  evergreen-hover: "#0c6a5d"
  evergreen-hover-dark: "#12554b"
  evergreen-pressed: "#09594f"
  evergreen-pressed-dark: "#17685b"
  evergreen-tint: "#d9f7f3"
  evergreen-tint-dark: "#011a18"
  evergreen-portal-foreground: "#00766f"
  evergreen-portal-foreground-dark: "#4db8ad"
  evergreen-portal-tint-dark: "#0d2926"
  neutral-surface: "#ffffff"
  neutral-surface-secondary: "#fafafa"
  neutral-surface-tertiary: "#f5f5f5"
  neutral-stroke: "#e0e0e0"
  neutral-foreground: "#242424"
  neutral-foreground-secondary: "#424242"
  neutral-foreground-tertiary: "#616161"
  neutral-on-brand: "#ffffff"
  neutral-surface-dark: "#292929"
  neutral-surface-secondary-dark: "#1f1f1f"
  neutral-surface-tertiary-dark: "#141414"
  neutral-stroke-dark: "#525252"
  neutral-foreground-dark: "#ffffff"
  neutral-foreground-secondary-dark: "#d6d6d6"
  neutral-foreground-tertiary-dark: "#adadad"
  neutral-portal-surface-dark: "#1f1f1f"
  neutral-portal-surface-secondary-dark: "#292929"
  neutral-portal-surface-tertiary: "#f0f0f0"
  neutral-portal-surface-tertiary-dark: "#333333"
  neutral-portal-stroke-dark: "#383838"
  rss-amber: "#C55A11"
  rss-amber-light: "#FDF0E8"
  rss-amber-dark: "#E07A3A"
typography:
  title:
    fontFamily: "'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: "22px"
  headline:
    fontFamily: "'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "26px"
  body:
    fontFamily: "'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  label:
    fontFamily: "'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "16px"
  caption-small:
    fontFamily: "'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif"
    fontSize: "10px"
    fontWeight: 400
    lineHeight: "14px"
  mono:
    fontFamily: "'Cascadia Code', 'Cascadia Mono', ui-monospace, Consolas, monospace"
rounded:
  small: "2px"
  medium: "4px"
  large: "8px"
  xlarge: "8px"
  circular: "9999px"
spacing:
  xs: "4px"
  s: "8px"
  m: "12px"
  l: "16px"
  xl: "20px"
components:
  button-primary:
    backgroundColor: "{colors.evergreen-shell}"
    textColor: "{colors.neutral-on-brand}"
    rounded: "{rounded.medium}"
    padding: "8px 12px"
  input-base:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-foreground}"
    rounded: "{rounded.medium}"
    padding: "8px 12px"
  app-list-active:
    backgroundColor: "{colors.evergreen-shell}"
    textColor: "{colors.neutral-on-brand}"
    rounded: "{rounded.large}"
    padding: "7px 12px 7px 16px"
---

# Design System: Evergreen Workbench

## Overview

**Creative North Star: "Evergreen Workbench"**

Evergreen Workbench is an operations tool for finding, checking, and acting on
application version data. Its visual language is compact and purposeful: a
branded header and precise navigation frame neutral work surfaces, keeping the
catalog and version history easy to scan. Fluent UI provides the control
patterns; the Evergreen palette identifies the current location and important
actions.

**Key Characteristics:**

- Neutral data surfaces with Evergreen color reserved for brand and state.
- A persistent navigation, application-list, and detail layout on wide screens.
- Compact typography and table rows suited to frequent reference work.
- Light and dark themes with separate resolved Fluent UI palettes.
- Small-radius controls, clear dividers, and selective elevation.
- Keyboard access and reduced-motion behavior are part of the interface.

## Colors

The palette pairs Evergreen teal with quiet neutral surfaces; a separate
terracotta accent identifies RSS actions.

### Primary

- **Evergreen Teal** (`#0f7b6c` light, `#0b3d36` dark): Shell and filled
  selected states. Hover and pressed colors are `#0c6a5d` / `#09594f` in light
  mode and `#12554b` / `#17685b` in dark mode.
- **Evergreen Foreground** (`#005d57` light, `#26b9a9` dark): Fluent UI
  foreground accent for links, icons, and emphasis on neutral surfaces.
- **Evergreen Tint** (`#d9f7f3` light, `#011a18` dark): Low-emphasis
  selection and highlight surfaces.

### Tertiary

- **RSS Amber** (`#C55A11` light, `#E07A3A` dark): Reserved for feed-specific
  actions and indicators. The light tint is `#FDF0E8`.

### Neutral

- **Primary surface:** `#ffffff` light and `#292929` in Fluent UI dark theme.
- **Secondary surface:** `#fafafa` light and `#1f1f1f` in Fluent UI dark theme.
- **Tertiary surface:** `#f5f5f5` light and `#141414` in Fluent UI dark theme.
- **Text:** `#242424`, `#424242`, and `#616161` in light mode; `#ffffff`,
  `#d6d6d6`, and `#adadad` in dark mode.
- **Dividers:** `#e0e0e0` light and `#525252` in Fluent UI dark theme.

The app also defines root-level fallback colors for the page shell and portal
content. Those differ from some FluentProvider-resolved values: for example,
the fallback tertiary surfaces are `#f0f0f0` / `#333333`, and the fallback
dark stroke is `#383838`. Use FluentProvider tokens for in-app components and
the root fallbacks only where content renders outside the provider.

### Named Rules

**The Neutral Work Surface Rule.** Keep catalog, filters, and version history
on neutral surfaces; use Evergreen color to show brand, selection, and action.

**The Active State Rule.** Make the current app or navigation location clear
with a filled or underlined Evergreen state, not color alone.

## Typography

**Interface Font:** `'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif`

**Monospace Font:** `'Cascadia Code', 'Cascadia Mono', ui-monospace, Consolas, monospace`

**Character:** System sans-serif keeps labels and data familiar across
platforms. Monospace is reserved for PowerShell commands and technical values.

### Hierarchy

- **Headline** (600, 20px, 26px line-height): Prominent help heading.
- **Title** (600, 16px, 22px line-height): Application shell and section titles.
- **Body** (400, 14px, 20px line-height): Default interface text and controls.
- **Label** (usually 600, 12px, 16px line-height): Compact filter headings and
  metadata labels. Table values also use this size at regular weight.
- **Small caption** (400, 10px, 14px line-height): Compact chart axis labels.

### Named Rules

**The Contextual Density Rule.** Use 14px for default interface text and 12px
for dense data, compact controls, and metadata. Reserve 10px for compact chart
axis labels.

## Layout

The wide-screen shell has three regions: a 56px icon rail (expandable to
200px), a 320px application list, and a flexible detail area. At widths up to
1100px, the primary navigation defaults to its compact rail. The application
list narrows to 260px at 1024px and below.
At that width, its recent-update filters move below their label to keep the
buttons readable.

At 767px and below, the navigation and application list become separate
off-canvas panels, each up to 85vw wide. The navigation is capped at 280px and
the app list at 300px. The header remains 48px high. Dashboard charts stack
below 600px; the global-search overlay adjusts its top and side spacing below
480px.

Spacing uses a 4px base with named steps of 4, 8, 12, 16, and 20px. The
application list uses compact rows; version-table rows are 44px tall. Main
details use 16px padding on larger screens and 12px on mobile. Tables scroll
horizontally when their columns exceed the available width.

The app detail header responds to the width of its pane. When its title and
controls cannot fit together, the controls and updated date move into a
single overflow menu. The title stays on one line; when truncated, it can
be activated to reveal its full text.

## Elevation & Depth

Ordinary sections use tonal surfaces and dividers rather than shadows.
Elevation is selective, not strictly mobile-only: mobile navigation drawers use
the Fluent `shadow16` token, the onboarding panel uses `shadow4`, and global
search uses `shadow64`. Fluent shadows adapt to the active theme; the portal
uses matching light and dark fallbacks. Toasts retain their separate shadow.
Drawer and dialog backdrops use the Fluent `colorBackgroundOverlay` token.

Fast state transitions use 167ms. Desktop navigation and catalog widths change
immediately; mobile drawers slide using transforms over 167–200ms.
Reduced-motion preferences reduce animations and transitions across the UI.

## Shapes

The common radius scale is 2px for subtle details, 4px for controls, and 8px
for panels and list rows. Use circular geometry only for indicators and
round badges. Borders and dividers are generally 1px neutral strokes; active
dark-theme states may add a contrasting Evergreen outline.

## Components

### Buttons

Controls are compact and direct. Primary Fluent actions use the Evergreen
shell with white text; secondary actions use neutral or transparent fills.
Header search and icon controls are 32px high, with a translucent white
surface and border over the branded header. Hover states change color or
surface, and keyboard focus remains visible.

### Chips

Recent-update presets and filters use compact Fluent toggle buttons. Selected
states use the brand fill; labels remain visible so state is not conveyed by
color alone.

### Cards / Containers

Most app regions are full-height panes separated by neutral borders. Dashboard
cards use Fluent UI surfaces. The onboarding panel is a distinct bordered
surface with a subtle gradient and shadow; do not generalize its treatment to
all cards.

### Inputs / Fields

Search and column filters use Fluent UI inputs on neutral surfaces. Keep
labels and placeholders legible in both themes, and preserve the visible
keyboard focus treatment.

### Navigation

The primary navigation is a compact icon rail that can expand to show labels.
The selected tab has a neutral selected surface and a narrow Evergreen
indicator that slides between tabs, with movement reduced when requested.
The application list uses a filled Evergreen selected row, with
favorite and recent-update indicators kept distinct.

### Version Table

Version data is the main working surface: a bordered, rounded container,
neutral header row, 44px data rows, and quiet row separators. Hover highlights
the row; long URIs truncate instead of forcing the table wider. Rows can be
sorted, filtered, and horizontally scrolled.

### Global Search

The search trigger advertises `Ctrl K`. The overlay is capped at 580px, uses a
blurred backdrop, and supports keyboard selection and Escape-to-close. Search
matches are highlighted with the Evergreen tint.

## Do's and Don'ts

### Do:

- **Do** use the resolved FluentProvider palette inside the app and preserve
  the separate root fallbacks for portal content.
- **Do** use neutral surfaces to keep version data readable and Evergreen
  colors for meaningful state and action.
- **Do** preserve the light and dark themes, keyboard focus, and reduced-motion
  behavior.
- **Do** use the 2px, 4px, and 8px radius steps for common components.
- **Do** truncate long technical values when they cannot fit in their column.

### Don't:

- **Don't** treat 14px as a minimum for every element; dense tables, metadata,
  and chart captions intentionally use smaller text.
- **Don't** add zebra striping to version rows; the current table uses dividers
  and hover feedback.
- **Don't** apply shadows to routine controls or every container; reserve
  elevation for the components that already use it.
- **Don't** rely on color alone for selected states or status.
- **Don't** assume root fallback colors and FluentProvider tokens are
  interchangeable, especially in dark mode.
