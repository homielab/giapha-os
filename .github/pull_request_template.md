## What and why

<!-- What does this change and why? Link the issue: Closes #... -->

## Checklist

- [ ] `bun run lint`, `bun run format:check`, `bun run typecheck` and `bun run test` pass
- [ ] New logic has a test next to the file it covers
- [ ] New interface text exists in both `vi` and `en` (`lib/i18n/messages.ts`)
- [ ] Database changes are a new file in `docs/migrations/`, one in `connectors/local/migrations/`, and the same columns in `core/schema.ts`
- [ ] User-visible changes are in `CHANGELOG.md` under `## [Unreleased]`
- [ ] No secrets, keys or real family data in the diff
