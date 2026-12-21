# GiaPha-OS design system

GiaPha-OS uses [Vietnam UI](https://vui.homielab.com) (`@homielab/vui`): tokens, CSS components and two themes from one set of tokens, **Men ngọc** (light, celadon) and **Sơn mài** (dark, black lacquer). `app/globals.css` loads it; `<html data-theme>` picks the theme (`THEME_INIT_SCRIPT` in `app/layout.tsx`, toggle in the dashboard header). Don't invent new tokens.

## Colours

Semantic Tailwind classes only. They switch with the theme; Tailwind palettes (`stone-*`, `amber-*`, `white`, `black`) and hex values do not.

| Role                  | Classes                                                                                         | Use                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Surfaces              | `bg-canvas`, `bg-raised`, `bg-ink/5`, `hover:bg-ink/5`                                          | page; cards, inputs, menus; fills and hover inside a card             |
| Text                  | `text-ink`, `text-ink-muted`                                                                    | body and headings; secondary text, placeholders, icons                |
| Lines                 | `border-line`, `border-line-strong`                                                             | hairlines; control borders                                            |
| Primary (đỏ son)      | `bg-primary`, `text-on-primary`, `hover:bg-primary-hover`, `bg-primary-soft`, `text-primary`    | main action, active item, links. One filled primary button per screen |
| Accent (vàng)         | `text-accent`, `bg-accent-soft`                                                                 | warnings, precious things                                             |
| Success, info, danger | `text-success`, `bg-success-soft`, `text-info`, `bg-info-soft`, `text-danger`, `bg-danger-soft` | done; information; errors and delete                                  |
| Highlight (sen)       | `text-highlight`, `bg-highlight-soft`                                                           | occasions (death anniversaries, Tết); carries no state                |
| Gender                | male `info`, female `highlight`                                                                 | avatars and badges, always next to a name or an icon                  |
| Fixed                 | `text-snow`, `bg-scrim/60`                                                                      | text on photos; modal backdrops and photo overlays                    |
| Focus                 | `ring-focus`                                                                                    | custom focus rings (the base CSS already draws `:focus-visible`)      |

Fills inside a card (chips, grouped rows, read-only values, hover) use `bg-ink/5` (`/10` for hover on a filled row), never `bg-sunken`: sunken is darker than the canvas, so on the dark theme it cuts near-black holes into cards. Sticky headers use opaque `bg-raised`. State is never colour alone: pair it with words or an icon. `gold` is ornament only (inlay rules), never text. In SVG drawn by code (d3) set colours with `.style('fill', 'var(--vui-color-…)')`: SVG attributes do not resolve `var()`.

## Typography

Be Vietnam Pro for UI text, Alegreya (`font-display`) for headings, both from `next/font`. Page titles: `font-display text-title font-semibold text-ink`. Body and controls are `text-sm` (14px); headings start at `text-base`. Body line height ≥ 1.5, headings ≥ 1.2; no `overflow: hidden` tight around a line of text (stacked marks such as Ặ, Ễ). Sentence case, no uppercase transforms, no letter spacing; `font-semibold` for headings, `font-medium` for emphasis, no `font-bold`.

## Layout, shape and elevation

Mobile first, content up to 1280px. Keep a heading closer to its text than to the next group. Radius: `rounded-md` (8px) for controls and chips, `rounded-lg` (16px) for cards and dialogs, `rounded-full` for avatars and dots. Shadows: `shadow-sm` for raised cards, `shadow-md` for menus and dialogs. A surface has a border or a shadow, not both. No gradient washes, blurred colour blobs or glass effects; plain surfaces, generous space.

## Components

Vui CSS components (markup in `node_modules/@homielab/vui/dist/components/*.css`) and the React parts in `components/ui/`:

- **Buttons:** `<button className='vui-btn' data-variant='primary|secondary|quiet|accent|danger'>`, plus `data-size='sm|lg'` and `data-icon` (square, icon only). A screen whose forms open in place (member detail: relationship forms) keeps its header actions secondary, so the open form's Save is the only primary. Links that look like buttons take the same attributes; `buttonProps()` in `components/ui/vui.ts` builds them. `danger` is for delete, behind a confirmation.
- **Fields:** `vui-field` > `vui-label` + `vui-input` (also on `textarea`) + `vui-hint`; `vui-select-wrap` > `select.vui-select`; `input.vui-checkbox`. Errors: `data-invalid` on the field, `aria-invalid` and `aria-describedby` on the control.
- **Messages:** `vui-alert` with `data-tone='info|success|accent|danger'` for messages that stay on the page; `vui-tag` with `data-tone` for short labels.
- **Signature, one bold element per screen:** the seal (`components/ui/seal.tsx`) for the brand and generation numbers; the lotus (`components/ui/lotus.tsx`) large and bleeding off an edge, on the landing page only; motifs (`components/ui/motif.tsx`) at most one per screen, `quiet` behind text.
- **Theme toggle:** `components/ui/theme-toggle.tsx`. Check every screen in both themes.
- **Popup menus:** A button that opens a menu (account, export) uses `hooks/usePopupMenu.ts`: a press outside or Esc closes it, Esc puts focus back on the button, and the button carries `aria-expanded` and `aria-controls` (no `aria-haspopup`: the panel is a Tab list, not an arrow-key menu). Dialogs are native `<dialog>` elements opened through `hooks/useModalA11y.ts` instead.
- **Icon-only buttons:** Give the button `type='button'` and an `aria-label` with the same translated text as its `title`, and mark the icon `aria-hidden='true'`. Buttons whose text is hidden on small screens (`hidden sm:inline`) need the `aria-label` too. A button repeated per item (expand/collapse of a tree branch) names its item in the `aria-label` (`branchOf`: "Nhánh {name}") and carries the state in `aria-expanded`/`aria-pressed`, not in the label.
- **Photos and icons next to a name:** an avatar beside the person's visible name gets `alt=''` so the name is read once. `MaleIcon`/`FemaleIcon` take `label` (`t('male')`/`t('female')`) when no text says the gender; without it they are `aria-hidden`.
- **Animation:** Import `m` (never `motion`) from `framer-motion`. `components/MotionProvider.tsx` loads the animation features after the first render (`LazyMotion strict`, so `motion.*` throws); until then `m` elements show their `initial` state, so keep entrance animations short and never hide content that has no animation.
- **Hover-only content:** Content shown on `group-hover` must also show for keyboard focus and touch screens: add `group-focus-within:` and `[@media(hover:none)]:` variants (see `components/galleryCardReveal.ts`).
