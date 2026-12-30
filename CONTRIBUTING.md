# Contributing to Gia Phả OS / Đóng góp cho Gia Phả OS

Thank you for helping. Bug reports, ideas and pull requests are all welcome.
Cảm ơn bạn đã đóng góp: báo lỗi, đề xuất và pull request đều được hoan nghênh.

For a security problem, do **not** open a public issue: see [SECURITY.md](SECURITY.md).

## Before you start

- Search the [issues](https://github.com/homielab/giapha-os/issues) first. For a larger change, open an issue to discuss it before writing code.
- Use the issue forms for bugs and feature requests. Never paste real family data, keys or `.env` contents into an issue; use made-up names.

## Set up

You need [Bun](https://bun.sh/) and a Supabase project (see [docs/en/install.md](docs/en/install.md), "Run locally").

```bash
bun install
cp .env.example .env.local   # fill in your own Supabase values
bun run dev
```

## Architecture

The code is cut into layers (`core/`, `connectors/`, `repositories/`, `services/`, then `app/` and `components/`) with one dependency rule that `bun run lint` enforces. Read [docs/architecture.md](docs/architecture.md) before adding a query, a business rule or a pure function: it says where each goes.

## Checks

CI (`.github/workflows/test.yml`) runs these on every push to `main` and every pull request (changes to Markdown files only are skipped). Run them before you open one:

```bash
bun run lint          # bun lint (rules: eslint.config.mjs), no warnings allowed
bun run format:check  # bun fmt; `bun run format` fixes it
bun run typecheck     # tsc --noEmit
bun run test          # bun test --parallel (each file on its own)
```

- CI also builds the Docker image without pushing it, which runs `bun run build` with placeholder Supabase values; run `bun run build` yourself if you touch `next.config.ts` or the `Dockerfile`.
- The desktop and mobile app is built from the same `app/` folder as a static export: `BUILD_TARGET=app bun run build` writes `out/` (CI does not run it). Run it when you touch a file under `app/`, a layout, `next.config.ts` or `lib/i18n/`: it fails when a shared page uses something only a server has. To look at it, serve the folder with a static file server that maps `/dashboard` to `dashboard.html`, for example `bunx serve out`; it opens on an empty family tree kept in memory. Which file belongs to which build: [docs/architecture.md](docs/architecture.md), "Two builds".
- The desktop app is `src-tauri/` (Tauri 2, needs [Rust](https://rustup.rs)): `bun run tauri dev` runs it, `bun run tauri build` builds it. When you touch `src-tauri/`, `connectors/local/` or a migration, also run the contract through the app's own commands: `cargo build --manifest-path src-tauri/Cargo.toml --example bridge`, then `SHELL_BRIDGE=src-tauri/target/debug/examples/bridge bun test connectors/contract/shell.test.ts` (see "Desktop shell" in [docs/architecture.md](docs/architecture.md)). How it is released: [docs/desktop-release.md](docs/desktop-release.md).
- Put a test next to the file it covers (`core/backup/csv.ts` → `core/backup/csv.test.ts`).
- Repositories and services are tested on a real SQLite database: `openSqlite()` in `connectors/testing/sqlite.ts` (see `services/members/save.test.ts`). Assert what is stored afterwards, not which calls were made. Code in `connectors/cloud/` is tested with the fake client `connectors/cloud/testing/fakeSupabase.ts` (it returns `{ data, error }` per call). Server actions (`app/actions/`) are tested by mocking `@/connectors/cloud/serverSession`, `@/lib/i18n/server` and `next/cache` with `mock.module` (see `utils/migrationActions.test.ts`; a route under `app/api/` the same way, see `app/api/account/pending/route.test.ts`). `mock.module` applies across test files, so a mock of `serverSession` must provide every export.
- Pages that only show numbers (such as `/dashboard/stats`) compute them on the server and `select` only the columns they need (see `STATS_PERSON_COLUMNS` in `utils/familyStats.ts`), never the whole `persons` table.
- Database changes are written twice, because the web version runs on Postgres and the app on SQLite:
  1. Postgres: a new file `docs/migrations/<timestamp>_<name>.sql`; the setup and upgrade pages pick it up.
  2. SQLite: a new file `connectors/local/migrations/<number>_<name>.ts`, appended to the list in `connectors/local/migrations/index.ts`. Never edit a migration that was released.
  3. The same tables and columns in `core/schema.ts`.

  `connectors/contract/schemaParity.test.ts` builds both databases and fails, naming the table and column, when the three disagree. A table only the web version has (accounts) goes in its `CLOUD_ONLY` list.

- UI changes follow [DESIGN.md](DESIGN.md): use its tokens, don't invent new ones.

## Languages (i18n)

The interface is Vietnamese and English. Every user-visible string lives in `lib/i18n/messages.ts` and must exist in both `vi` and `en` (`lib/i18n/messages.test.ts` checks that the keys match). Don't hard-code text in components.

Client components read strings through `useI18n()`: the web's root layout passes only the current language's dictionary to `I18nProvider` (the app build bundles both and picks one on the device), so import from `lib/i18n/messages.ts` with `import type` only in client code (values such as `locales` come from `lib/i18n/locales.ts`). Placeholders like `{name}` are filled by `interpolate()` in `lib/i18n/interpolate.ts`. For a text with a number, pass `{ count }`: when the language's plural rule (`Intl.PluralRules`) says `one` (English 1), `t` uses the `<key>_one` string if it exists, e.g. `eventCount_one: '{count} event'` next to `eventCount: '{count} events'`. Add the `_one` key to `vi` too, with the same text as the base key. `app/global-error.tsx` cannot get the dictionary from the layout and uses `lib/i18n/globalErrorMessages.ts`, which `messages.ts` includes.

## Commits and pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org): `<type>(<scope>): <summary>`, for example `fix(kinship): handle a missing parent`. Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.
- Keep a pull request focused on one change and fill in the pull request template.
- Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) when users will notice the change.

## Tiếng Việt (tóm tắt)

- Cài đặt: `bun install`, tạo `.env.local` từ `.env.example`, chạy `bun run dev`.
- Trước khi gửi pull request chạy: `bun run lint`, `bun run format:check`, `bun run typecheck`, `bun run test` (giống CI).
- Kiến trúc: mã chia tầng `core/`, `connectors/`, `repositories/`, `services/`; `bun run lint` kiểm chiều phụ thuộc. Đọc [docs/architecture.md](docs/architecture.md) trước khi thêm truy vấn, quy tắc nghiệp vụ hoặc hàm thuần.
- Thay đổi database phải viết ở cả ba nơi: migration Postgres (`docs/migrations/`), migration SQLite (`connectors/local/migrations/`) và `core/schema.ts`; test `connectors/contract/schemaParity.test.ts` báo bảng và cột bị lệch.
- App máy tính, điện thoại build từ cùng thư mục `app/`: `BUILD_TARGET=app bun run build` xuất `out/`; chạy khi sửa tệp trong `app/`, `next.config.ts` hoặc `lib/i18n/` (xem "Two builds" trong [docs/architecture.md](docs/architecture.md)).
- App máy tính nằm ở `src-tauri/` (Tauri 2, cần [Rust](https://rustup.rs)): `bun run tauri dev` để chạy, `bun run tauri build` để build. Khi sửa `src-tauri/`, `connectors/local/` hoặc migration, chạy thêm bộ kiểm tra hợp đồng qua lệnh của app: `cargo build --manifest-path src-tauri/Cargo.toml --example bridge`, rồi `SHELL_BRIDGE=src-tauri/target/debug/examples/bridge bun test connectors/contract/shell.test.ts`. Cách phát hành: [docs/desktop-release.md](docs/desktop-release.md).
- Chuỗi giao diện thêm vào `lib/i18n/messages.ts` cho cả `vi` và `en`.
- Commit theo Conventional Commits; thay đổi người dùng thấy được ghi vào `CHANGELOG.md`, mục `## [Unreleased]`.
- Lỗi bảo mật: báo riêng theo [SECURITY.md](SECURITY.md), không mở issue công khai.
