# V Rising Config Forge — Design System Specification

## 1. Visual Direction & Philosophy

**Theme:** Vardoran Blood Ledger — a gothic vampire citadel workbench inspired by _V Rising_ castle sanctums, obsidian stone altars, and blood-etched silver ledgers.
**Posture:** High-density, precision form-heavy utility wrapped in nocturnal obsidian, deep crimson, aged bone, and arterial blood-red accents. Every control is crisp, labeled, keyboard-navigable, and immediately scannable at 1024px–1920px+.

## 2. Color Tokens (CSS Custom Properties)

- **Surfaces (Obsidian & Crypt Stone):**
  - `--bg-canvas`: `#0b090c` (Nocturnal abyss frame)
  - `--bg-sidebar`: `#120e14` (Dark crypt stone panel)
  - `--bg-sidebar-card`: `#1a141d` (Elevated crypt card)
  - `--bg-sidebar-active`: `#271822` (Active crimson-tinted slate)
  - `--bg-parchment`: `#141017` (Primary ledger stone surface)
  - `--bg-parchment-elevated`: `#1c1620` (Card/section surface)
  - `--bg-parchment-recessed`: `#0f0c12` (Input wells, grouped blocks, code tags)
  - `--bg-parchment-hover`: `#251c2a` (Interactive hover state)
- **Ink & Typography (Bone & Ash):**
  - `--ink-primary`: `#efe8df` (Pale bone primary text)
  - `--ink-secondary`: `#b8aa9d` (Muted ash for labels and helper copy)
  - `--ink-muted`: `#85776b` (Subtle hints, bounds, and disabled text)
  - `--ink-on-dark`: `#f5efe6` (Header / sidebar light bone text)
  - `--ink-on-dark-muted`: `#a8998c` (Sidebar secondary text)
- **Accents (Blood & Crimson):**
  - `--accent-gold`: `#b82535` (Arterial blood-red primary border/highlight)
  - `--accent-gold-bright`: `#e03246` (Bright blood-moon crimson highlight)
  - `--accent-crimson`: `#7a131f` (Deep sanguine seal action)
  - `--accent-crimson-hover`: `#991928`
- **Semantic Status:**
  - `--status-error-bg`: `#2b1115`
  - `--status-error-border`: `#e04352`
  - `--status-error-ink`: `#ffb3ba`
  - `--status-warn-bg`: `#2b2111`
  - `--status-warn-border`: `#d99326`
  - `--status-warn-ink`: `#ffdca8`
  - `--status-ok-bg`: `#10261a`
  - `--status-ok-border`: `#2e8b57`
  - `--status-ok-ink`: `#a3f0c1`
- **Borders & Dividers:**
  - `--border-subtle`: `#2b2130`
  - `--border-strong`: `#43324a`
  - `--border-dark`: `#241a29`
  - `--focus-ring`: `#e03246`

## 3. Typography Scale

- `--font-display`: `'Palatino Linotype', 'Book Antiqua', Georgia, serif`
- `--font-sans`: `'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif`
- `--font-mono`: `'Cascadia Code', Consolas, 'Courier New', monospace`
- Scale:
  - `--text-xs`: `0.75rem` (12px) — badges, bounds, mono keys
  - `--text-sm`: `0.8125rem` (13px) — field labels, helper notes, compact controls
  - `--text-base`: `0.875rem` (14px) — standard inputs, body text
  - `--text-md`: `1rem` (16px) — section headers, card titles
  - `--text-lg`: `1.15rem` (18.4px) — panel headers
  - `--text-xl`: `1.35rem` (21.6px) — application brand title

## 4. Spacing & Layout Grid

- 4px base unit: `--space-1` (4px), `--space-2` (8px), `--space-3` (12px), `--space-4` (16px), `--space-5` (20px), `--space-6` (24px).
- **App Shell:**
  - Top Header Bar (`58px` min-height): Brand crest + title ("V Rising Config Forge") + subtitle on left; validation summary badge, "How to apply" modal button, "Copy JSON", and "Download <filename>" on right.
  - Main Workspace (`calc(100vh - 58px)`):
    - **Left Sidebar (`290px` fixed width):** Config Library (localStorage autosaved), New Game Config / New Host Config, Import JSON (button + drag-and-drop zone), Duplicate, Delete (with confirmation), dismissible Import Error banner.
    - **Main Editor Pane (`1fr` flexible width, scrollable):**
      - Quick Presets card (for Game configs, featuring one-click "Allow teleport with any items")
      - Grouped Ledger Section cards (Travel & Teleport first, followed by General/Mode, Death & Loot, Resources & Rates, Vampire Stats, Units, Castle + Heart Limits table, Day/Night, Crafting, Inactivity, Trader, and Advanced / Other Keys raw JSON editors).
