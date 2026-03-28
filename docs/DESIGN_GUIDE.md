# NoUploadPDF — Design Guide

This guide defines the visual and UX system used in the landing page.
Use it as the source of truth when building new UI in the app — screens, panels, modals, settings, and any other interface.

The goal is a consistent, minimal, technical-feeling product. Clean and functional, not decorative.

---

## 1. Foundations

### Colors (CSS variables — already in globals.css)

| Token | Hex | Use |
|---|---|---|
| `background` | `#FAFAF9` | Page/app background — warm off-white |
| `foreground` | `#1A1A1A` | Primary text — near-black, never pure black |
| `card` | `#FFFFFF` | Card/panel surfaces — pure white on warm bg |
| `card-foreground` | `#1A1A1A` | Text inside cards |
| `border` | `#E5E5E3` | All borders — warm light gray |
| `muted` | `#F2F2F0` | Subtle fill backgrounds (hover states, secondary areas) |
| `muted-foreground` | `#6B6B6B` | Secondary/supporting text, labels, captions |
| `accent` | `#E8613C` | Primary brand color — CTAs, icons, active states, highlights |
| `accent-foreground` | `#FFFFFF` | Text on accent backgrounds |
| `primary` | `#1A1A1A` | Primary button fill (dark) |
| `primary-foreground` | `#FAFAF9` | Text on primary buttons |
| `secondary` | `#F2F2F0` | Secondary button/tag fill |
| `emerald` | `#16A34A` | Success states, completed indicators |
| `destructive` | red oklch | Errors, destructive actions |
| `ring` | `#1A1A1A` | Focus ring color |

**Rules:**
- Never use pure white (`#FFFFFF`) as page background. Use `background` (`#FAFAF9`).
- Use `card` (`#FFFFFF`) for surfaces that need to "pop" against the background (panels, modals, dropzones).
- Never use pure black. Use `foreground` (`#1A1A1A`).
- Use `accent` sparingly — for one primary action per screen, active states, and important icons.

---

### Typography

**Fonts:**
- Body/UI: **Space Grotesk** (`font-sans`) — 400, 500, 600, 700
- Mono/code/labels: **JetBrains Mono** (`font-mono`) — for file names, sizes, status text, timestamps, keyboard shortcuts, metadata

**Scale (Tailwind classes):**

| Use | Class | Size |
|---|---|---|
| Page title / screen heading | `text-2xl font-bold tracking-tight` | 24px |
| Section heading | `text-xl font-semibold tracking-tight` | 20px |
| Card/panel title | `text-[15px] font-semibold` | 15px |
| Body | `text-sm` | 14px |
| Secondary / supporting | `text-xs` | 12px |
| Micro label (caps) | `font-mono text-[10px] uppercase tracking-widest` | 10px |
| File names, sizes, stats | `font-mono text-[12px]` or `text-[11px]` | 11–12px |

**Rules:**
- Headings: always `tracking-tight`
- Labels/eyebrows above sections: `font-mono text-[10px] text-accent uppercase tracking-widest`
- File names, timestamps, status output: always `font-mono`
- Body text: `text-sm leading-relaxed`
- Muted/secondary text: `text-muted-foreground`

---

### Border Radius

| Token | Value | Use |
|---|---|---|
| `rounded-lg` (`--radius`) | 8px | Default — buttons, inputs, icon containers |
| `rounded-xl` | ~11px | Cards, panels, modals, dropzones, list items |
| `rounded-2xl` | ~14px | Large containers, app frames |
| `rounded-full` | 9999px | Badges, pills, avatar chips, status dots |
| `rounded-md` | ~6.5px | Small buttons (xs/sm), inline tags |

**Rules:**
- Never use `rounded-none` in app UI (reserved for overrides only).
- Cards and panels: `rounded-xl`.
- Buttons: `rounded-lg` (default from the component).
- Status badges / labels: `rounded-full`.
- Icon containers: `rounded-lg` (square with icon inside).

---

### Spacing & Layout

**Padding:**
- Card/panel internal padding: `p-6` (large), `p-4` (default), `p-3` (compact/small)
- Section padding: `py-24 md:py-32` (landing page) — in app, use `py-8 md:py-12` for full sections
- Container max-width: `max-w-5xl mx-auto px-6` — use this for any full-width layouts

**Gaps:**
- Between cards in a grid: `gap-3`
- Between list items: `space-y-3`
- Between icon + label in a row: `gap-2` or `gap-2.5`
- Between sections: `border-t border-border` to visually separate areas

---

### Shadows

Use shadows only to lift surfaces — never for decoration.

| Use | Shadow class |
|---|---|
| Cards, panels (default) | none — just `border border-border` |
| Cards on hover | `hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)]` |
| Primary CTA button | `shadow-[0_1px_3px_rgba(232,97,60,0.3)]` |
| Floating elements (dropzones, pills) | `shadow-[0_1px_2px_rgba(0,0,0,0.04)]` |
| Modals / app frame | `shadow-[0_2px_20px_rgba(0,0,0,0.06)]` |

**Rules:**
- No heavy shadows. Light product, not deep shadows.
- Use `ring-1 ring-foreground/10` instead of shadows for card elevation (as in the Card component).

---

## 2. Components

### Button

The Button component is already set up. Use these variants consistently:

| Variant | Use |
|---|---|
| `default` (dark) | Primary action — the one most important thing on the screen |
| `accent` (via className) | Buy / conversion CTA — `bg-accent text-accent-foreground` |
| `outline` | Secondary action — "Cancel", "See details" |
| `ghost` | Inline/tertiary — toolbar actions, icon buttons |
| `destructive` | Delete, remove file, irreversible action |

**Sizes:**
- `size="lg"` — primary CTA, `h-11`
- `size="default"` — most UI buttons, `h-8`
- `size="sm"` — compact toolbars, `h-7`
- `size="icon"` — icon-only toolbar buttons, `size-8`

**CTA button (accent):**
```tsx
<Button
  size="lg"
  className="h-11 gap-2 bg-accent px-6 text-accent-foreground text-sm shadow-[0_1px_3px_rgba(232,97,60,0.3)] hover:bg-accent/90"
>
  Action label
  <ArrowRight size={16} weight="bold" />
</Button>
```

**Primary button (dark):**
```tsx
<Button size="default">
  Action label
</Button>
```

**Secondary/outline:**
```tsx
<Button variant="outline" size="default">
  Secondary action
</Button>
```

---

### Badge / Status Chips

Use `Badge` for status, labels, and small informational tags.

```tsx
// Status: accent
<Badge variant="outline" className="border-accent/25 bg-accent/5 text-accent">
  Active
</Badge>

// Status: success
<Badge variant="outline" className="border-emerald/25 bg-emerald/5 text-emerald">
  Completed
</Badge>

// Status: neutral
<Badge variant="secondary">
  Processing
</Badge>

// Pill label (section eyebrow)
<Badge variant="outline" className="h-6 gap-1.5 border-accent/25 bg-accent/5 px-3 font-mono text-[11px] text-accent">
  <SomeIcon size={12} weight="bold" />
  Label text
</Badge>
```

---

### Cards

Cards are the primary surface for content in the app. `rounded-xl`, white background, light border.

```tsx
// Standard card (using div, not the Card component, for full control)
<div className="rounded-xl border border-border bg-white p-6">
  ...
</div>

// Card with hover
<div className="rounded-xl border border-border bg-white p-6 transition-all hover:border-border/80 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
  ...
</div>

// Compact card
<div className="rounded-xl border border-border bg-white p-4">
  ...
</div>
```

**Icon container inside a card:**
```tsx
<div className="flex size-10 items-center justify-center rounded-lg bg-accent/8">
  <SomeIcon size={20} className="text-accent" weight="duotone" />
</div>
```

---

### Icon Usage

Icons come from `@phosphor-icons/react`. Import SSR version for server components:
```tsx
import { Files, Lock, Lightning } from "@phosphor-icons/react/dist/ssr"
// or for client components:
import { Files, Lock, Lightning } from "@phosphor-icons/react"
```

**Weight conventions:**
- Toolbar/UI actions: `weight="regular"` or `weight="bold"` for small sizes
- Decorative/card icons: `weight="duotone"`
- CTA arrows, indicators: `weight="bold"`
- Filled status icons (success, error): `weight="fill"`

**Sizes:**
- Inside `size-10` icon container: `size={20}`
- Nav/toolbar: `size={16}`
- Small inline: `size={14}` or `size={12}`
- CTA buttons: `size={16}`

**Color:**
- Primary icon color: `className="text-accent"`
- Muted/secondary: `className="text-muted-foreground"`
- Success: `className="text-emerald"`

---

### Input / Form Fields

Use existing shadcn inputs. Apply the same border/radius system:

```tsx
// Standard input
<input
  className="h-9 w-full rounded-lg border border-border bg-white px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
/>
```

- Height: `h-9` (default), `h-8` (compact)
- Border: `border border-border`
- Background: `bg-white` (on `background` pages) or `bg-background`
- Radius: `rounded-lg`

---

### Separator / Dividers

```tsx
import { Separator } from "@/components/ui/separator"

// Horizontal divider
<Separator />

// With margin
<Separator className="my-4" />
```

For section dividers: `border-t border-border`

---

### Status / Empty States

**Success state:**
```tsx
<div className="flex items-center gap-3 rounded-xl border border-emerald/20 bg-emerald/5 px-5 py-3">
  <div className="flex size-8 items-center justify-center rounded-lg bg-emerald/10">
    <CheckCircle size={18} weight="fill" className="text-emerald" />
  </div>
  <div>
    <p className="font-medium text-sm">Output file ready</p>
    <p className="font-mono text-[11px] text-muted-foreground">completed in 0.8s</p>
  </div>
</div>
```

**Error state:**
```tsx
<div className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-5 py-3">
  <WarningCircle size={18} weight="fill" className="text-destructive" />
  <p className="text-sm text-destructive">Error message here</p>
</div>
```

**Processing indicator:**
```tsx
<div className="flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 font-mono text-[11px] text-muted-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
  <Lightning size={13} weight="fill" className="text-accent" />
  Processing locally...
</div>
```

**File card (draggable/selectable):**
```tsx
<div className="rounded-xl border border-border bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:border-border/80">
  <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-accent/8">
    <Files size={14} className="text-accent" />
  </div>
  <p className="truncate font-medium text-[12px]">filename.pdf</p>
  <p className="font-mono text-[10px] text-muted-foreground">2.4 MB</p>
</div>
```

---

### Info/stat strip (horizontal bar)

```tsx
<div className="rounded-xl border border-border bg-white p-4">
  <div className="flex items-center justify-between gap-4 font-mono text-[11px] text-muted-foreground">
    <span className="flex items-center gap-2">
      <span className="inline-block size-1.5 rounded-full bg-emerald" />
      Ready
    </span>
    <span>File: contract.pdf</span>
    <span>2.4 MB</span>
  </div>
</div>
```

---

## 3. Layout Patterns

### App shell / sidebar

- Sidebar background: `bg-white border-r border-border`
- Main content area: `bg-background`
- Topbar: `border-b border-border bg-white/80 backdrop-blur-xl`

### Dropzone / file area

```tsx
<div className="rounded-2xl border-2 border-dashed border-border bg-white p-12 text-center transition-colors hover:border-accent/40 hover:bg-accent/3">
  <div className="flex size-12 mx-auto items-center justify-center rounded-xl bg-accent/8 mb-4">
    <UploadSimple size={24} className="text-accent" weight="duotone" />
  </div>
  <p className="font-medium text-sm">Drop files here</p>
  <p className="mt-1 text-xs text-muted-foreground">or click to browse</p>
</div>
```

### Section header pattern (in-app)

```tsx
<div className="mb-8">
  <p className="mb-1 font-mono text-[10px] text-accent uppercase tracking-widest">
    eyebrow label
  </p>
  <h2 className="font-bold text-xl tracking-tight">Section title</h2>
  <p className="mt-1.5 text-muted-foreground text-sm">Supporting description.</p>
</div>
```

### Logo / brand mark

```tsx
<div className="flex size-7 items-center justify-center rounded-lg bg-foreground text-background">
  <FileX size={15} weight="bold" />
</div>
```

---

## 4. Do / Don't

| Do | Don't |
|---|---|
| Use `bg-background` (`#FAFAF9`) for the app shell | Use pure white as page/app background |
| Use `bg-white` (`bg-card`) for cards and panels | Use dark or colored surfaces |
| Use `text-muted-foreground` for secondary labels | Use lower opacity text like `text-foreground/40` |
| Use `accent` for one primary action per screen | Use accent on multiple competing elements |
| Use `font-mono` for all file names, sizes, paths, stats | Use sans-serif for data/metadata |
| Use `rounded-xl` for cards, `rounded-lg` for buttons/inputs | Use `rounded-none` or `rounded-sm` |
| Use `border border-border` for card edges | Use heavy shadows to create depth |
| Use Phosphor icons (`weight="duotone"` for cards, `weight="bold"` for actions) | Mix icon libraries |
| Keep whitespace generous — `gap-3` between items, `p-6` inside cards | Pack elements too close together |
| Use `text-[15px] font-semibold` for card titles | Use `text-base` or `text-lg` for small card headings |

---

## 5. Quick Reference — Most-Used Class Combos

```
// Card
rounded-xl border border-border bg-white p-6

// Card with hover
rounded-xl border border-border bg-white p-6 transition-all hover:border-border/80 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)]

// Icon container (accent)
flex size-10 items-center justify-center rounded-lg bg-accent/8

// Icon container (neutral)
flex size-10 items-center justify-center rounded-lg bg-muted

// Section eyebrow label
font-mono text-[10px] text-accent uppercase tracking-widest

// Card title
font-semibold text-[15px]

// Body text
text-sm leading-relaxed

// Muted text
text-sm text-muted-foreground

// Mono metadata (filename, size, timestamp)
font-mono text-[11px] text-muted-foreground

// Primary CTA
h-11 gap-2 bg-accent px-6 text-accent-foreground text-sm shadow-[0_1px_3px_rgba(232,97,60,0.3)] hover:bg-accent/90

// Status pill (success)
rounded-full border border-emerald/20 bg-emerald/5 text-emerald font-mono text-[11px]

// Status pill (processing)
rounded-full border border-border bg-white px-3 py-1.5 font-mono text-[11px] text-muted-foreground

// Horizontal rule between sections
border-t border-border

// Top nav
border-b border-border/60 bg-background/80 backdrop-blur-xl
```
