---
name: cria.chat Mobile
description: Design system for the cria.chat mobile app (React Native + Expo). Based on the 037 Brand Application Manual. Tokens marked "derived" in the body are NOT in the manual and were proposed for the mobile context. Typography deliberately uses Inter (already configured in the repo) instead of the manual's Satoshi.
colors:
  # Brand (manual)
  primary: "#34A085"
  on-primary: "#FFFFFF"
  primary-deep: "#083F3A"
  on-primary-deep: "#FFFFFF"
  accent-ai: "#6D37FF"
  on-accent-ai: "#FFFFFF"
  ink: "#0C0C0C"
  graphite: "#333333"
  mist: "#EEEEEE"
  # Semantic (manual)
  success: "#2FB344"
  info: "#228BE6"
  warning: "#FF7A00"
  error: "#FF3B30"
  # Surfaces and text (derived)
  canvas: "#FFFFFF"
  canvas-grouped: "#EEEEEE"
  canvas-dark: "#0C0C0C"
  surface-dark-raised: "#161616"
  surface-dark-overlay: "#1F1F1F"
  hairline: "#E4E4E4"
  hairline-dark: "#333333"
  ink-muted: "#5C5C5C"
  ink-subtle: "#767676"
  on-dark: "#EEEEEE"
  on-dark-muted: "#A8A8A8"
  scrim: "rgba(12, 12, 12, 0.56)"
  # "Strong" semantic variants for text on light and fills with white text (derived)
  success-strong: "#1F7A30"
  info-strong: "#1668B8"
  warning-strong: "#B35400"
  error-strong: "#C9251B"
  # Tints for chips and banners (derived)
  success-tint: "rgba(47, 179, 68, 0.14)"
  info-tint: "rgba(34, 139, 230, 0.14)"
  warning-tint: "rgba(255, 122, 0, 0.16)"
  error-tint: "rgba(255, 59, 48, 0.14)"
typography:
  display:
    fontFamily: Inter
    fontSize: 34px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -0.68px
  title-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.36px
  title-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-sm:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  lead:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 300
    lineHeight: 27px
    letterSpacing: 0px
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-strong:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  message:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  caption:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  caption-strong:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  button:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  overline:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.66px
  micro:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 400
    lineHeight: 14px
    letterSpacing: 0.1px
  data:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
    fontVariant: tabular-nums
rounded:
  none: 0px
  xs: 6px
  sm: 10px
  md: 14px
  lg: 20px
  xl: 28px
  pill: 9999px
  full: 9999px
spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  xxl: 32px
  xxxl: 48px
  gutter: 16px
components:
  app-header:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.on-primary-deep}"
    typography: "{typography.title-sm}"
    height: 56px
  tab-bar:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.micro}"
    height: 56px
  tab-bar-item-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.pill}"
    height: 32px
    width: 56px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: 52px
    padding: 0px 24px
  button-primary-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.pill}"
  button-secondary:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: 52px
    padding: 0px 24px
  button-deep:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.on-primary-deep}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: 52px
    padding: 0px 24px
  button-destructive:
    backgroundColor: "{colors.error-strong}"
    textColor: "{colors.on-primary-deep}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: 52px
    padding: 0px 24px
  button-icon:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: 44px
    width: 44px
  filter-chip:
    backgroundColor: transparent
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption-strong}"
    rounded: "{rounded.pill}"
    height: 36px
    padding: 0px 14px
  filter-chip-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.caption-strong}"
    rounded: "{rounded.pill}"
    height: 36px
    padding: 0px 14px
  status-chip:
    backgroundColor: "{colors.info-tint}"
    textColor: "{colors.ink}"
    typography: "{typography.caption-strong}"
    rounded: "{rounded.pill}"
    height: 24px
    padding: 0px 10px
  unread-badge:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.micro}"
    rounded: "{rounded.pill}"
    height: 20px
    padding: 0px 6px
  avatar:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.on-primary-deep}"
    typography: "{typography.caption-strong}"
    rounded: "{rounded.full}"
    height: 48px
    width: 48px
  conversation-item:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-strong}"
    padding: 12px 16px
    height: 72px
  message-bubble-incoming:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink}"
    typography: "{typography.message}"
    rounded: "{rounded.lg}"
    padding: 10px 14px
  message-bubble-outgoing:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.on-primary-deep}"
    typography: "{typography.message}"
    rounded: "{rounded.lg}"
    padding: 10px 14px
  message-bubble-ai:
    backgroundColor: "{colors.accent-ai}"
    textColor: "{colors.on-accent-ai}"
    typography: "{typography.message}"
    rounded: "{rounded.lg}"
    padding: 10px 14px
  message-bubble-private-note:
    backgroundColor: "{colors.warning-tint}"
    textColor: "{colors.ink}"
    typography: "{typography.message}"
    rounded: "{rounded.lg}"
    padding: 10px 14px
  composer-send-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    height: 44px
    width: 44px
  text-input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 52px
    padding: 0px 16px
  search-input:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    height: 44px
    padding: 0px 16px
  card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 16px
  bottom-sheet:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 16px 20px
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    typography: "{typography.caption-strong}"
    rounded: "{rounded.md}"
    padding: 12px 16px
  auth-hero:
    backgroundColor: "{colors.canvas-dark}"
    textColor: "{colors.on-dark}"
    typography: "{typography.display}"
    padding: 24px
---

## Overview

The cria.chat app is the pocket version of a **round-the-clock salesperson**: AI agents that qualify leads and sell automatically on WhatsApp, Instagram and more, while the business owner follows along, takes over conversations and closes deals. The design has to convey three things at once: **speed** (fast replies, a clean list, nothing in the way), **trust** (a serious SaaS/fintech product where merchants see customers and money) and **warmth** (rounded corners, a vivid green, direct language).

The identity, defined in the 037 Brand Application Manual, is **dark and luminous**: near-black backgrounds, a highly saturated neon green as the single shout of color, a deep forest green for structure, and light geometric typography. The symbol (three dots in a green gradient plus two arcs forming a smiling "C") reads both as a loading indicator and as a conversation. That double reading is the core concept and should show up in the product (loading, empty states, splash).

The UI strategy is **update, not rupture**. The manual states that the new dark green deliberately follows the color of the current interface (the web app sidebar), so customers still recognize the product. The mobile app therefore keeps **Forest Green as the "chrome" color** (header, structural elements) over content surfaces, and uses **Neon Green only where there is action or selection**.

**Key Characteristics:**
- Neon (`{colors.primary}`) is the single "tap here / selected / new" signal. Always with `{colors.on-primary}` (black) text on top, never as text on a light background.
- Forest (`{colors.primary-deep}`) is structure: header, default avatar, human-sent message bubble, links on light surfaces.
- Violet (`{colors.accent-ai}`) is reserved for **anything produced by AI/agents** (a proposal, see "Known Gaps").
- Light and dark themes are both first-class. The manual is dark-first (cover, ads, booth) and the current web product is light, so the app supports both.
- **Inter** is the only typeface (already configured in the repo): 600 for titles, 500 for UI, 400 for body, 300 only for large lead text.
- Generous, consistent corners: pill for actions, 14 for fields, 20 for cards and bubbles, 28 for sheets.
- Flat and quiet: no elevation shadows. Depth comes from surface changes, hairlines and a single brand glow reserved for highlight moments.
- Minimal outline icons with rounded geometry and a SaaS/fintech feel (the manual's "Graphic Universe").

**Voice and tone (microcopy):** product copy is Brazilian Portuguese (pt-BR), second person ("você"), direct, confident, sales-oriented. Campaign line: *"Enquanto você fecha um, o cria.chat já separou o próximo."* Positioning: *"O seu vendedor de plantão."* Always write **cria.chat** in lowercase (one manual piece shows "Cria.chat" capitalized; treat it as an inconsistency, not a rule). Avoid technical jargon in messages to the merchant; use the data style (`{typography.data}`) only for system data.

## Colors

> **Token origin:** every color below is tagged **(manual)** when it appears in the Brand Application Manual, or **(derived)** when it was proposed here to cover a mobile need the manual does not address. Derived tokens should be validated with 037.

### Brand & Accent
- **Neon Green** (`{colors.primary}`, #70F250, RGB 112 242 80) **(manual)**: the main brand color. Fills the primary CTA, selected filter chip, active tab icon pill, send button, unread badge and the app icon. Text on it is always `{colors.on-primary}`.
- **Forest Green** (`{colors.primary-deep}`, #083F3A, RGB 8 63 58) **(manual)**: the structural color, equivalent in spirit to today's web sidebar. Header, fallback avatar, human-sent bubble, link on light. Text on it: white.
- **Violet** (`{colors.accent-ai}`, #6D37FF, RGB 109 55 255) **(manual; proposed role)**: in the manual it only appears in the palette and in Instagram profile highlights. Here it is the exclusive accent for **AI-agent content** (bubble, badge, "AI replying" indicator). Text on it: white (~5.8:1).

### Neutrals
- **Black** (`{colors.ink}`, #0C0C0C) **(manual)**: primary text on light, dark-theme canvas, toast background.
- **Graphite** (`{colors.graphite}`, #333333) **(manual)**: borders and dividers in the dark theme, disabled states in dark.
- **Light Gray** (`{colors.mist}`, #EEEEEE) **(manual)**: grouped background (`{colors.canvas-grouped}`), incoming bubble, search field, icon button. It is also the text and wordmark color on dark backgrounds (`{colors.on-dark}`), as on the manual's cover.
- **White** (`{colors.canvas}`, #FFFFFF) **(derived)**: light-theme canvas (today's conversation list is white).
- **Dark surfaces** (`{colors.surface-dark-raised}` #161616, `{colors.surface-dark-overlay}` #1F1F1F) **(derived)**: elevation steps above `{colors.canvas-dark}` (cards, composer, incoming bubble in dark).
- **Secondary text** (`{colors.ink-muted}` #5C5C5C ≈ 6.7:1 on white; `{colors.ink-subtle}` #767676 ≈ 4.5:1; `{colors.on-dark-muted}` #A8A8A8) **(derived)**.
- **Hairline** (`{colors.hairline}` #E4E4E4 on light; `{colors.hairline-dark}` = graphite on dark) **(derived)**.
- **Scrim** (`{colors.scrim}`) **(derived)**: backdrop behind bottom sheets and modals.

### Semantic
Success `{colors.success}` #2FB344, Info `{colors.info}` #228BE6, Warning `{colors.warning}` #FF7A00 and Error `{colors.error}` #FF3B30 **(manual)**.

The base colors fail contrast for small text on white, so **(derived)** `-strong` variants exist (`{colors.success-strong}`, `{colors.info-strong}`, `{colors.warning-strong}`, `{colors.error-strong}`), used for text and icons on light and for fills that carry white text. **Tints** (`{colors.success-tint}` etc., ~14–16% opacity) make chip and banner backgrounds; text on them is `{colors.ink}`.

Conversation status mapping: **Open** → info, **Pending** → warning, **Resolved** → success, **Snoozed** → graphite. Always pair color with a text label or icon; color is never the only signal.

### Contrast table (my own calculation, WCAG 2.x, approximate; validate with a tool)

| Combination | Ratio | Use |
|---|---|---|
| `{colors.ink}` on `{colors.primary}` | ~13.5:1 | CTA, selected chip, badge |
| `{colors.primary}` on `{colors.ink}` | ~13.5:1 | Neon as text/icon on dark |
| `{colors.primary}` on `{colors.primary-deep}` | ~8.1:1 | Active icon in header |
| White on `{colors.primary-deep}` | ~11.8:1 | Header, sent bubble, avatar |
| `{colors.primary-deep}` on white | ~11.8:1 | Link on light |
| White on `{colors.accent-ai}` | ~5.8:1 | AI bubble |
| **`{colors.primary}` on white** | **~1.5:1** | **Forbidden** for text, icons or standalone borders on light |
| White on `{colors.success}` / `{colors.info}` / `{colors.error}` | ~2.7 / 3.6 / 3.5 | Fails for small text; use the `-strong` variants |
| `{colors.ink}` on success / info / warning / error | ~7.1 / 5.5 / 7.5 / 5.5 | Passes |

### Brand Gradient
The manual uses a very subtle **green vignette** in the corners of dark backgrounds (cover and campaign pieces: near-black with green "bleeding" in from the corners). That is the only gradient allowed, and only on **brand surfaces**: splash, login, onboarding, campaign headers. Never on lists, chat, forms or cards. Recipe (derived): `{colors.canvas-dark}` base with a radial of `{colors.primary}` at ~12–16% opacity anchored to one or two opposite corners.

## Typography

### Font Family
- **Inter** (single family, already configured in the repo): all UI and in-app communication. Weights used: 300, 400, 500, 600.
- **System data:** use Inter with tabular numerals (`fontVariant: ['tabular-nums']`) for contact IDs (e.g. "IG: 2528…"), phone numbers, counters and metrics. This is the `{typography.data}` token.

> **Deviation from the manual:** the manual specifies Satoshi (primary), PP Editorial New (secondary) and Geist Mono (system). The app uses Inter for everything because it is already in the repo. Inter is a neutral grotesque with similar legibility; the geometric personality of Satoshi is approximated through weight, tight tracking at large sizes and the brand colors. If brand surfaces (splash, onboarding) later need more personality, Satoshi can be added just for those screens. Inter is open source (SIL OFL), so there is no licensing concern for embedding.

### Hierarchy

| Token | Size/Line | Weight | Tracking | Use |
|---|---|---|---|---|
| `{typography.display}` | 34/40 | 600 | -0.68 | Splash, login, onboarding |
| `{typography.title-lg}` | 24/30 | 600 | -0.36 | Screen title, highlighted numbers |
| `{typography.title-md}` | 20/26 | 600 | -0.2 | Section title, sheet and empty-state title |
| `{typography.title-sm}` | 17/22 | 600 | -0.1 | Header title, open contact name |
| `{typography.lead}` | 18/27 | 300 | 0 | Airy supporting text in onboarding (the light weight echoes the manual's airy feel) |
| `{typography.body}` | 16/24 | 400 | 0 | Paragraphs, field values |
| `{typography.body-strong}` | 16/24 | 600 | 0 | Name in the list, inline emphasis |
| `{typography.message}` | 15/22 | 400 | 0 | Text inside bubbles |
| `{typography.caption}` | 13/18 | 400 | 0 | Last-message preview, helper text |
| `{typography.caption-strong}` | 13/18 | 500 | 0 | Chips, field labels |
| `{typography.button}` | 16/20 | 500 | 0 | Button labels |
| `{typography.overline}` | 11/14 | 600 | +0.66, uppercase | "PRIVATE NOTE", group headers |
| `{typography.micro}` | 11/14 | 400 | +0.1 | Timestamps, tab labels |
| `{typography.data}` | 13/18 | 400 | 0 | System data, tabular numerals |

### Principles
- **Slightly negative tracking only at large sizes** (≥ 17): Inter's default tracking runs wide, so tightening headlines gives a more compact, branded cadence. At 16 and below, tracking stays at zero (11px micro gets a hair of positive tracking for legibility).
- **600 for titles, 500 for UI labels, 400 for body, 300 only at ≥ 18.** Never use 300 on small text; it loses legibility on small screens.
- **Body at 16**, messages at 15 so more conversation fits without crowding.
- **Numbers:** metrics and counts use `{typography.title-lg}` or `{typography.display}` with tabular numerals so columns align.
- **Fonts in React Native:** each weight is a separate family on Android (`Inter-Light`, `Inter-Regular`, `Inter-Medium`, `Inter-SemiBold`). Map token → family instead of relying on `fontWeight` with a custom font. **Check which weights the repo already loads**; if one is missing (for example Light or SemiBold), load it or map to the nearest weight and adjust the token.
- **System fallback:** `system-ui` while fonts load (`expo-font`, keep the splash up until ready).

## Layout

### Spacing System
- **Base unit:** 4. Structure uses multiples of 8 (8/16/24/32/48). Units are dp (points).
- **Tokens:** `{spacing.xxs}` 4 · `{spacing.xs}` 8 · `{spacing.sm}` 12 · `{spacing.md}` 16 · `{spacing.lg}` 20 · `{spacing.xl}` 24 · `{spacing.xxl}` 32 · `{spacing.xxxl}` 48.
- **Screen side margin:** `{spacing.gutter}` (16) in lists and chat; 24 on login, onboarding and long forms.
- **Conversation row:** minimum height 72, padding 12 × 16.
- **Touch targets:** minimum 44 × 44 (iOS) / 48 × 48 (Android). 24 dp icons with expanded hit area (`hitSlop`).
- **Safe areas:** header = 56 + top inset; tab bar = 56 + bottom inset; composer respects the keyboard and the bottom inset.

### Navigation Structure
Forest header on top, light (or dark) content in the middle, tab bar at the bottom. Main tabs are inherited from the boilerplate (in Chatwoot: Conversations, Notifications, Settings; confirm in your fork). Items from the web product that may become screens depending on scope: Contacts, Reports, Campaigns, CRM, Labels, Canned Responses.

### Whitespace Philosophy
Generous breathing room on brand screens (login, onboarding, empty states: ≥ 48 of air above the title) and controlled density on work screens (list, chat). When the brand symbol (dots + arcs) is used as a graphic, it may be **cropped by the screen edge and scaled up** (as on the tote bag and posters in the manual), never squeezed between content.

## Elevation & Depth

| Level | Treatment | Use |
|---|---|---|
| Flat | No shadow, no border | Lists, chat, header, tab bar |
| Hairline | 1px `{colors.hairline}` (light) / `{colors.hairline-dark}` (dark) border | Cards on canvas, fields, tab bar (top border) |
| Grouped | White cards on `{colors.canvas-grouped}`, no border | Settings screens |
| Overlay | `{colors.scrim}` behind + sheet in `{colors.canvas}` | Bottom sheets, modals |
| Brand glow | Neon radial at ~12–16% in the background, and a soft neon halo around the icon/symbol | Splash, login, onboarding, standout success moments |

**Shadow philosophy.** No elevation shadows on cards, buttons or text. Elevation comes from (a) surface change (white ↔ light gray, black ↔ #161616 ↔ #1F1F1F), (b) hairlines and (c) the scrim. The manual shows a neon halo around the glass app icon, and that is the brand's only "light effect": reserve it for highlight moments. On Android, default to `elevation: 0`.

## Shapes

### Border Radius Scale

| Token | Value | Use |
|---|---|---|
| `{rounded.none}` | 0 | Full-bleed hero images |
| `{rounded.xs}` | 6 | Inline tags, code blocks |
| `{rounded.sm}` | 10 | Attachment thumbnails, inline images |
| `{rounded.md}` | 14 | Text fields, toasts |
| `{rounded.lg}` | 20 | Cards, message bubbles |
| `{rounded.xl}` | 28 | Bottom sheets (top corners) |
| `{rounded.pill}` | 9999 | Buttons, chips, search, badges, active tab pill |
| `{rounded.full}` | 9999 / 50% | Avatars, icon buttons, send button |

Radii follow the manual: large corners on the palette cards, softly rounded arc ends in the symbol, "squircle" app icon. The values above were **measured visually from the manual's proportions (derived)**.

### App Icon & Symbol
- **App icon (primary):** neon green square with the black symbol (top-right variant on the manual's "Logo" page). Deliver 1024 × 1024 with no rounding (iOS applies the mask). On Android, use an adaptive icon with the symbol as foreground over a `{colors.primary}` background.
- **Manual variants:** black background + green symbol (for use on light), and black background + white/gray symbol.
- **Wordmark:** "cria.chat" in lowercase, with the dot in green on the colored versions. On dark use `{colors.on-dark}` (#EEEEEE) for the letters; on light, black. Horizontal and vertical versions.
- **Symbol as graphic:** three dots (neon, mid green, dark green) + two arcs. A gray **outline** version for empty-state backgrounds; a giant, **cropped solid** version for splash/onboarding.
- **The manual defines no clear-space rule or minimum size for the logo** (see Known Gaps). Provisional: minimum clear space = the height of one of the dots; isolated symbol ≥ 24 dp, wordmark ≥ 80 dp wide.

### Interface Icons
The Graphic Universe defines **minimal outline icons with rounded geometric construction and a SaaS/fintech feel** (bar chart with dollar sign, coins, bank, wallet, briefcase, pie chart, store, location pin, globe, mail, rocket, checklist, gift, crossed-out eye, user with dollar sign).
- 24 grid, 1.5–2 stroke, rounded caps and joins, no fill (fill only for the active tab state, optional).
- Color: `{colors.ink}`/`{colors.ink-muted}` on light, `{colors.on-dark}` on dark. Never neon on light.
- The manual's icons are a custom set. Ask 037 for the SVGs; meanwhile use an outline library with rounded strokes (for example Lucide or Phosphor, regular weight) and render with `react-native-svg`.
- Channel icons (WhatsApp, Instagram, etc.) appear **monochrome** inside the avatar badge so third-party colors don't enter the UI.

### Photography & Mascot
- **Photography** (campaigns): real people, warm and dark tones, or black and white with neon arcs overlaid. This is marketing content; inside the app, only in onboarding and campaign areas.
- **Mascot** (dark-green ninja warrior with neon outlines): the manual defines it for communication **"from the door inwards"**: closer to the customer and internal, **not used on social networks or ads**. In the app it fits empty states, onboarding and help. Confirm in-product use with 037.

## Components

> Measurements in dp. Documented states: **default, pressed, focus, disabled, error**. Do not document hover (mobile).

### Navigation

**`app-header`**: background `{colors.primary-deep}` in both themes, height 56 + top inset, title in `{typography.title-sm}` white, 24 icons in `{colors.on-dark}`. An active/attention icon may use `{colors.primary}` (8:1 on the green). No shadow, no bottom border. Status bar with light icons.

**`tab-bar`**: background `{colors.canvas}` (light) / `{colors.canvas-dark}` (dark), hairline top border, height 56 + bottom inset. 24 icons in `{colors.ink-muted}`, labels in `{typography.micro}`.
- Active (`tab-bar-item-active`): **56 × 32 neon pill behind the icon**, icon in `{colors.on-primary}`, label in `{colors.ink}`/`{colors.on-dark}`. The pill solves neon's contrast problem on light.
- Unread counter: `{component.unread-badge}` at the icon's top-right, with a 2 ring in the canvas color.

### Buttons

**`button-primary`**: the CTA. Background `{colors.primary}`, text `{colors.on-primary}` in `{typography.button}`, `{rounded.pill}`, height 52, horizontal padding 24, full width on form screens. **One per screen.**
- Pressed (`button-primary-pressed`): `transform: scale(0.97)` (the system-wide micro-interaction) over ~120 ms; no color change.
- Loading: label replaced by the `loading-symbol` in black.
- Disabled: background `{colors.mist}` (light) / `{colors.graphite}` (dark), text `{colors.ink-subtle}`.
- Focus (accessibility/keyboard): 2 ring in `{colors.primary-deep}` (light) / `{colors.primary}` (dark), offset 2.

**`button-secondary`**: transparent, 1.5 border `{colors.ink}` (light) / `{colors.on-dark}` (dark), text in the same color, pill, height 52.

**`button-deep`**: background `{colors.primary-deep}`, white text, pill, height 52. Main action on **dark surfaces where neon already dominates**, or a weighty second action on light (e.g. "Reply" next to a neon button).

**`button-destructive`**: background `{colors.error-strong}`, white text. Outlined variant: border and text `{colors.error-strong}`. Prefer the outlined one and ask for confirmation in a sheet.

**`button-icon`**: 44 × 44 circle, background `{colors.mist}` (light) / `{colors.graphite}` (dark), 24 icon. On the green header: background `rgba(238,238,238,0.14)`.

**`text-link`**: `{colors.primary-deep}` on light, `{colors.primary}` on dark, `{typography.button}` or `{typography.body}` underlined when inline.

### Chips, Badges & Avatar

**`filter-chip` / `filter-chip-selected`**: height 36, pill, padding 14. Default: transparent, hairline border, text `{colors.ink-muted}`. Selected: background `{colors.primary}`, text `{colors.on-primary}`, no border. Optional count in `{typography.micro}` next to the label (like "All 75", "Mine 0", "Unassigned 75" in the current product).

**`status-chip`**: height 24, pill, padding 10, background = the semantic tint, 6 dot in the base color and text `{colors.ink}` in `{typography.caption-strong}`. Status mapping in the Colors section.

**`label-chip`** (Chatwoot labels): background `{colors.mist}`, 8 dot in the user-defined color, text `{typography.caption-strong}`. A user's arbitrary color never becomes a chip background.

**`unread-badge`**: min 20 × 20, pill, background `{colors.primary}`, text `{colors.on-primary}` in `{typography.micro}` (500), padding 6, 2 ring in the canvas color.

**`avatar`**: circle; sizes 24, 32, 40, 48. Without a photo: background `{colors.primary-deep}`, white initials in `{typography.caption-strong}` (like the "AI", "LX" initials in the current product). **Channel badge:** 18 circle at the bottom-right, background `{colors.mist}`, black monochrome glyph, 2 ring in the canvas color.

### List & Conversation

**`conversation-item`**: min height 72, padding 12 × 16, transparent background over `{colors.canvas}`. 48 avatar · center column: name in `{typography.body-strong}` (1 line) and preview in `{typography.caption}` `{colors.ink-muted}` (1 line, ellipsis) · right column: time in `{typography.micro}` and `{component.unread-badge}`. Hairline divider starting after the avatar (left inset 76). Channel IDs ("IG: 2528…") in `{typography.data}`. Pressed: background `{colors.mist}` (light) / `{colors.surface-dark-raised}` (dark). In a tablet two-pane layout, the selected item uses `{colors.mist}`.

**`message-bubble-incoming`** (customer): background `{colors.mist}` (light) / `{colors.surface-dark-overlay}` (dark), text `{colors.ink}` / `{colors.on-dark}`, `{typography.message}`, radius 20 with 4 on the bottom-left corner (tail), padding 10 × 14, max width 80%, left-aligned.

**`message-bubble-outgoing`** (human agent): background `{colors.primary-deep}`, white text, radius 20 with 4 on the bottom-right corner, right-aligned.

**`message-bubble-ai`** (AI agent): background `{colors.accent-ai}`, white text, same shape as the sent bubble. Accompanied by the **mini cria.chat symbol (12)** next to the timestamp as a "sent by the agent" badge. Proposal; see Known Gaps.

**`message-bubble-private-note`**: background `{colors.warning-tint}`, 1 `{colors.warning}` border at ~40%, text `{colors.ink}`, `{typography.overline}` "PRIVATE NOTE" in `{colors.warning-strong}` above the text. Centered or right-aligned, following the boilerplate.

**`composer`**: container `{colors.canvas}` with hairline top border, padding 8 × 12, multiline field (min 44, radius 22, background `{colors.mist}`), 24 attachment/canned-response icons in `{colors.ink-muted}`, and **`composer-send-button`**: 44 circle in `{colors.primary}` with an up arrow in `{colors.on-primary}`; disabled in `{colors.mist}`. Segmented control **Reply | Private note**; in note mode the composer container switches to `{colors.warning-tint}`.

### Inputs & Forms

**`text-input`**: height 52, `{rounded.md}`, background `{colors.canvas}` (light) / `{colors.surface-dark-raised}` (dark), 1 hairline border, text `{typography.body}`, placeholder `{colors.ink-subtle}`. Label above in `{typography.caption-strong}`.
- Focus: 2 border in `{colors.primary-deep}` (light) / `{colors.primary}` (dark).
- Error: 2 `{colors.error-strong}` border + icon + helper message in `{colors.error-strong}` below.
- Disabled: background `{colors.mist}`, text `{colors.ink-subtle}`.

**`search-input`**: height 44, pill, background `{colors.mist}`, no border, 20 search icon in `{colors.ink-muted}`, text `{typography.body}`.

**`settings-row`**: height 56, 24 outline icon on the left, title `{typography.body}`, value or chevron on the right. Switches: on-track `{colors.primary-deep}` (light) / `{colors.primary}` (dark), white/black thumb.

### Surfaces

**`card`**: background `{colors.canvas}`, `{rounded.lg}`, padding 16, 1 hairline border (on canvas) or no border (on `{colors.canvas-grouped}`). No shadow.

**`bottom-sheet`**: background `{colors.canvas}` / `{colors.surface-dark-raised}`, `{rounded.xl}` on the top corners, padding 16 × 20, 36 × 4 drag handle in `{colors.graphite}` at 30%, `{colors.scrim}` behind. Used for assigning an agent, applying a label, canned responses and confirmations.

**`toast`**: background `{colors.ink}` in both themes (with `{colors.hairline-dark}` border in dark), text `{colors.on-dark}` in `{typography.caption-strong}`, `{rounded.md}`, padding 12 × 16, 20 icon in the semantic **base** color (passes 5.5:1 or better on black). Appears at the top, under the header; dismisses after ~3 s.

### System & Brand States

**`loading-symbol`**: the symbol's three dots pulsing in sequence (neon → mid green → dark green), ~900 ms cycle, 32/48 dp. It is the brand's loading indicator: full screen and inside buttons. With "reduce motion" on, it is static.

**`skeleton`**: blocks in `{colors.mist}` → `{colors.hairline}` with a soft shimmer (light); `{colors.surface-dark-raised}` → `{colors.surface-dark-overlay}` (dark). Prefer skeletons over spinners in lists.

**`empty-state`**: centered, illustration = **cropped gray outline symbol** or a mascot pose, title `{typography.title-md}`, text `{typography.body}` in `{colors.ink-muted}`, optional `{component.button-primary}` CTA. Mirror the brand voice (e.g. "Nenhuma conversa por aqui. Quando um cliente chamar, o cria.chat avisa você.").

**`auth-hero`**: splash, login, onboarding. Background `{colors.canvas-dark}` with brand glow, symbol or wordmark in `{colors.on-dark}`, headline in `{typography.display}`, `{component.button-primary}` CTA anchored to the bottom with 24 padding.

## Do's and Don'ts

### Do
- Use `{colors.primary}` (Neon) for **action and selection**: CTA, selected chip, active tab, send, unread. Always with `{colors.on-primary}` on top.
- Keep the **header in `{colors.primary-deep}`** in both themes: it is the visual bridge to the current web app.
- Use `{colors.accent-ai}` only for AI/agent content, so users can tell at a glance what the agent did versus a human.
- Write "cria.chat" in lowercase; use the official wordmark versions from the manual.
- Use Inter 600 for titles, 500 for UI, 400 for body, and 300 only at ≥ 18.
- Use `transform: scale(0.97)` as the pressed state of every button.
- Ensure touch targets ≥ 44 dp and text contrast ≥ 4.5:1; use the `-strong` semantic variants.
- Show status with color **and** a label/icon.
- Use the symbol (dots + arcs) as graphic and as loader: it is the brand concept.

### Don't
- Don't use neon as text, icon or border on a light background (≈1.5:1).
- Don't introduce any accent beyond neon (action), forest (structure) and violet (AI only). Semantic colors exist only for states.
- Don't put shadows on cards, buttons or text; don't use Android `elevation`.
- Don't use gradients outside brand surfaces (splash, login, onboarding).
- Don't use users' arbitrary colors (labels) as chip or bubble backgrounds.
- Don't use the mascot on social networks or ads; in the app, only in empty states, onboarding and help (to be confirmed).
- Don't mix radius grammars: pill for actions, 14 for fields, 20 for cards/bubbles, 28 for sheets.
- Don't use weight 300 on small text.
- Don't use white on `{colors.success}`, `{colors.info}` or `{colors.error}` for small text; use `-strong` or black text.
- Don't distort or recolor the logo outside the manual's versions (colored, white and black).

## Responsive Behavior

### Breakpoints (dp)

| Name | Width | Key Changes |
|---|---|---|
| Compact phone | ≤ 359 | Shortened tab labels; side margin 16; `{typography.display}` drops to 30/36 |
| Phone | 360–429 | Reference layout |
| Large phone / folded foldable | 430–599 | Bubbles max width 75%; side margin 20 on forms |
| Tablet / unfolded foldable | ≥ 600 | **Two-pane** (list on the left ~360 + conversation on the right); tab bar becomes a side rail from ≥ 768 (optional) |

### Collapsing Strategy
- **Header:** a single title + up to 2 actions; extras go into a bottom-sheet menu.
- **Conversation filters:** chips scroll horizontally; they never wrap onto two lines.
- **Tablet:** cards in 2 columns in Settings and Reports; max reading content width 640.
- **Dynamic type:** respect the system font size up to 1.3×; cap with `maxFontSizeMultiplier={1.2}` on badges, chips and the tab bar so the layout doesn't break.

### Image Behavior
- Campaign photos: `resizeMode="cover"`, `expo-image` with caching. Prefer vertical crops on phones.
- Chat attachments: thumbnail with `{rounded.sm}`, max width 240, aspect ratio preserved.

## Motion

The manual defines no motion; this section is **derived**.
- **Duration:** 120 ms (touch feedback), 200–250 ms (component transitions), 300 ms (sheets). Default easing: Reanimated `Easing.out(Easing.cubic)`.
- **Touch:** `scale(0.97)` on buttons and chips. Light haptic on send and on filter selection (optional).
- **Incoming message:** fade + 8 dp upward shift, 200 ms.
- **Brand loading:** sequential pulse of the three dots (see `loading-symbol`).
- **Reduce motion:** with the system preference on, replace animations with a short fade or a static state.

## Accessibility

- Contrast: see the contrast table. Target WCAG AA for all text and informative icons.
- Minimum targets 44 × 44 (iOS) / 48 × 48 (Android).
- `accessibilityLabel` on every icon-only button; `accessibilityRole` on chips, tabs and switches with `accessibilityState` (selected, disabled).
- AI messages must be identifiable by text for screen readers ("Sent by AI agent"), not just by the violet color.
- Error states: icon + text, never just a red border.
- Visible focus for keyboard/switch control on fields and buttons.

## Iteration Guide

1. Work on **one component at a time** and reference its YAML key (`{component.conversation-item}`, `{component.message-bubble-ai}`).
2. Variants (`-pressed`, `-selected`, `-active`) live as separate entries in `components:`.
3. Use `{token.refs}` everywhere; **never inline hex** in UI code.
4. Document only default, pressed, focus, disabled and error; no hover.
5. Before adding color, try **changing the surface** (white → light gray, black → #161616) or using a hairline.
6. Unsure between neon and forest? If it is **action or selection**, neon (with black text). If it is **structure or identity**, forest.
7. Unsure between human and AI? Forest = human; violet = AI.
8. Every new derived token goes into the origin table below and gets reviewed with 037.

## Implementation in the Boilerplate (chatwoot-mobile-app)

- **Stack:** React Native + Expo, pnpm, Reanimated, Storybook (`.storybook`) and Cursor rules in `.cursor/rules`. Suggestion: **add a rule in `.cursor/rules` pointing to this DESIGN.md** so coding agents respect the tokens, and document each component in Storybook.
- **Where tokens live:** replace the palette inherited from Chatwoot (check your fork's theme/Tailwind file under `src/`) with a single tokens module. Example shape:

```ts
// src/theme/tokens.ts (suggested path; adjust to your fork)
export const colors = {
  primary: '#34A085',
  onPrimary: '#0C0C0C',
  primaryDeep: '#083F3A',
  accentAi: '#6D37FF',
  ink: '#0C0C0C',
  graphite: '#333333',
  mist: '#EEEEEE',
  success: '#2FB344', info: '#228BE6', warning: '#FF7A00', error: '#FF3B30',
  // derived
  successStrong: '#1F7A30', infoStrong: '#1668B8',
  warningStrong: '#B35400', errorStrong: '#C9251B',
  hairline: '#E4E4E4', inkMuted: '#5C5C5C', inkSubtle: '#767676',
} as const;

export const radius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28, pill: 9999 } as const;
export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 48 } as const;
```

- **Light/dark theme:** expose tokens by **role** (`surface`, `surfaceRaised`, `textPrimary`, `textMuted`, `border`, `bubbleIncoming`, `bubbleOutgoing`…) and resolve per theme, instead of using hex in components.
- **Fonts:** Inter is already configured. Verify the loaded weights (300, 400, 500, 600) against the typography tokens and map each token to its family (`Inter-Light`, `Inter-Regular`, `Inter-Medium`, `Inter-SemiBold`).
- **Brand glow/gradient:** `expo-linear-gradient` or `react-native-svg` (RadialGradient) on brand screens only.
- **App icon and splash:** configure in `app.config.ts` (1024 icon, Android adaptive icon with `#70F250` background, splash with `#0C0C0C` background).
- **i18n:** the boilerplate uses Crowdin (`crowdin.yml`); keep pt-BR as the source language, in the brand voice.

## Known Gaps

**Token origin**

| Group | Origin |
|---|---|
| Neon, Forest, Black, Violet, Light Gray, Graphite | **Manual** ("Main colors" page) |
| Success, Info, Warning, Error | **Manual** ("Semantic colors" page) |
| Dark surfaces, hairlines, secondary text, tints, `-strong` variants, scrim | **Derived** |
| Type scale in dp, UI weights, tracking, **Inter as typeface** | **Derived / team decision** (the manual specifies Satoshi, PP Editorial New, Geist Mono) |
| Spacing, radii, heights, components, motion, accessibility | **Derived** |
| Violet's role (AI), neon on chip/tab/badge, always-forest header | **Proposal**; validate with 037 |

**Pending items and risks**
- The manual **does not define** spacing, radii, states (pressed, disabled, error), dark-mode UI, motion, icon stroke specs, or the logo's **clear space and minimum size**. All of that was proposed here.
- **Typos in the manual:** the Warning orange appears as "0FF7A00" and the Forest Green as "#O83F3A" (letter O instead of zero). The RGB values were used (255 122 0 → `#FF7A00`; 8 63 58 → `#083F3A`). Ask 037 to correct it.
- **Typeface deviation:** using Inter instead of the manual's typography is a conscious deviation. Let 037 know, and decide whether brand screens (splash, onboarding) should later adopt Satoshi.
- **Success green vs. neon:** the current web app uses a green close to `{colors.success}` on chips and badges. In the app, chips and badges use neon (brand) and `{colors.success}` is kept for success states only. Decide whether the web migrates too, for cross-platform consistency.
- **Violet:** the manual gives it no function. Associating it with AI is our proposal.
- **Icons:** the manual shows the set but does not provide the files; the suggested library is provisional.
- **Mascot in product:** the manual restricts it to "from the door inwards"; confirm whether app screens qualify.
- **Chatwoot conventions** (private note, status, labels, assignment) were assumed; review against the actual fork code.
- Photography and campaign pieces (booth, cinema, tote bag, uniform) are **brand content**, not UI tokens; they were used only as a visual-language reference.