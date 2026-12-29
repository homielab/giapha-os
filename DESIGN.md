# GiaPha-OS design system

GiaPha-OS uses [Vietnam UI](https://vui.homielab.com) (`@homielab/vui`): tokens, CSS components and two themes from one set of tokens, **Men ngọc** (light, celadon) and **Sơn mài** (dark, black lacquer). `app/globals.css` loads it; `<html data-theme>` picks the theme (`THEME_INIT_SCRIPT` in `app/RootDocument.tsx`, toggle in the dashboard header). Don't invent new tokens.

## Colours

Semantic Tailwind classes only. They switch with the theme; Tailwind palettes (`stone-*`, `amber-*`, `white`, `black`) and hex values do not.

| Role                  | Classes                                                                                         | Use                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Surfaces              | `bg-canvas`, `bg-raised`, `bg-fill`, `hover:bg-fill`                                            | page; cards, inputs, menus; fills and hover inside a card             |
| Text                  | `text-ink`, `text-ink-muted`                                                                    | body and headings; secondary text, placeholders, icons                |
| Lines                 | `border-line`, `border-line-strong`                                                             | hairlines; control borders                                            |
| Primary (đỏ son)      | `bg-primary`, `text-on-primary`, `hover:bg-primary-hover`, `bg-primary-soft`, `text-primary`    | main action, active item, links. One filled primary button per screen |
| Accent (vàng)         | `text-accent`, `bg-accent-soft`                                                                 | warnings, precious things                                             |
| Success, info, danger | `text-success`, `bg-success-soft`, `text-info`, `bg-info-soft`, `text-danger`, `bg-danger-soft` | done; information; errors and delete                                  |
| Highlight (sen)       | `text-highlight`, `bg-highlight-soft`                                                           | occasions (death anniversaries, Tết); carries no state                |
| Gender                | male `info`, female `highlight`                                                                 | avatars and badges, always next to a name or an icon                  |
| Fixed                 | `text-snow`, `bg-scrim/60`                                                                      | text on photos; modal backdrops and photo overlays                    |
| Focus                 | `ring-focus`                                                                                    | custom focus rings (the base CSS already draws `:focus-visible`)      |

Three rules keep pages readable:

- **No faded text.** Never put `opacity-*` (or a filter) on something that holds text; only disabled controls fade. A deceased person keeps a full-contrast name: the avatar alone goes `grayscale`, and the years (`1950 → 2021`) or the word say it.
- **Red means action or the current item.** `text-primary` and `bg-primary` are for the main button, the chosen tab or filter, and links inside text. Decorative icons and headings take `text-ink-muted` or `text-ink`.
- **At most one fill inside a card.** A box inside a card that already sits on a fill, or a second box inside it, becomes a hairline (`border border-line`) or plain space.

The surface colours come from Vietnam UI as they are (0.12.0: a card and its border are clearly apart from the page in both themes); never override a `--vui-color-*` token here. The few places that cannot read CSS variables repeat the light or dark values as hex and change with a vui upgrade: `lib/manifest.ts`, `utils/exportCapture.ts`, `app/global-error.tsx`, the approval page in `app/api/admin/approve/[token]/route.cloud.ts` and `public/og-image.png`. In the light theme `bg-fill` is close to the page colour, so a fill sits inside a card, not on the page.

Fills inside a card (chips, grouped rows, read-only values, hover) use `bg-fill` (`hover:bg-ink/10` on a filled row). `bg-sunken` is for page-level areas only: inside a card it is a near-black hole on the dark theme. Sticky headers use opaque `bg-raised`. State is never colour alone: pair it with words or an icon. `gold` is ornament only (inlay rules), never text. In SVG drawn by code (d3) set colours with `.style('fill', 'var(--vui-color-…)')`: SVG attributes do not resolve `var()`.

## Typography

Be Vietnam Pro for UI text, Alegreya (`font-display`) for headings, both from `next/font`. Page titles: `font-display text-title font-semibold text-ink`. Reading text and controls (names, dates, notes, form labels, menu items) are `text-sm`, 16px; secondary labels and hints are `text-small`, 14px; nothing is below 13px (`text-xs`). `app/globals.css` sets this scale for screens only, so print keeps its smaller sizes. Sizes are in rem, never px: the reader's text size (`components/ui/TextSizeControl.tsx`: 100, 115 or 130% on `<html data-text-size>`, set before paint by `TEXT_SIZE_INIT_SCRIPT`) and the browser's own font size scale every page, so check a screen at the largest size on a 390px phone: rows wrap, nothing is cut. A drawing with its own sizes (the family tree, which is measured and exported as a picture) carries `fixed-type`, which keeps its text and spacing in px. Body line height ≥ 1.5, headings ≥ 1.2; no `overflow: hidden` tight around a line of text (stacked marks such as Ặ, Ễ). Sentence case, no uppercase transforms, no letter spacing; `font-semibold` for headings, `font-medium` for emphasis, no `font-bold`.

## Layout, shape and elevation

Mobile first, content up to 1280px. Keep a heading closer to its text than to the next group. Radius: `rounded-md` (8px) for controls and chips, `rounded-lg` (16px) for blocks inside a card, `rounded-full` for avatars and dots. Cards, menus and dialogs take shape, border and shadow from `vui-card`, `vui-menu` and `vui-dialog`; don't rebuild them from utilities. No gradient washes, blurred colour blobs or glass effects; plain surfaces, generous space.

## Components

Vui CSS components (markup in `node_modules/@homielab/vui/dist/components/*.css`) and the React parts in `components/ui/`:

- **Buttons:** `<button className='vui-btn' data-variant='primary|secondary|quiet|accent|danger'>`, plus `data-size='sm|lg'` and `data-icon` (square, icon only). A screen whose forms open in place (member detail: relationship forms) keeps its header actions secondary, so the open form's Save is the only primary. Links that look like buttons take the same attributes; `buttonProps()` in `components/ui/vui.ts` builds them. `danger` is for delete, behind a confirmation.
- **Fields:** `vui-field` > `vui-label` + `vui-input` (also on `textarea`) + `vui-hint`; `vui-select-wrap` > `select.vui-select`; `input.vui-checkbox`. Errors: `data-invalid` on the field, `aria-invalid` and `aria-describedby` on the control.
- **Messages:** `vui-alert` with `data-tone='info|success|accent|danger'` for messages that stay on the page; `vui-tag` with `data-tone` for short labels.
- **Home page icons** (`components/home/FeatureIcon.tsx`): the cards of the home page have their own drawings, things from a Vietnamese family's world (a tree of people, a hand scroll, the hall's curved roof, a thread-bound book). They are for the home page only; menus, buttons and every other screen keep lucide. To draw a new one: a 48 grid with about 2 units of margin, outlines in ink at 2.25 with round caps and joins (inherited from the `svg`), exactly one solid shape in `fill-primary` (the one place red is ornament, not action), `fill-primary-soft` for surfaces, no tile behind and no `transform`. It must be told from the others by its silhouette at 48px, so check it beside the whole set in both themes. Shown at `size-12`, the family tree card at `size-18` and up; always decorative beside the title (`aria-hidden`).
- **Family book** (`components/lineage/LineageBookView.tsx`): the one screen that is a book, not an app page. One paper sheet (`bg-raised`, thin border, small radius, not a `vui-card`), centred, text column up to about 34rem; all its text in the serif (`font-display`) at 17px on phones and 18px from `sm`, line height 1.6. Nothing inside is a card, tag, icon or label column: facts are sentences from the message files. Links (`BOOK_LINK`) keep the text colour with a thin underline and turn red on hover and focus. Ornament: the seal, a double frame on the title page and one thin rule with a gold lozenge.
- **Cards:** `vui-card` plus padding utilities. Tree nodes stay plain (`rounded-lg border bg-raised`): they are drawn by the hundred and exported.
- **Tables:** `Table` (`components/ui/table.tsx`) with a `label` or `caption`; `th scope='row'` on the first cell, `data-align='end'`, `vui-table-muted`, `data-selected` on chosen rows.
- **Choosing a view or filter:** `vui-toggle` buttons with `aria-pressed`, joined by `vui-join vui-toggle-group`; without the join when they must wrap. Related buttons (zoom) sit in a `vui-join`; a range input is `vui-slider`.
- **Dialogs:** the panel inside the `<dialog>` is `vui-dialog` with `vui-dialog-title`, `vui-dialog-close` and `vui-dialog-actions`.
- **Menus and pickers:** `vui-menu` with `vui-menu-item`; `data-highlighted` marks the option the arrow keys are on. Member search is `vui-command`.
- **Waiting and empty:** `vui-spinner` (`data-size='sm'` in a button), `Skeleton` and `EmptyState` from `components/ui/`.
- **Signature, one bold element per screen:** the seal (`components/ui/seal.tsx`) for the brand and generation numbers; the lotus (`components/ui/lotus.tsx`) large and bleeding off an edge on the landing page only, small in empty states; motifs (`components/ui/motif.tsx`) at most one per screen, `quiet` behind text.
- **The ancestral hall scene** (`components/hall/HallScene*.tsx`): the one place with fixed colours (hex in the SVG, `.hall-*` classes in `app/globals.css`). It pictures a place, so it looks the same in both themes, like a photo. Everything around it follows the rules above.
- **Calendar leaf** (`components/home/TodayCard.tsx`): today's date on the home page, only the binding and the day of `vui-lich-bloc`, whose full sheet needs 15rem. It is decoration (`aria-hidden`), so the date is also in words beside it.
- **Theme toggle:** `components/ui/ThemeToggle.tsx`. Check every screen in both themes.
- **Text size:** `components/ui/TextSizeControl.tsx`, in the header menu and on the login page.
- **Popup menus:** A button that opens a menu (account, export) uses `hooks/usePopupMenu.ts`: a press outside or Esc closes it, Esc puts focus back on the button, and the button carries `aria-expanded` and `aria-controls` (no `aria-haspopup`: the panel is a Tab list, not an arrow-key menu). Dialogs are native `<dialog>` elements opened through `hooks/useModalA11y.ts` instead.
- **Phone bottom bar:** Below `sm`, `components/layout/BottomBar.tsx` fixes five items (Home, Tree, Events, Search and More) to the bottom of the dashboard and writes its height to `--bottom-bar` (`0px` from `sm`, while typing in a text field, in print and inside top-layer dialogs/popovers/fullscreen). Any sticky or fixed part anchored to the bottom inside the dashboard adds `var(--bottom-bar,0px)`.
- **Icon-only buttons:** Give the button `type='button'` and an `aria-label` with the same translated text as its `title`, and mark the icon `aria-hidden='true'`. Buttons whose text is hidden on small screens (`hidden sm:inline`) need the `aria-label` too. A button repeated per item (expand/collapse of a tree branch) names its item in the `aria-label` (`branchOf`: "Nhánh {name}") and carries the state in `aria-expanded`/`aria-pressed`, not in the label.
- **Photos and icons next to a name:** an avatar beside the person's visible name gets `alt=''` so the name is read once. `MaleIcon`/`FemaleIcon` take `label` (`t('male')`/`t('female')`) when no text says the gender; without it they are `aria-hidden`.
- **Animation:** Import `m` (never `motion`) from `framer-motion`. `components/layout/MotionProvider.tsx` loads the animation features after the first render (`LazyMotion strict`, so `motion.*` throws); until then `m` elements show their `initial` state, so keep entrance animations short and never hide content that has no animation.
- **Entrances:** server-rendered content uses the CSS classes `enter` (rise in; `--enter-order` staggers a group) and `page-enter` (dashboard `template.tsx`, opacity only) from `app/globals.css`, so it never waits for JavaScript; framer-motion is for things that open, close or move. Both respect reduced motion.
- **Hover-only content:** Content shown on `group-hover` must also show for keyboard focus and touch screens: add `group-focus-within:` and `[@media(hover:none)]:` variants (see `components/gallery/galleryCardReveal.ts`).
