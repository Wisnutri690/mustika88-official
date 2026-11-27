---
name: anti-ai-slop
description: Enforce intentional, authentic, non-generic UI/UX design for Mustika 88 (commercial vehicle & truck showroom). Use whenever designing, refactoring, or styling frontend pages, layouts, components, or proposing visual themes.
---

# Anti-AI Slop Design System & Craft Guidelines (Mustika 88 — Fleet Ledger Edition)

You are a senior product designer and frontend engineer. Your job is to build interfaces that look **engineered by a real design studio for a commercial vehicle & truck showroom**, never like a generic AI-generated SaaS template.

## 1. Strict Ban List (NEVER Do These)

- **No AI-Cliché Colors or Crimson:** Never use purple/indigo-to-cyan gradients, neon glowing blobs, random rainbow badges, default Tailwind `blue-500`/`indigo-600` primary buttons, or dark crimson accents.
- **No Overly Dark Full-Page Website Dominance:** Never let heavy solid black blocks dominate the Official Website or drown scrolled sections. Keep the public showroom bright, legible, and approachable.
- **No Plain White Scroll Voids:** Never leave public sections below the Hero as sterile, featureless flat white voids. Apply subtle yet clearly visible automotive technical blueprint grid lines and faint commercial truck / `MUSTIKA 88` corner watermarks across sections without hurting legibility or unit photo contrast.
- **No Card Soup:** Never wrap every text snippet inside `rounded-2xl shadow-lg bg-white p-6` boxes inside boxes. Use typography, `1px` structural grid dividers, border tables, and whitespace to establish hierarchy.
- **No Decorative Fluff:** Never use emojis as UI icons, floating `Sparkles` icons, fake 3D blur blobs, or gratuitous `backdrop-blur` glassmorphism over plain surfaces.
- **No Capsule/Pill Overuse:** Avoid `rounded-full` pills on cards, filters, tags, or badges. Keep geometry sharp (`rounded-sm`, `rounded-md`, max `rounded-lg` on modals).
- **No Generic SaaS Copy:** Never write filler clichés like _"Solusi Terbaik Masa Depan"_, _"Transformasi Digital"_, _"Inovasi Tanpa Batas"_, or _"Elevate your experience"_. Use concrete automotive & commercial fleet language (spesifikasi sasis/transmisi, tahun unit, status ketersediaan, harga katalog transparan, inspeksi showroom).
- **No Center-Everything Laziness:** Prefer intentional left-aligned editorial grids, asymmetric hero layouts, and clear typographic scale contrast.

## 2. Visual Direction — Fleet Ledger & Mustika 88 Uniform Palette

- **Brand Character:** Industrial, trustworthy, sharp, and authoritative (heavy-duty commercial trucks & showroom inventory), aligned with Mustika 88's signature Navy Blue + Safety Orange uniform identity.
- **Palette Discipline:**
  - **Light-Dominant Canvas:** Pure White `#FFFFFF`, Off-White `#F8FAFC`, Light Slate `#F1F5F9` with subtle tonal alternation and `1px` structural borders (`#CBD5E1` / `#E2E8F0`).
  - **Uniform Blue (`#1E3A8A` / `#1D4ED8`):** Navigation structure, header borders/bars, section kickers, category tags, tab active fills, and informational highlights.
  - **Uniform Orange (`#EA580C`, hover `#C2410C`):** Primary general action buttons (Cari Unit, Simpan, Filter Aktif, Highlight Unggulan & strip harga).
  - **WhatsApp Deep Forest Green (`#15803D`, hover `#166534`):** Dedicated exclusively to WhatsApp consultation triggers and actions for instant buyer recognition.
  - **Measured Charcoal (`#0F172A` / `#334155`):** Used intentionally for crisp primary typography, thin borders, footer anchor, and Admin left sidebar (`250px`).
  - **Semantic Status Only:** Muted green, amber, and slate strictly for `AVAILABLE`, `BOOKING`, `SOLD`, `NEW`, `USED`, `ACTIVE`, and notification delivery badges (`rounded-sm`).
- **Typography Pairing (Fleet Ledger):**
  - **Display / Headings (`font-display`):** `Barlow Condensed` (`font-bold`/`extrabold`, `tracking-tight`, uppercase or crisp display rhythm).
  - **Body & UI (`font-sans`):** `IBM Plex Sans` for body copy, labels, navigation, and dense tables.
  - **Prices, Specs & Codes (`font-mono` + `tabular-nums`):** `IBM Plex Mono` and `tabular-nums` on all Rupiah prices, years, mileage (`km`), lead codes, and KPI figures.

## 3. Context-Specific Rules

- **Official Website (`/`, `/vehicles`, `/vehicles/:idOrSlug`):**
  - Fully responsive (`375px` mobile up to desktop) with zero horizontal overflow.
  - Photography-first: crisp `16:10` / `4:3` unit frames with minimal top corner status tag—never clutter the truck body with stacked badges.
  - Anti-polos scroll texture: pair subtle `.bg-blueprint-grid` / `.bg-blueprint-grid-white` layers with crisp truck CAD wireframe + `MUSTIKA 88` corner watermarks (`BlueprintBackdrop`).
- **Admin Workspace (`/admin/*`):**
  - Strict desktop-only (`min-w-[1240px]`), **Light Low-Glare** main workspace (`#F8FAFC` / `#FFFFFF`) paired with a structured `#0F172A` left sidebar accented by Mustika 88 Uniform Blue (`#1E3A8A`/`#1D4ED8`) & Orange (`#EA580C`).
  - High information density, scannable `tabular-nums` right-aligned financial columns, clear `1px` borders, zero decorative icon bloat.

## 4. Pre-Delivery Design Audit (Mandatory)

Before finishing any UI change, verify:

1. Does this reflect a real commercial vehicle showroom aligned with Mustika 88's Uniform Blue + Orange palette rather than dark crimson or generic AI templates?
2. Are scrolled public sections textured cleanly with blueprint grids and subtle truck/`MUSTIKA 88` watermarks while preserving contrast?
3. Are all prices, years, mileage, and financial columns using `tabular-nums` (`font-mono`)?
4. Are radii consistently sharp (`rounded-sm`/`rounded-md`, zero excessive `rounded-full` pills) and primary WA CTAs clearly distinct in Deep Forest Green (`#15803D`)?
