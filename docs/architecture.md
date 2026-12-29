# Architecture / Kiến trúc

Gia Phả OS is one codebase for two products: the **web** version a family hosts itself (Next.js + Supabase), and the desktop and mobile **app** that keeps the data on the user's own device (SQLite). To keep one codebase from splitting in two, the code is cut into layers with one dependency rule, and ESLint enforces it.

The layers are being filled step by step. The pure logic of kinship, the lunar calendar, GEDCOM, the tree and lineage, members, the gallery and the backup formats lives in `core/<area>/`, with the shared types in `core/types.ts`. What is left in `utils/` is on its way: helpers of the screens (keyboard, zoom, export sizes, links), code that reads the browser (`localStorage`, `window`), and logic that still takes the translation types of `lib/i18n` (dates, events, the backup validation, `utils/hall/`, `utils/memberForm/`), which `core/` may not import. New code follows this page; existing code moves over time. The members and relationships lists of the tree, lineage, family book, statistics and kinship pages and of the data checks are the first to read through a repository.

## Layers

```
app/  components/          screens: pages, layouts, React components
        │
        ▼
services/                  business operations of several steps
        │
        ▼
repositories/              queries, one module per area
        │
        ▼
connectors/  (interface)   where the data lives
   ├── cloud/              Supabase
   └── local/              SQLite on the device

core/                      pure logic, used by every layer above
```

| Folder                | What goes there                                                                                                                                                 | May import                                        |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `core/`               | Pure functions and types: data shapes, validation, kinship, lunar dates, statistics. No I/O, no React, no Next.js.                                              | `core/` only                                      |
| `connectors/`         | The interface to a data source (table access, a few named queries, photo files, session, atomic procedures) and its two implementations, `cloud/` and `local/`. | `core/`, database clients                         |
| `repositories/`       | Queries, grouped by area (members, relationships, events, gallery…). Written once, against the connector interface.                                             | `core/`, the connector interface                  |
| `services/`           | Operations with several steps or a business rule: save a member with relatives, merge two people, restore a backup. Written once.                               | `core/`, `repositories/`, the connector interface |
| `app/`, `components/` | Screens. They call services and repositories and render the result.                                                                                             | everything above except a database client         |

## The dependency rule

Arrows point down only, and only `connectors/` knows which database is in use:

1. `core/` imports nothing outside `core/`.
2. `repositories/` and `services/` never import `@supabase/*`, `connectors/cloud` or `connectors/local`. They receive a connector as an argument, so the same code runs on Supabase and on SQLite.
3. Nothing outside `connectors/cloud/` imports `@supabase/*`.

`bun run lint` fails when a file breaks one of these (`no-restricted-imports` in `eslint.config.mjs`; `eslint.config.test.ts` tests the rules).

Everything that exists only on the web version lives in `connectors/cloud/` too: the Supabase clients and their environment names, the session check of each request (`middleware.ts`, called by `proxy.cloud.ts`), the per-request session of the server (`serverSession.ts`), the sign-in callback, the approval email and link, and the health check.

## The gateway

`connectors/types.ts` is the interface both data sources implement: `select`, `count`, `insert`, `update`, `remove` and `upsert` on one table, with structured filters (`eq`, `neq`, `gte`, `like`, `isIn`, `notIn`, `isNull`, `notNull`, `or`, and `all` for a branch of `or` that needs several conditions at once), an order and a limit. No SQL and no PostgREST filter string crosses it. Failures are a `ConnectorError` with a `code` (`unique`, `foreign_key`, `permission`…) that means the same on both; a business rule the database enforces itself answers with the code `rule` and its name in `rule` (`connectors/rules.ts`).

```ts
import { eq } from '@/connectors'

// repositories/relationships.ts
gateway.select('relationships', {
  columns: ['person_a', 'person_b'], // the result is typed { person_a, person_b }[]
  where: [eq('type', 'marriage')]
})
```

- `core/schema.ts` describes every table of the family tree. The row types come from it, and `connectors/local` builds its queries and converts values from it (SQLite has no boolean, JSON, UUID, date or timestamp type).
- The databases themselves are written by hand, twice: Postgres in `docs/schema.sql` and `docs/migrations/`, SQLite in `connectors/local/migrations/` (numbered; `migrate()` in `connectors/local/migrate.ts` runs the ones a database has not seen, each in one transaction, and keeps the count in `PRAGMA user_version`). `connectors/contract/schemaParity.test.ts` loads the Postgres files into [PGlite](https://pglite.dev) and the SQLite migrations into `bun:sqlite`, and fails when either differs from `core/schema.ts` in a table, a column, its type, the primary key or a reference. Accounts and sign-up approval exist only on the web version (`CLOUD_ONLY` in that test): the app has one user, `LOCAL_USER_ID`. The same test also compares a new install (today's `docs/schema.sql` alone) with an upgraded one (the `docs/schema.sql` of 2026-08-31, kept in `connectors/testing/fixtures/`, plus every migration), references to `auth.users` included: a change to the Postgres tables goes into `docs/schema.sql` (new installs) and into a migration (existing ones), and the test names the table and column found in only one. A migration must therefore run on a database that already has its change (`IF NOT EXISTS`, `CREATE OR REPLACE`).
- A SQLite migration that drops and recreates a table (the only way to change a constraint) is written as `{ rebuild: [...] }`, not as a plain list: `migrate()` then switches foreign keys off around it, so the rows of the tables referring to it are neither deleted nor emptied, and undoes it when a reference is left broken. The steps, views and triggers of other tables included, are in `connectors/local/migrations/index.ts`.
- `connectors/cloud` reads every row of a list, past PostgREST's 1,000-row page. `connectors/local` runs on a small `SqlDriver` (`connectors/local/driver.ts`).
- Things the two databases do differently are settled in the gateway, and written down in `connectors/types.ts`: where empty values sort, `LIKE` escaping and case, empty `in` lists, the format of timestamps. Text is ordered by each database's own collation, so order names in code.
- `connectors/contract/scenarios.ts` is the one set of scenarios both gateways must pass. `bun run test` runs it on SQLite. Before a release, run it on a Supabase project made for tests (it writes and deletes its own rows, with the service role key):

  ```bash
  CONTRACT_SUPABASE_URL=https://<project>.supabase.co CONTRACT_SUPABASE_KEY=<key> \
    bun test connectors/cloud/contract.test.ts
  ```

  A change to the gateway or to a scenario must pass on both.

A `Connector` (`connectors/types.ts`) is the gateway plus what is not one table:

- `queries`: the few reads that join tables, each written once per data source (the links of a person with the related person, the marriages of a set of people, how many children a person has, a gallery page filtered by tagged member with its total). `connectors/contract/queries.ts` is their shared set of scenarios; it runs on SQLite and on a stand-in for Supabase with `bun run test`, and on a real Supabase project with the command above.
- `files`: `upload`, `remove`, `urls` (addresses a browser can load, with the time they stop working) and `download`. Cloud is Supabase Storage with signed URLs, cached for avatars; local keeps files behind a `FileDriver` (`connectors/local/files.ts`; `memoryFileDriver` for tests) whose addresses never expire. Both are wrapped by `withSamplePhotos` (`connectors/sampleFiles.ts`): a gallery path `samples/<name>.webp` is a picture shipped in `public/samples/`, used by the sample family in `docs/seed.sql`, so it needs no file in storage.
- `procedures`: the writes that must happen completely or not at all: `updateGenerations`, `restoreBackup`, `appendImport`, `mergePersons`. Each is written twice: a plpgsql function in `docs/migrations/` that cloud calls, and TypeScript in `connectors/local/procedures.ts` that sends one batch of statements to the driver, which runs it in one transaction. A statement of a batch may say how many rows it must change (`changes`); another number fails the whole batch, which is how a local procedure notices a row that changed after it was read. `connectors/contract/procedures.test.ts` keeps the two versions the same: it runs each case through the plpgsql function on an in-process Postgres (as a signed-in admin, never as superuser) and through the SQLite version, then compares the answers and the tables. Its rows are built from `core/schema.ts`, so a new column is in every case from the day it is added. Change both versions together and add the case there.
- `session` and `accounts`: who is using the app, and sign-in with user management (see "Session and accounts").

A service takes the parts it uses, a repository takes the gateway.

In a server component or a server action of the web version, `getGateway()` and `getConnector()` (`connectors/cloud/serverConnector.ts`) give those of the signed-in user, and `getUser()`, `getProfile()` and `getIsAdmin()` (`connectors/cloud/serverSession.ts`) say who that is, read once per request; in a client component, `useConnector()` (see "Data in the browser"). The login page has no provider above it and takes `browserAccounts()` (`connectors/cloud/browserConnector.ts`).

## Session and accounts

- `connector.session.current()` answers who is using the app: the user and their profile (role, active), or `null` when nobody is signed in. On the device it is always the same active administrator (`LOCAL_USER_ID`).
- `connector.accounts` is sign-in (`signIn`, `signUp`, `signInWith`, `signOut`) and the administrator's user management (`list`, `create`, `setRole`, `setActive`, `remove`). It is `null` when `capabilities.accounts` is false: a screen checks it and shows nothing (the sign-out button) or refuses (the accounts page). The accounts page (`components/admin/UsersView.tsx`) calls it in the browser through `services/accounts/`, which turns a failure into the message to show; who may manage accounts is the database's rule (every function checks `is_admin()`), not the screen's. One thing stays on the server because it needs the service role key and sends mail: the login page posts to `/api/account/pending` after a password sign-in, which mails the administrators when the signed-in account still waits for approval. It takes no input, answers 204 whatever happened, and refuses a request from another site (`utils/sameOrigin.ts`). A refused sign-in is an answer (`error` with the code `utils/authErrors.ts` reads), not a rejection; the other methods reject with a `ConnectorError`.

## Writes

- A write returns the rows it changed. Zero rows is not an error for the database (the row is gone, someone else changed it, or a policy refused it), so the service decides: the repository returns `null` or `false`, and the service throws one of `utils/writeErrors.ts` (`PersonNotUpdatedError`, `PersonChangedError`, `PersonNotDeletedError`, `PersonOrphanedError`…).
- "Only if nobody changed it meanwhile" is a filter of the write, not a read before it: `personsRepository(gateway).update(id, changes, { expected: { updated_at } })`. Every write of a row leaves a later `updated_at` than before, also on the device when two writes fall in the same millisecond, and returns the stored value.
- An operation of several steps undoes what it can when a later step fails (a new person whose link failed is removed again) and says so when it can't.
- Members and relationships are written by `services/members/` (also the merge of two members and its preview) and `services/relationships/`; backups are exported, restored and appended by `services/backup/`, which also packs the backup with photos (`buildBackupArchive`: `backup.json` plus the avatar and gallery files, in a ZIP written by `core/backup/zipArchive.ts` from Blobs so it never sits in memory whole) and restores its photos in the browser through the files connector after the tree was restored (`restorePhotos`: one file per request, a gallery row only once its file is stored) (on a data source whose restore knows the tree only, it writes the halls and settings right after; on a database without the procedure it restores step by step); custom events, family settings, ancestral halls with their incense offerings, and the gallery (photos, tags, uploads) are read and written by `services/events/`, `services/settings/`, `services/hall/` and `services/gallery/`. Avatar addresses come from `services/members/avatars.ts`, a person's relationships from `services/relationships/load.ts`. A stored file is removed only when no row refers to it any more. Their tests run on a real SQLite database: `openSqlite()` in `connectors/testing/sqlite.ts` gives a connector with an empty migrated database, and `intercept()` makes chosen calls fail or change nothing.

## Data in the browser

Screens load their data in the browser, through the connector, so the same screen works on Supabase and on the device's database. `lib/data/` holds the three pieces:

- `ConnectorProvider` gives the screens below their data source; whoever starts the app chooses it (the web mounts `CloudConnectorProvider` from `connectors/cloud/` in the dashboard layout). `useConnector()` returns it. `connector.capabilities` says at run time what this data source can do (`accounts`: sign-in, roles and approval), never the build or an environment variable.
- A **resource** (`lib/data/resources.ts`) is a constant: a `key`, the `tables` it reads and `load(connector)`, which calls a service. `useData(resource)` returns `{ data, error, loading }`: no `data` yet, show the loading state; an `error` without `data`, throw it so the route's `error.tsx` shows (its "try again" loads afresh). A screen that is opened again shows what it had while it loads the new state.
- **Refreshing after a write needs no code.** The provider's connector reports every `insert`, `update`, `remove` and `upsert`: the resources that read that table load again if a screen shows them, and are forgotten otherwise; a procedure refreshes all of them. So write through `useConnector()`, and never call `router.refresh()` or `revalidatePath` for a screen that loads with `useData`. Only a write the connector cannot see (a server action) says what it changed: `useInvalidate()('custom_events')`.
- **Server-rendered pages on the web.** Next keeps the pages it rendered on the server in the browser, for Back and Forward. `CloudConnectorProvider` passes `onWrite` to the provider and calls `router.refresh()` there once the writes have settled (`lib/data/settled.ts`: one request for a save of several writes), which drops those copies; so no component calls it after writing through `useConnector()`. A refresh also renders the page behind an open form again, so a form keeps the data it was opened with for the whole edit (`saveBaseline` in `utils/memberForm/`) instead of following its props. The cache itself knows nothing of Next.
- `AppConfigProvider` / `useAppConfig()` carry what the server knows when it serves the page: `siteName`, `shortName` (read from the environment at request time, so a Docker image keeps the names of its installation), `locale` and the `session` (user id, admin, editor).

The events page is the reference: `app/dashboard/events/page.tsx` keeps the title and metadata, `components/events/EventsView.tsx` loads the list, `components/modal/CustomEventModal.tsx` writes. The members list and tree, a member's page and forms, the lineage tools, the family book, the statistics and the kinship page load the same way (`services/family/`, `services/members/load.ts`), and so do the dashboard's first screen, the gallery, the ancestral hall and the family introduction (`services/gallery/screen.ts`, `loadHallPage`, `loadFamilySettings`). The data page (`components/data/DataView.tsx`) and the accounts page (`components/admin/UsersView.tsx`) run in the browser too. Only the upgrade screen of the web's administrator still runs on the server (`app/actions/migrations.ts`, the one server action left), beside `proxy.cloud.ts`, `/api/*`, `/auth/callback` and `/setup`.

- **One page per screen, the id in the query.** A member's page is `/dashboard/members/detail?id=` and the edit form `/dashboard/members/edit?id=`, so no route is rendered per member; build the links with `memberHref()` / `memberEditHref()` (`utils/memberLinks.ts`). The web redirects the older `/dashboard/members/<id>` and `/<id>/edit` (`redirects()` in `next.config.ts`).
- **A resource per id** is made by a function (`memberDetail(id, withPrivate)`): the key carries the id, and the view keeps the resource in `useMemo`.
- **A form reads its row itself, once**, when it opens (`loadMemberForEdit`), not with `useData`: it edits the member as stored at that moment and a refresh never replaces what is being typed.
- **Avatars**: the loader of a screen asks for every avatar address in one request (`signAvatarUrls`) and the view hands them to `AvatarUrlProvider`. A person picker (`components/member/PersonSelector.tsx`) can sit on a screen whose loader asked for none (gallery, ancestral hall, import): there it asks for its own list once through `MemberAvatarUrls`, only where there is no `/api/avatar` and no provider above (`signAvatarUrlsWhereNeeded`). The gallery and hall loaders read the pickers' members with the photo columns (`PERSON_PICKER_PHOTO_FIELDS`), and their views (`GalleryView`, `HallEditView`, `HallMeritDialog`) wrap the pickers in `<MemberAvatarUrls wholeList>`: one request for the whole list on the web too, never one `/api/avatar` request per row; while it is on its way the photos show the placeholder (`pending` of `AvatarUrlProvider`).
- Deleting a member, moving the descendants' generations and recomputing lunar dates are services called in the browser (`removeMember`, `shiftDescendantGenerations`, `applyLunarRecompute`); who may do it is decided by the database.
- Backup, restore, adding a file to the tree, the data check, the duplicate scan and merging two members are services called in the browser (`services/backup/`, `services/checks/`, `loadMergePreview`, `mergeMembers`). Restore, import and merge are one procedure each, and the database refuses anyone but an administrator; the page only decides what to show. A rejected call is turned into words by `utils/dataMessages.ts`.
- Saving, deleting and reordering halls, offering incense, the family introduction and the family's kinship terms are services called in the browser too (`saveHall`, `deleteHall`, `reorderHalls`, `offerIncense`, `saveMeritEntry`, `deleteMeritEntry`, `saveFamilyIntroduction`, `saveKinshipTerms`). They check the input and answer with a status; the component chooses the words.
- **A resource per address**: a screen that reads `?page=`, `?member=` or `?gio=` makes its resource from them (`galleryPage(page, memberId)`, `hallPage(visitedId, hallId)`) and sits in `<Suspense>` in its page, as `useSearchParams` asks.
- **Photo addresses expire** (1 h). The gallery loads its page again by `useInvalidate()('gallery_items')`, once per signing: shortly before they expire, or when a photo fails after its address had time to expire (`shouldResignGallery`). When no address could be made at all the loader rejects with `GallerySigningError` and the view says what to check instead of the error screen.

```tsx
const { data, error } = useData(eventSources)
if (!data) {
  if (error !== undefined) throw error
  return <LoadingComponent />
}
```

## Two builds

One `app/` folder gives two builds (`next.config.ts`):

- `bun run build`: the web version, a Next.js server.
- `BUILD_TARGET=app bun run build`: the files the desktop and mobile app loads, a static export in `out/`. No server runs behind them, so nothing in this build may read a cookie or a header, redirect on the server, or be a route handler or a server action.

The name of a route file says which build has it: `page.cloud.tsx`, `layout.cloud.tsx`, `route.cloud.ts` exist only on the web, `*.app.tsx` only in the app, a plain `page.tsx` in both. Never keep a plain file beside one of its variants (`app/buildTargets.test.ts` fails). Only the web has the request proxy (`proxy.cloud.ts`), `/api/*`, `/auth/callback`, `/setup`, `/login`, the landing page, the upgrade page, `robots.txt`, `sitemap.xml` and the web manifest. The dashboard pages are shared, so a shared page is a plain function that renders client components: no `async`, no server translations (text through `<T k='…' />`, `components/layout/T.tsx`).

What differs between the builds sits in one module each:

|                         | Web                                                                                        | App                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Root layout             | `app/layout.cloud.tsx`                                                                     | `app/layout.app.tsx` (both render `app/RootDocument.tsx`)                                                               |
| Language                | the `locale` cookie, read on the server; one dictionary sent (`lib/i18n/I18nProvider.tsx`) | the device's setting, read in the browser; both dictionaries bundled (`lib/i18n/AppI18nProvider.tsx`, `localLocale.ts`) |
| Page title              | `generateMetadata` from `pageMetadata(route)` (`lib/pageMetadata.ts`)                      | `lib/app/AppTitle.tsx`; both read `lib/pageTitles.ts`                                                                   |
| Session and data source | `app/dashboard/layout.cloud.tsx`: the signed-in user, the cloud connector                  | `app/dashboard/layout.app.tsx` → `lib/app/AppDashboard.tsx`: the local connector and its one user                       |

What a screen shows or hides because of where it runs is a switch of `useAppConfig()` (`lib/data/AppConfigProvider.tsx`), never a test of the build: `WEB_FEATURES` for the web, `LOCAL_APP_FEATURES` for the app with a family tree on the device (`lib/data/appFeatures.ts`). They are not in the provider's file because it is `'use client'`: a server component that imports a constant from such a file gets a reference, not the value, and spreading it gives nothing. `app/clientConstants.test.ts` fails when a server file does that. A tree on the device has one fixed user, so `accounts: false` takes the sign-out button and the users page out of the menus, and the header menu loses its account block and is a plain menu button; the app has no server, so `avatarRoute: false` keeps photos from ever asking `/api/avatar` (a photo without an address shows the placeholder; on a member's own page and edit form `components/member/MemberAvatarUrl.tsx` asks the data source for it, and so does a person picker for its list). The About page is the one screen outside the dashboard that differs: `app/about/page.tsx` passes `inApp` and `components/home/AboutPrivacy.tsx` says where the data is.

The front page of a family's site (`components/home/FamilyFront.tsx`) shows the family's name, one sentence and the way in, nothing about the software; only the demo domain (`config.demoDomain`) shows the product page (`components/home/LandingHero.tsx`), which lists only the platforms that have a download address. Its picture of the sample family's tree is `public/landing/tree-light.webp` and `tree-dark.webp`: screenshots of the tree view with `docs/seed.sql` loaded, both 1312×800; retake both when the tree's look changes. The web tells its visitors about the software and the app on `/about` (`components/home/AboutFeatures.tsx`, `components/sources/TwoWays.tsx`) and on the dashboard's `/dashboard/app` (a web-only page, behind `useAppPage` of `useAppConfig()`). Every download address is in `lib/appLinks.ts`; an empty one shows "coming soon" instead of a link, and while all are empty (`hasAppLinks()`) the dashboard has no "Use the app" card and `/dashboard/app` is not found. The QR code on `/dashboard/app` holds `siteAddress()` of the page: the site's origin and nothing else.

A new shared page needs its title in `lib/pageTitles.ts` (`lib/pageTitles.test.ts` fails without it) and `export const generateMetadata = pageMetadata('<route>')`.

Outside the desktop shell the app build has no database file: `lib/app/source.ts` opens SQLite compiled to WebAssembly in memory (`connectors/local/wasmSqliteDriver.ts`), so the family tree is empty and gone on reload. That is the preview for developing and checking the app build in a browser (CONTRIBUTING, "Checks"). The response headers of `next.config.ts` belong to the web server; the shell sets its own.

## Desktop shell

`src-tauri/` is the desktop app (Windows, Mac): a [Tauri 2](https://tauri.app) window on the static export. Each family tree of the device is a folder `trees/<id>/` (`giapha.db`, the photos in `files/`, its name in `name.txt`) inside the system's folder for app data, or in `GiaPhaOS` in the home folder for the Microsoft Store package (Cargo feature `microsoft-store`), because Windows deletes a packaged app's AppData on uninstall; `GIAPHA_OS_DATA_DIR` names another folder; a `giapha.db` left at the root by an earlier version becomes tree `0`. The shell itself contacts one address, the project's GitHub releases, to look for a new version, and only in the published builds (Cargo feature `self-update`).

The pages reach the device only through the commands of `src-tauri/src`. Every command on a tree's data names its tree, so a page left open on one tree can never write to another, and a removed tree is not created again:

| Command                                               | Used by                                                          | What it does                                                                                                                                                |
| ----------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tree_list`, `tree_create`, `tree_remove`             | `lib/app/shell.ts` (`shellTrees`), through `lib/app/trees.ts`    | The trees of the device, read from the folders; removing one closes its connection and deletes its folder.                                                  |
| `kept_folder`                                         | `components/sources/StartScreen.tsx`, through `lib/app/trees.ts` | Where the trees stay after an uninstall, for the line under "My family trees"; nothing outside the Microsoft Store package.                                 |
| `sql_query`, `sql_batch`                              | `connectors/local/shellDriver.ts` (`shellSqlDriver`)             | The `SqlDriver` on the tree's connection; a batch is one transaction and checks each statement's `changes`. Tauri's SQL plugin cannot keep a transaction.   |
| `file_write`, `file_read`, `file_remove`, `files_dir` | `connectors/local/shellDriver.ts` (`shellFileDriver`)            | The `FileDriver` on the tree's `files/`; a path that would leave the folder is refused. Photos are shown through the asset protocol, scoped to that folder. |
| `save_file`                                           | `utils/saveFile.ts` (every backup, export, calendar file)        | Opens the system's save dialog and writes the file there; the page never chooses a path.                                                                    |
| `print_page`                                          | `utils/printWithTitle.ts`                                        | The system's print dialog (`window.print()` does nothing in the web view).                                                                                  |
| `open_link`                                           | `lib/app/WebLinks.tsx`                                           | A link to a website opens in the system's browser; the window itself never leaves the app's pages.                                                          |
| `update_check`, `update_install`                      | `components/layout/UpdateNotice.tsx`                             | Looks for a newer version once at start, and installs it when the user agrees. A build without `self-update` answers that there is none.                    |

`/trees` (`components/sources/StartScreen.tsx`, app build only) is the start screen and the list "My family trees": add, open, delete (after a confirmation that offers a full backup), the comparison of the two ways and the promise of [PRIVACY.md](../PRIVACY.md). The web view remembers only which tree is open (`currentTree` in `lib/app/trees.ts`); the dashboard sends the user to `/trees` when there is none. What the device keeps per tree outside its folder (the backup reminder's count) has the tree's id in its key. In the browser preview the trees are names in `localStorage` with their data in memory.

`lib/app/shell.ts` is the only file that imports `@tauri-apps/api`, on demand, so the web version never loads it. `lib/app/source.ts` opens a tree's database when `inShell()`, runs the pending migrations of `connectors/local/migrations` and refuses a file written by a newer app.

The app reminds its user to back up (`core/backup/reminder.ts`, `components/data/BackupNotice.tsx`): each day with a change is counted on the device, a saved full backup starts the count again.

Run it with `bun run tauri dev`, build it with `bun run tauri build` (needs [Rust](https://rustup.rs)). Before a release, run the gateway contract through the real commands, without a window:

```bash
cargo build --manifest-path src-tauri/Cargo.toml --example bridge
SHELL_BRIDGE=src-tauri/target/debug/examples/bridge bun test connectors/contract/shell.test.ts
```

The published builds, their signatures, the in-app updates and the Microsoft Store package: [desktop-release.md](desktop-release.md).

## The app connected to a family's site

The app can open a family's shared tree on the web version (`/connect`, `components/sources/ConnectScreen.tsx`, app build only). It needs nothing built in: every address comes from the site the user names.

1. The user types the site's address (`/connect?site=` fills it in, for a scanned code). `lib/app/siteInfo.ts` accepts `https` only (`http` for `localhost`) and asks the site's public route `GET /api/app/connect` (`app/api/app/connect/route.cloud.ts`, CORS open, no cookies) for the site's name, its Supabase address and publishable key, and its `schema_version`. All of these are already in the site's own pages.
2. The screen shows the name, the site and the Supabase host before any password field exists. `core/schemaVersion.ts` compares the version: older than `APP_MIN_SCHEMA` (or unknown) is refused with "ask your administrator to upgrade"; newer than `APP_KNOWN_SCHEMA` shows "update the app" and still lets the user sign in. A migration the app depends on raises `APP_MIN_SCHEMA`; every new migration raises `APP_KNOWN_SCHEMA` (a test keeps it equal to the newest file).
3. Sign-in is a username or an email and the password against that Supabase (`components/sources/ConnectLogin.tsx`; a username is the address `<username>@username.invalid` there, `utils/username.ts`); the confirmation link of a sign-up leads to the family's site. `connectors/cloud/sourceClient.ts` makes one client per site at run time, its session under its own storage key (`giapha-session:<id>`), and the usual cloud connector on top, so the rights are the database's row policies, as on the web. Signing out ends the session of this device only.
4. The site is kept in `localStorage` (`lib/app/cloudSources.ts`: address, name, Supabase address and publishable key; never a password) and listed on `/trees` beside the trees of the device. `lib/app/openCurrent.ts` decides what the dashboard opens; a site whose session ended, or whose version is now too old, goes back to `/connect`.

In this mode `CLOUD_APP_FEATURES` applies: accounts and the users page are on, the backup reminder and the upgrade page are off, and there is no `/api/avatar`, so every photo is a signed address. Signed addresses expire: `lib/data/resign.ts` asks for new ones after six hours of use and when the window comes back (`SignedUrlRefresh`, `MemberAvatarUrl`). An account waiting for approval sees `PendingAccount` and the app tells the site, `POST /api/account/pending` with the session's token as a bearer (no cookie, CORS open; the route answers the same whatever the token is). Setup, upgrades and sign-in with Google or Facebook stay on the website. The desktop window's content policy (`src-tauri/tauri.conf.json`) allows connections and images over `https`, since the family's servers are not known in advance.

## Where does my code go?

- **A pure function** (format a date, compute a kinship term, validate a form value): the area's folder in `core/` (`core/kinship/`, `core/lunar/`, `core/members/`…), with its test next to it; a test that needs code outside `core/` goes next to that code. If it needs data, it takes the data as an argument.
- **A new query** (read or write rows): a function in the area's module in `repositories/`, using the connector it is given. If the connector interface can't express it, extend the interface, implement it in both `connectors/cloud` and `connectors/local`, and add a scenario to `connectors/contract`. A read that joins tables is a named query in `connector.queries`, with a scenario in `connectors/contract/queries.ts`.
- **Data a screen shows**: a resource in `lib/data/resources.ts` that calls a service, read with `useData`.
- **A business rule or an operation of several steps** (check, then write to two tables): `services/`. The check itself, when it is pure, lives in `core/`. A rule that must hold even when someone calls the database directly also belongs in the database, once per data source: a trigger in `docs/migrations/` (Postgres) and its twin in `connectors/local/migrations/` (SQLite), both answering with the same `GP…` code, plus a case in `connectors/contract/rules.test.ts`, which runs the same writes on both. On SQLite the triggers read the switch `database_rules.enforced`; a local procedure that must work outside the rules (restore, merge) wraps its batch in `outsideRules()`, so a failed batch rolls the switch back too.
- **Something only one data source can do** (sign-in by email, sharing with relatives): behind a capability the connector reports at run time; the screen asks the capability, never which connector it is.
- **A screen**: the page in `app/`, its components in the area's folder in `components/` (`components/member/`, `components/tree/`, `components/layout/` for the frame every page shares…).

## Tiếng Việt (tóm tắt)

Gia Phả OS là một bộ mã cho hai sản phẩm: bản **web** tự host (Next.js + Supabase) và **app** máy tính, điện thoại lưu dữ liệu ngay trên máy (SQLite). Mã chia thành các tầng, phụ thuộc chỉ đi một chiều:

- `core/`: hàm thuần và kiểu dữ liệu, chỉ import trong `core/`.
- `connectors/`: nơi duy nhất biết dữ liệu nằm ở đâu; `cloud/` là Supabase, `local/` là SQLite.
- `repositories/`: truy vấn theo từng mảng, viết một lần, dùng connector được truyền vào.
- `services/`: nghiệp vụ nhiều bước, viết một lần.
- `app/`, `components/`: giao diện, gọi service và repository.

Gateway (`connectors/types.ts`) là giao diện chung của hai nguồn dữ liệu: đọc ghi từng bảng với bộ lọc có cấu trúc, không có chuỗi SQL hay PostgREST đi qua. `core/schema.ts` mô tả mọi bảng; database viết tay hai lần (Postgres ở `docs/`, SQLite ở `connectors/local/migrations/`) và test `connectors/contract/schemaParity.test.ts` báo lỗi khi ba nơi lệch nhau; `connectors/contract` là bộ kịch bản mà cả hai gateway phải qua (`bun run test` chạy trên SQLite; trước khi phát hành chạy thêm trên Supabase thử nghiệm, lệnh ở phần tiếng Anh). Ngoài gateway, connector còn có `queries` (vài truy vấn nối bảng, mỗi nguồn dữ liệu viết một lần), `files` (tải lên, xoá, lấy địa chỉ và tải về ảnh), `session` (ai đang dùng), `accounts` (đăng nhập và quản lý người dùng) và `procedures` (thao tác ghi trọn vẹn trong một transaction: cập nhật đời, khôi phục sao lưu, nhập thêm, gộp hai thành viên; mỗi thao tác viết hai lần, plpgsql cho Supabase và TypeScript cho SQLite, và `connectors/contract/procedures.test.ts` so kết quả của hai bản).

Quy tắc: `repositories/` và `services/` không import `@supabase/*`, `connectors/cloud` hay `connectors/local`; ngoài `connectors/cloud/` không tệp nào import `@supabase/*`. `bun run lint` báo lỗi khi vi phạm. Mọi thứ chỉ bản web có (client Supabase, kiểm tra phiên đăng nhập, đăng nhập, duyệt tài khoản, quản lý người dùng, kiểm tra sức khoẻ) nằm trong `connectors/cloud/`; màn hình dùng `connector.session` và `connector.accounts` (`null` khi nguồn dữ liệu không có tài khoản).

Hai bản build từ một thư mục `app/`: `bun run build` cho web, `BUILD_TARGET=app bun run build` xuất file tĩnh vào `out/` cho app. Tệp `*.cloud.tsx` chỉ có ở web, `*.app.tsx` chỉ có ở app, tệp thường có ở cả hai; không để tệp thường cạnh biến thể của nó. Trang dùng chung không đọc cookie, không `async`, chữ hiển thị qua `<T k='…' />`, tiêu đề khai trong `lib/pageTitles.ts`.

Thêm mã mới: hàm thuần vào `core/`; truy vấn mới vào `repositories/`; quy tắc nghiệp vụ hoặc thao tác nhiều bước vào `services/`; màn hình vào `app/` và `components/`. Dữ liệu màn hình hiển thị: khai một resource trong `lib/data/resources.ts`, đọc bằng `useData`; ghi qua `useConnector()` thì danh sách tự tải lại, không gọi `router.refresh()` hay `revalidatePath`.
