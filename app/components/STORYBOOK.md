# Component gallery (Storybook)

`app/components/` has grown to ~30 files across screens with no single place to see
everything that already exists side-by-side. That's the actual root cause behind the
duplicate headers (`LargeHeader`/`LargeNavHeader`/`NavHeader`), duplicate overlays
(`Sheet`/`FullSheet`/`Dialog`/`NoteModal`), and inconsistent icon sourcing found during
the consolidation pass — not disagreement with "reuse the shared kit" (CLAUDE.md), but
not being able to see the whole kit at a glance before reaching for whatever pattern is
already open in the current file.

**Before adding a new header/overlay/icon variant, check the gallery first:**

```bash
npm run storybook:sim   # simulator-based on-device gallery
```

`npm run dev:sim` (no env var) still boots the real app — the two are mutually
exclusive via `STORYBOOK_ENABLED`, branched in `index.js`.

## Story-file convention

- One `.stories.tsx` per component, colocated next to the component
  (`Button.stories.tsx` beside `Button.tsx`) — not a separate `stories/` tree.
- Default export: `title` namespaced by section (`'Overlays/Sheet'`,
  `'Icons/Hand-drawn'`) + `component`.
- Named story exports per meaningfully distinct state (e.g. `Sheet`: `Default`,
  `WithFooter`, `NonDismissable`, `FullSize`) rather than one generic
  controls-only story.
- Wire callback props (`onPress`, `onClose`, etc.) through
  `storybook/actions`'s `action()` helper by default (the addon registered in
  `.rnstorybook/main.ts` is what renders the on-device Actions panel; the
  `action()` helper itself is exported from core `storybook/actions`), so
  firing is visible live in the gallery.

```tsx
import type { Meta, StoryObj } from '@storybook/react-native';
import { Button } from './Button';

const meta = {
  title: 'Button',
  component: Button,
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { children: 'Continue', variant: 'primary' },
};
```

## Config

- `.rnstorybook/main.ts` — story glob + `deviceAddons`
  (`addon-ondevice-controls`, `addon-ondevice-actions`).
- `.rnstorybook/preview.tsx` — global decorators/parameters.
- `.rnstorybook/index.tsx` — `getStorybookUI()`; imports `global.css` so
  NativeWind's class table registers identically to `App.tsx`.
- `.rnstorybook/storybook.requires.ts` is generated (`npm run storybook-generate`,
  or automatically by the metro `withStorybook` plugin while `storybook:sim` is
  running) — gitignored, never hand-edited.

`lib/tw.tsx` primitives and `constants/theme.ts` render identically inside
Storybook's chrome as in the real app (same NativeWind/global.css setup) — no
special-casing needed in story files for styling.

## Known gaps

- `ScreenErrorBoundary`/`ScreenSuspense` need staged errors/suspense boundaries
  to story meaningfully — deferred.
- `tabBar.tsx` is navigation glue, not a standalone component — N/A, no story.
- `components/actions/*` need a `FormProvider` wrapper to render — deferred,
  not blocking the rest of the gallery.
