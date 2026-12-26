# Component System — Audit & North-Star

> **Status:** planning document. This captures (1) the current state of the
> component library + Storybook, and (2) the target "perfect" end state we're
> designing toward. The design calls in §7 are now **resolved (2026-08-04)**,
> following Tailwind/shadcn conventions; sequencing and codemods follow the pilot
> slice. Companion to [`STORYBOOK.md`](./STORYBOOK.md), which documents the gallery
> tooling as it exists today.

---

## 1. Why this exists

`app/components/` grew organically to ~31 files. The primitives are good and
widely used, but the **composition layer** (headers, titles, empty states,
chips) and **styling discipline** (a real type scale, one color vocabulary)
never got designed as a system. The Storybook stories, added during the current
consolidation branch, are a mix of genuine component demos and temporary
"documentation of a problem" — so the gallery can't yet function as a
source-of-truth kit.

Goal of this doc: **understand the state of things, then define a perfect end
state to aim at.** Not to start changing code.

---

## 2. How this was assessed

- Full inventory of every file in `components/` (props, exports, purpose).
- Inventory of all 18 `*.stories.tsx` files (coverage, args/controls usage,
  taxonomy, anti-patterns).
- A usage audit across `features/` + `navigation/`: where screens consume the
  shared kit vs. hand-roll their own markup, plus styling-rule violations
  against `CLAUDE.md`.

All counts and `file:line` references below come from that pass.

---

## 3. Current state

### 3.1 What's already working (don't break this)

The **primitive layer is genuinely well-adopted** — the blanket claim "component
usage is bad" does _not_ hold here:

| Primitive                           | Feature files importing it |
| ----------------------------------- | -------------------------- |
| `Button`                            | 22                         |
| `FaceAvatar` / `WingStack`          | 15                         |
| `Sheet` / `Dialog` / `ForwardSheet` | 12                         |
| `Pill`                              | 9                          |
| `NavHeader`                         | 8                          |

- **Zero** `TouchableOpacity` (kit standardizes on `Pressable`).
- **Zero** `StyleSheet.create`; no function-style `style` on `Pressable`.
- Only the `wingswipe.tsx` file has raw hex/rgba literals — 95% clean.
- No ad-hoc avatar markup; overlays go through `Sheet`/`Dialog` almost everywhere.

The rot is one layer up. The six problems below are ranked by how widespread
they are.

### 3.2 Problem 1 — No type scale (~436 inline literals, 26 font sizes) · MOST widespread

Screens are riddled with static inline style literals that should be Tailwind
classes. This directly violates `CLAUDE.md` ("`style` prop only for `borderCurve`,
dynamic/animated values, SVG props").

- **~436** static inline style props (`fontSize` / `fontWeight` / `paddingVertical`
  / `marginTop` / `letterSpacing` as literals) across features + nav.
- **26 distinct `fontSize` literals**, including off-scale values — `10.5, 11.5,
12.5, 13.5, 14.5, 15.5` — with no coherent scale. (`text-11…text-30` design
  tokens exist but are bypassed.)
- The same `<Text>` frequently mixes a className token _and_ an inline `fontSize`,
  e.g. `features/wingpeople/wingswipe.tsx:109` →
  `className="text-ink-mid" style={{ fontSize: 13, marginTop: 6 }}`. 10+ files
  do this.
- Worst offenders: `wingpeople/wingswipe.tsx` (28 inline style objects),
  `wingpeople/index.tsx` (26), `profile/PromptsTab.tsx` (23),
  `messages/index.tsx` (23), `profile/edit.tsx` (21).
- **The primitives bypass their own tokens too** — this isn't only a screen
  problem. `Button.tsx` hardcodes arbitrary values (`rounded-[18px]`,
  `text-[13px]`, `text-[15px]`, `text-[17px]`) instead of the `radius-*` / type
  scale tokens. So "adopt a type scale" must include fixing the base components,
  not just the features — the kit itself doesn't eat its own dogfood.

### 3.3 Problem 2 — Header / large-title chrome built 3–4 ways · high-visibility

**Four** distinct back-chevron implementations for the same visual element:

1. `components/NavHeader.tsx:24` — `IconSymbol name="chevron.left"`, color `primary`
2. `components/LargeNavHeader.tsx:21` — `Ionicons name="chevron-back" size={22}`, color `ink`
3. Byte-identical _copies_ of #2 that don't import it —
   `features/wingpeople/wingswipe.tsx:244` and `wingpeople/ContactsPicker.tsx:53`
4. `features/messages/[matchId].tsx:40` — custom `<BackIcon/>` from `components/icons`

**Three** incompatible "large serif title" forms — and the shared components
themselves disagree:

- `LargeHeader.tsx:11` → `className="text-4xl font-bold text-fg font-serif"`
- `LargeNavHeader.tsx:24` → inline `fontSize: 26, letterSpacing: -0.4`
- Hand-rolled `font-serif` + inline `fontSize: 28, letterSpacing: -0.5`,
  reimplemented ≥6× (`winger/me.tsx:26,56`, `winger/activity.tsx:8`,
  `profile/index.tsx:64`, `friends/index.tsx:61`, plus 22px variants).

`LargeHeader` is used only 3×; features add a third variant rather than import
either shared header.

### 3.4 Problem 3 — Two parallel color _systems_ (naming split + definition drift)

Color has two independent problems, not one:

**(a) Two naming vocabularies for the same role** (~133 uses, split ~86/47). The
same semantic role (foreground text) is addressed two interchangeable ways:

- `text-ink` (38) / `text-ink-dim` (33) / `text-ink-mid` (15) — **86 uses**
- `text-fg` (26) / `text-fg-muted` (21) — **47 uses**

Two files mix both internally (`friends/index.tsx`, `friends/[id]/index.tsx`).
Even the primitives disagree — `Button` uses `text-foreground`/`text-primary-foreground`
(the `fg` vocab) while `Pill` tones are named after appearance (`cream`/`leaf`/
`skin`/`ink`).

**(b) Two definition sources that can drift.** Contrary to "colors are scattered
across tons of files," hex is defined in **exactly two files** — but that's the
problem: `global.css` (19 tokens, the declared source of truth) and
`constants/theme.ts` (30 hex values). `theme.ts` is a hand-maintained
_approximation_ of `global.css` and says so in its own header comment ("Hex
values are approximations… not always byte-identical"). So the two can silently
diverge. The issue is **one source of truth split in two**, not scatter.

### 3.5 Problem 4 — `EmptyCard` unused; empty states hand-rolled (~10 reimpls vs 1 use)

`EmptyCard` (dashed paper panel, has a story) is imported by exactly **one**
feature: `features/discover/EmptyStates.tsx`. Empty states are otherwise
hand-built ~10 times — two features even define their _own_ local `EmptyState`
component (`wingpeople/WingerActivityFeed.tsx:103`, `wingpeople/wingswipe.tsx:167`),
plus hand-rolled dashed-border panels that duplicate `EmptyCard`'s look
(`wingpeople/contribute.tsx:189`, `profile/PromptsTab.tsx:312`,
`profile/PhotosTab.tsx:249`).

### 3.6 Problem 5 — Selectable chips reimplemented instead of `Pill` (4×)

`onboarding/steps/BasicsStep.tsx:47` does it right (`<Pressable><Pill
tone={active?'leaf':'outline'}/></Pressable>`). The profile-edit screens
reimplement the identical chip with raw markup — same duplicated class string
`px-4 rounded-[24px] border-[1.5px] …`, active `border-accent bg-accent-muted` —
at `profile/edit/interests.tsx:71` and `profile/edit/looking-for.tsx:185,225,~253`.

### 3.7 Problem 6 — Raw `Modal` + stray color literals (small, contained)

- `wingpeople/ContactsPicker.tsx:41` — raw `<Modal>` from `react-native`, even
  though the same file already imports `Dialog`. Should be a `Sheet`.
- `wingpeople/wingswipe.tsx:43,282,284` — the only raw hex/rgba literals in the
  whole feature tree (`shadowColor: '#000'`, `rgba(31,27,22,…)`).

### 3.8 The story system itself

Coverage and quality are uneven, and the taxonomy is inconsistent:

- **17 of 31 components have no story** — incl. all three `actions/` forms,
  `TextTabBar`, `PagedCarousel`, `AvatarPicker`, `Splash`, the screen wrappers.
- **Coverage is lopsided where stories exist**: `Button` has _one_ story despite
  5 variants × 3 sizes × `block`/`icon`/`disabled`/`loading`; `Sheet` has 5.
- **No file uses `argTypes`/explicit controls** — Controls exist only implicitly.
- **Dead args anti-pattern**: overlay stories (`Dialog`, `Sheet`) declare `args`
  their `render` ignores, so the Controls panel shows knobs that do nothing. The
  `Toggle` helper is copy-pasted verbatim across both.
- **Inconsistent titles**: flat (`'Button'`, `'Pill'`) vs grouped
  (`'Overlays/…'`, `'Icons/…'`, `'Headers/Comparison'`). No unified hierarchy.
- **Flaky fixtures**: `FaceAvatar` and `PhotoRect` stories depend on live
  `picsum.photos` URLs.
- **Three stories are "documentation of a problem," not component demos** —
  `Headers/Comparison` (three headers side-by-side), `Icons/Ad-hoc` (a _fake_
  backing component flagging migration targets), `Icons/SF-Symbol` (intentionally
  renders broken glyph names). These are worklists, not gallery entries.

### 3.9 Structural problems (not about spread — about architecture)

Three problems that aren't measured in occurrence counts but shape everything:

**(a) `components/` conflates two layers.** The folder mixes pure presentational
primitives (`Button`, `Pill`, `Card`) with **domain-aware components that carry
business logic** — 6 files import data/mutations: `AvatarPicker` (photo upload +
react-query cache mutation), `ForwardSheet` (knows daters/winging/recipients),
and the three `actions/*` forms (prompts, reports, suggestions). So the folder
has no clean contract — "a shared component" means both "a dumb visual" and "a
feature that talks to the API." (`ScreenErrorBoundary` also carries logic, but
that's infra, arguably fine.)

**(b) Primitives lack a shared variant system.** Each primitive invents its own
prop vocabulary. `Button` variants are _role-based_ (`primary | secondary |
accent | ghost | danger`); `Pill` tones are _appearance-based_ (`cream | leaf |
skin | ink`). Neither is wrong alone, but you can't predict one API from the
other, and there's no shared notion of "variant" / "size" / "tone" across the
kit. Many components have _no_ variants at all where they should (see §"Why no
variants" reasoning — the naming and the tokens both fight against it).

**(c) The palette is named by appearance, so it isn't themeable.** Tokens like
`leaf`, `skin`, `cream`, `sage` name _what the color looks like_, not _what role
it plays_. Appearance names then leak into component APIs (`Pill tone="leaf"`).
The result: there is effectively **one hardcoded theme**. You cannot introduce a
second theme (dark mode, a seasonal palette, a white-label) by swapping values,
because "leaf" is meaningless if the brand color stops being green. There is no
role layer (`primary`, `surface`, `foreground`) sitting _between_ the raw palette
and the components.

---

## 4. Root cause

One sentence: **the kit was never designed as layers with a single source of
truth, so the composition layer and the tokens fragmented, and the stories
document that fragmentation instead of preventing it.**

- There is no enforced **type scale**, so every screen invents font sizes.
- There is no **single canonical component** for titles / back-headers / empty
  states / chips, so each feature picks whatever is open in the current file.
- There are **two token vocabularies** for the same role, so both spread.
- Stories were authored _worst-duplication-first_ to surface these problems — an
  intentional "before" snapshot — but the gallery has no target "after" to
  converge on. This doc is that target.

---

## 5. North-star end state

### 5.1 The layered model

A clean four-layer system, each layer only depending on the one below:

```
Palette       raw appearance-named values — leaf/skin/cream/ink, the type ramp,
   ↓          spacing, radii. ONE source of truth (global.css). Swappable per theme.
Semantic      role tokens that REFERENCE the palette — primary, surface,
   ↓ tokens    foreground, border, destructive. Components only ever touch THIS layer.
Primitives    Button, Pill, FaceAvatar, Card, Sheet, Dialog, PhotoRect, …
   ↓          stateless, prop-driven, no feature knowledge, a shared variant system
Composition   the ONE header, the ONE large-title, the ONE empty-state,
   ↓          the ONE selectable-chip — built from primitives + semantic tokens
Domain        AvatarPicker, ForwardSheet, actions/* forms — components that talk
   ↓          to the API. Live in their OWN folder, not next to primitives.
Screens       features/** — compose the above; NO reinvented chrome, NO raw
              inline typography, NO raw palette names
```

**Rule of the end state:** a screen (or a primitive) never names a raw palette
color or an inline `fontSize`. It references **semantic tokens** and the **type
scale** only. Swapping the palette values → the whole app re-themes; no component
changes. Appearance names (`leaf`) exist only in the palette layer, never in a
component API.

### 5.2 Tokens — a two-tier, themeable system

The core structural change. Two layers, so the app can be re-themed by swapping
values without touching a single component:

- **Tier 1 — palette** (appearance names, one file): `leaf`, `skin`, `cream`,
  `ink`, the type ramp, spacing, radii. This is the _only_ place raw values live.
  A theme == one set of palette values. `constants/theme.ts` stops being a second
  hand-copied definition and either derives from `global.css` or is deleted —
  **one source of truth**, no drift.
- **Tier 2 — semantic tokens** (role names): `primary`, `surface`, `foreground`,
  `border`, `destructive`, etc., each _referencing_ a palette value. **This is
  the only layer components are allowed to name.** The `ink`-vs-`fg` duplication
  collapses into one semantic set (the specific winner is an open decision — §7).
- **Type scale**: the existing `text-11…text-30` tokens become the _only_
  sanctioned sizes; the 26 ad-hoc literals (esp. the half-point values) collapse
  onto it. No `<Text>` — and no primitive — carries an inline `fontSize`.
- Spacing / radii flow the same way; inline `padding*`/`margin*` literals become
  classes, and `Button`'s `rounded-[18px]`/`text-[13px]` become `radius-*` /
  scale tokens.

**Why this shape:** it's what makes multiple themes (dark mode, seasonal,
white-label) a config swap rather than a refactor — the reason appearance names
must not leak past Tier 1.

### 5.3 The canonical component kit

Every recurring visual gets **exactly one** component, and screens import it:

| Job                      | End-state component                                   | Replaces today's…                                                                                          |
| ------------------------ | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Large serif screen title | one `LargeTitle` (optional `back`, `right`)           | `LargeHeader` + `LargeNavHeader` + ≥6 hand-rolls, reconciling the `text-4xl`-vs-`fontSize:26` disagreement |
| Nav-bar header w/ back   | one `NavHeader`                                       | the 4 divergent back-chevrons                                                                              |
| Empty state              | `EmptyCard` everywhere                                | 2 local `EmptyState`s + ~8 hand-rolls                                                                      |
| Selectable chip          | a `SelectablePill` (or documented `Pressable`+`Pill`) | 4 raw chip reimplementations                                                                               |
| Any overlay              | `Sheet` / `Dialog`                                    | the surviving raw `<Modal>`                                                                                |

Barely-used primitives (`EmptyCard`, `GradientBlock`, `WingStack`) are either
promoted to real adoption or consciously retired — no "defined but orphaned"
middle state.

**A shared variant system.** Primitives stop each inventing their own vocabulary.
One consistent axis set across the kit — `variant` (role: primary/secondary/…),
`size` (sm/md/lg from the type + spacing scale), `tone` where semantically
distinct — driven by semantic tokens, so `Button` and `Pill` (and future
primitives) read the same way. Components that today have _no_ variants but
should (see §"why no variants") get them.

**A flat `components/ui/` kit (shadcn).** The shared kit — primitives and
composition molecules together — lives flat in `components/ui/` (`Button`, `Pill`,
`Card`, `FaceAvatar`, `PhotoRect`, overlays, `LargeTitle`, `NavHeader`, `EmptyCard`,
`SelectablePill`, list rows, section containers), organized by function rather than
by a composition tier. **Domain / API-aware components** (`AvatarPicker`,
`ForwardSheet`, `actions/*`) stay **out** of `ui/` — in the `components/` root or the
owning feature folder — so business logic never enters the kit. That preserves the
§3.9a contract (dumb kit vs. feature code) without a folder-per-tier split, and
matches the shadcn/Material/Chakra convention of organizing by function, not by an
atoms/molecules hierarchy. See §7.7.

### 5.4 The guiding principle — pages are thin composition

The target the whole system serves: **almost every screen in `features/` is
component composition + a little business logic, and nothing else.** A screen
file should read as a layout of kit components (scaffold, header, sections, rows,
empty states, CTAs) wired to a query and a mutation — no hand-rolled chrome, no
inline typography, no raw palette colors, no reinvented list rows or cards.

Today screens are thick because the library is **primitive-rich but
composition-poor**: it has the atoms (`Button`, `Pill`, `Avatar`) but few of the
mid-level molecules screens actually repeat (list rows, labeled fields, section
groups, screen scaffolds, headered lists). Getting to thin pages is mostly an
_additive_ refactor — harvest the patterns that features currently hand-roll
(empty states, titles, chips, rows, section headers) up into `composition/`,
then delete the hand-rolls. The richness of the library is measured by how little
is left in the average screen.

#### The richness gap — the molecules to harvest

The composition layer that's missing today. Each of these is a pattern features
currently hand-roll 3+ times; harvesting it up is what collapses the average
screen. Ranked by leverage:

| Molecule                               | Absorbs                                                                   | Evidence                                                                                                                                                                     | Thins                                               |
| -------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `PersonRow` / `ListRow`                | avatar + title/subtitle + trailing action row                             | repeated **4× in one file** (`wingpeople/index.tsx:104,146,188,239`), each with a different inline font size; `FaceAvatar` in 14 files; `flex-row justify-between` rows in 7 | wingpeople, matches, friends, messages list, winger |
| `Section`                              | `SectionLabel` + grouped content with consistent spacing                  | `SectionLabel` imported 6×, but the group container + spacing is hand-rolled each time                                                                                       | most list screens                                   |
| `Screen` scaffold                      | `SafeAreaView` + `ScrollView`/`FlatList` + standard padding + header slot | every screen hand-rolls `<ScrollView contentContainerStyle={{…}}>` with ad-hoc padding                                                                                       | ~all                                                |
| `EmptyState` (adopt `EmptyCard`)       | empty/placeholder panels                                                  | 1 real use vs **~10 hand-rolls**, incl. 2 local `EmptyState` defs                                                                                                            | ~10 files                                           |
| `LargeTitle` / `NavHeader` (from §5.3) | the large-title + back-header chrome                                      | 3–4 divergent implementations, ~8 hand-rolls                                                                                                                                 | ~12 files                                           |
| `SelectablePill` (from §5.3)           | tappable option chips                                                     | 4 raw reimplementations                                                                                                                                                      | profile/edit, onboarding                            |
| `LabeledField`                         | field label + input row in edit forms                                     | `profile/edit/*` hand-roll label+control rows repeatedly                                                                                                                     | profile edit screens                                |

Concrete target: `wingpeople/index.tsx` (**324 lines**) becomes four
`<Section>`s of `<PersonRow>`s wired to its queries/mutations — on the order of
**~120 lines**, with every inline font size and hand-rolled row gone. That ratio
is roughly what "thin pages" buys across the list/detail/form screens.

This list is the buildable backlog behind §5.4 — the harvest order, not just the
principle. (Exact component APIs remain open — §7.)

### 5.5 The story system

Storybook becomes the **living source-of-truth gallery** — the thing you check
before adding UI (already `STORYBOOK.md`'s stated intent), now against a settled
kit:

- **Taxonomy** — a single hierarchy grouped by **function**, not composition tier
  (now that the kit is flat — §7.7): e.g. `UI/…` (the `components/ui/` kit),
  `Overlays/`, `Icons/`, `Forms/`, `Screens/`. No flat-vs-grouped mix.
- **One story template** —
  - args-driven with real `argTypes` so Controls actually drive the component
    (no dead `args`+`render`);
  - a **`Matrix` story per component** rendering the full variant grid at a
    glance (the view you actually want when styling);
  - shared helpers (`Toggle`, decorators) extracted to a `story-utils` module,
    not copy-pasted;
  - **local fixtures** for images/avatars — no remote `picsum` dependency.
- **Full coverage** — every renderable component has a story, including the
  `actions/` forms (behind a `FormProvider` decorator).
- **The three "documentation" stories are retired** once their consolidation
  lands — the gallery shows the _canonical_ kit, not a migration worklist.

#### Screen stories — the presentational shell, never the wired screen

Storybook should show **full screens**, but only their _presentational shell_ fed
fixtures — never a data-connected screen with a mocked backend. This is the story
tier that catches the bugs per-component stories can't (a section that collapses
when empty, spacing between molecules, an overflowing name), and it doubles as
the test that the thin-page architecture actually holds.

It requires the **view / container split** — the same split the thin-pages goal
(§5.4) wants anyway. Each screen becomes two files:

- **`<Feature>View`** — presentational. Data in via **props**, callbacks out via
  **props**. Pure composition of kit molecules. No `useQuery`, no mutations, no
  navigation, no auth context.
- **`<Feature>Screen`** — the thin container (~15 lines). Runs the query +
  mutations, wires navigation, passes everything to the View.

Then the **View** is storyable with fixtures. Rules:

- **Story the View, never the Container.** A story that has to mock
  `useSuspenseQuery`, navigation, or auth is the anti-pattern — and the signal
  that logic leaked into the presentation layer. Painful-to-story == architecture
  smell, by design.
- **One story per composition-level state**: `Loading`, `Empty`, `Populated`,
  `Partial`, `Error`. These states — not individual props — are what a screen
  story explores.
- A shared `story-utils` decorator provides the nav/theme wrapper once; fixtures
  live beside the story, not remote.
- **Not every screen.** Only screens whose composition is non-trivial and whose
  empty/loading/error states matter (e.g. wingpeople, matches, profile, messages
  list). A screen that's a single `EmptyCard` needs no screen story. Genuinely
  bespoke screens (swipe deck, chat thread) may stay thick and un-storied — that's
  correct, not a gap.

### 5.6 Enforcement (so it can't rot again)

A convention check (mirroring the backend's `check_conventions.py` pattern)
fails CI on regressions: inline static `fontSize`, raw hex/rgba in component/
feature files, the non-canonical color vocab, raw `<Modal>`. The gallery + the
lint together keep the layered model honest.

---

## 6. What "done" looks like

- Screens contain no inline typography and no reinvented chrome — they read as
  composition (scaffold + sections + rows + empty/loading states) + a little
  business logic.
- The composition molecules exist and are adopted: `PersonRow`, `Section`,
  `Screen`, `EmptyState`, `LargeTitle`/`NavHeader`, `SelectablePill`,
  `LabeledField`.
- One title component, one back-header, one empty-state, one chip.
- Two-tier tokens: one palette (source of truth, themeable), one semantic set;
  components name only semantic tokens. One type scale.
- Non-trivial screens are split View/Container; the View has `Screens/` stories
  for its Loading/Empty/Populated/Error states.
- Every component has a Matrix story; the gallery is browsable as _the_ kit.
- A lint prevents the regression classes above.

---

## 7. Resolved decisions

> **Resolved 2026-08-04.** Guiding direction: **follow the Tailwind/shadcn
> conventions first.** Each call below is settled; these are the constraints an
> implementing agent must honor.

1. **Canonical color vocab — long `foreground*`.** The `foreground` family (already
   declared canonical in `global.css`) wins; the `ink*` and `fg*` alias families are
   migrated out and deleted. No shorthand — shadcn spells foreground names in full.
   The existing scale is kept: `foreground` / `foreground-muted` / `foreground-subtle`
   (a mild divergence from shadcn's paired `muted-foreground`, but already committed
   to in `global.css` and a clean scale).
2. **Type scale — Tailwind t-shirt scale.** Adopt Tailwind's default
   `text-xs…text-4xl` ramp in place of the `text-11…text-30` px tokens. Every
   existing token and all 26 ad-hoc literals map to the nearest step (ties round
   down); extend upward with Tailwind's names where a larger size is genuinely
   needed. No raw px, no half-points.
3. **Selectable chip — dedicated `SelectablePill`.** Mirrors shadcn's
   `Toggle`/`ToggleGroup` (a real component, not a documented pattern); carries
   selected state + `accessibilityState.selected`.
4. **Headers — two components.** `LargeTitle` (large serif screen title, optional
   `back`/`right`) + `NavHeader` (compact back-bar) — the component-library split
   (heading vs app-bar). Canonical serif size **28px** (confirm visually in the
   pilot). Collapses the 4 back-chevrons + 3 large-title forms.
5. **Semantic-token set — as `global.css` already declares.** Tier-2 set:
   `foreground{,-muted,-subtle}`, `background`, `surface{,-muted}`,
   `primary{,-foreground,-soft}`, `accent{,-foreground,-muted}`, `border{,-subtle}`,
   `destructive`, plus swipe/status roles (`leaf`, `pass-red`, `green`). Migration
   map: `ink`→`foreground`, `ink-mid`→`foreground-muted`, `ink-dim`→`foreground-subtle`.
6. **`theme.ts` fate — one authored source (`global.css`), `theme.ts` generated.**
   Follow shadcn's "CSS variables are the source of truth": `global.css` is the
   **only file anyone edits**. `constants/theme.ts` stops being hand-authored and
   becomes a **build artifact generated from `global.css`** — same values, JS form,
   never hand-edited, so there is no second source to drift (today they already
   have: `primary` is `#2f6633` in CSS vs `#3F6E48` in `theme.ts`).
   **Why a JS palette must still exist** (can't be deleted outright): RN has
   contexts that take a color _value_, not a className, and can't read a CSS var at
   runtime on native — SVG props / gradient `<Stop>`, Reanimated animated values,
   third-party color props (`ActivityIndicator`/icons), and **Modals** (per
   `CLAUDE.md`, CSS vars aren't injected in the Modal native layer). So: prefer
   classNames everywhere possible; the generated JS palette covers only those
   genuine escape hatches, and the goal is to **shrink** that surface, not grow it.
   (A single non-CSS tokens file feeding both was considered and rejected as less
   shadcn-shaped; reading vars at runtime was rejected — NativeWind's read hook is
   unstable and fails in Modals / module scope.)
7. **Folder split — flat `components/ui/` (shadcn).** The shared design-system kit —
   primitives _and_ composition molecules together — lives flat in `components/ui/`,
   organized by function, **not** by a composition tier (no `primitives/`/
   `composition/` sub-split). **Domain / API-aware components** (`AvatarPicker`,
   `ForwardSheet`, `actions/*`) stay **out** of `ui/` — in the `components/` root or
   the owning feature folder — so business logic never enters the kit (the §3.9a
   contract, kept without a folder-per-tier split). Rationale: matches the shadcn
   direction chosen for tokens (§7.6) and variants (§7.8); Material and Chakra
   likewise organize by function, not by an atoms/molecules hierarchy. The layered
   _dependency_ model in §5.1 still holds conceptually — it just isn't mirrored as
   folders.
8. **Variant system — shared `variant` + `size` (cva-style).** Every primitive uses
   `variant` (role) + `size`, matching shadcn. Pill's appearance-named `tone`
   (`cream/leaf/skin/ink/outline`) is renamed to role-based `variant` values so
   appearance names never reach a component API (§5.3c). A second `tone` axis is
   kept only where genuinely distinct.
9. **Sequencing — pilot vertical slice first** (wingpeople), then broaden layer by
   layer.

---

## Appendix — hotspot files

Concentrated in: `features/wingpeople/*`, `features/profile/edit/*`,
`features/winger/*`, `features/messages/*`. These are where the composition-layer
reinvention and inline-styling density are highest, and the natural first targets
whenever implementation begins.
