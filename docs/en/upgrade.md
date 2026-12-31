# Upgrading

[English](upgrade.md) | [Tiếng Việt](../vi/nang-cap.md) · [← README](../../README.en.md)

## System upgrades in the Dashboard

Administrators can open **System upgrade** from the administration menu to check the source code version on GitHub and the database version, then run pending migrations. If the current source code is older than the latest GitHub version, the system requires the source code to be updated before migrations can run. Direct migration support requires `SUPABASE_DB_URL` on the server. Without it, `/dashboard/upgrade` still provides the SQL bundle from `/setup` for manual execution.

**Restoring data needs the migration `20261026000000_add_restore_backup.sql`.** From this version, restore (Dashboard → Data) runs in a single database transaction through the `restore_backup` function: if anything fails halfway, the current data is kept as it was. Existing self-hosted installs must run this migration (run the migrations on `/dashboard/upgrade`, or run the file from `docs/migrations/` in the Supabase SQL Editor). Until then, restore still works the old way (delete, then insert in chunks, without a transaction) and shows a reminder to upgrade the database. Restore files can be up to 25 MB; on Vercel, request bodies are limited to about 4.5 MB, so very large family trees (several thousand members or more) are best restored on a self-hosted install.

**Updating generations needs the migration `20261026120000_add_update_generations.sql`.** The "Apply" button on the Lineage page and the option to update descendants' generations when editing a member save all members with a single call to the database function `update_generations`, in one transaction: if one row fails (a member that was just deleted, or one you are not allowed to edit), no row is changed and the app reports the error. The function runs with the caller's rights (SECURITY INVOKER), so the Row Level Security of the `persons` table still applies. Until the migration is run, the app updates people one by one as before and shows a reminder to upgrade the database.

**Merging duplicates needs the migration `20261027120000_add_merge_persons.sql`.** The "People that may be duplicates" tool (Dashboard → Backup & restore) can merge two profiles into one through the database function `merge_persons`, in one transaction: the merged-away member's relationships are re-pointed to the kept one (duplicates and the relationship between the two profiles are removed), private details fill the kept profile's empty fields, empty columns (birth and death dates, generation, birth order, avatar) take the merged-away values, other names are remembered, notes are appended, and the merged-away profile is deleted. The app requires a preview of what will move, recommends downloading a backup first, and requires typing the deleted profile's name to confirm. If the kept profile would end up with more than 2 birth parents, 2 birth parents of the same gender, or one profile is an ancestor of the other (the tree would loop), the preview shows a warning that must be acknowledged before the name can be typed. A merge cannot be undone; if anything fails halfway, nothing is changed. Admins only. Until the migration is run, the merge button shows a reminder to upgrade the database.

**Yearly events need the migration `20261027180000_custom_events_recurrence.sql`.** It adds a `recurrence` column to `custom_events` (`none` = once, `yearly_solar` = every year on the solar day and month, `yearly_lunar` = every year on the lunar day and month of the event date, leap month kept like a death anniversary) with the default `none`: existing events stay as they are and no data is lost. It also updates `restore_backup` so a restore keeps each event's recurrence. The **System upgrade** page lists it automatically. Until it is run, one-off events can still be added and edited; choosing a yearly option shows a database error until you upgrade.

**Adding a file to the current tree needs the migration `20261030180000_add_append_import.sql`.** It only adds the `append_import` function (insert only, never deletes or updates a row); no table changes. The **System upgrade** page lists it automatically. Until it is run, "Add to the current tree" asks for the upgrade and adds nothing; restore (replace the whole tree) works as before.

**Burial places need the migration `20261028120000_add_burial_place.sql`.** It adds a nullable text column `burial_place` to `persons` to record where a member is buried. Like the dates of death it is public: every approved member can read it, and the Row Level Security is unchanged. It also updates `restore_backup` (a restore keeps the burial place; older backups without it restore it empty) and `merge_persons` (a merge fills the kept profile's empty burial place from the merged-away one). JSON backups (format v5) and CSV exports gain a `burial_place` column. The **System upgrade** page lists it automatically. Until it is run, the app works as before; burial places just cannot be stored yet.

**Locking an account revokes its approval link with the migration `20261031120000_revoke_approval_link_on_lock.sql`.** It only redefines the lock/unlock function (`set_user_active_status`): locking marks the account's unused approval request as used. No table changes and no data removed; backup and restore are unchanged. The **System upgrade** page lists it automatically.

**Locked accounts stop asking for approval, and approval is safe against a concurrent lock, with the migration `20261031180000_lock_blocks_approval.sql`.** It adds a nullable `locked_at` column to `profiles`: set when an administrator locks the account, cleared on unlock. Accounts already locked whose approval link was used or revoked are filled in; other inactive accounts stay "pending". It also redefines `set_user_active_status` (sets/clears `locked_at`) and adds `approve_user_request` (callable by the server's service role only) to approve in one transaction. No data removed; backup and restore are unchanged. The **System upgrade** page lists it automatically. An account locked before this migration without a used or revoked approval link (e.g. locked before the migration `20261031120000`) still counts as pending: lock it once more in **Manage users** to stop the emails.

**Member tags on photos need the migration `20261112120000_add_gallery_item_persons.sql`.** It adds the table `gallery_item_persons` (photo – member; deleting a photo or a member deletes its tags; read access like `gallery_items`, only admins/editors write) and updates the functions `restore_backup` and `merge_persons`. Additive, safe to run again, deletes no data. The **System upgrade** page lists this migration by itself. Until it runs, the gallery works as before, tags just cannot be set.

**The ancestral hall page and online incense need the migration `20261224120000_add_ancestral_halls.sql`.** It adds three tables (`ancestral_halls`, `hall_incense_offerings`, `hall_incense_prayers`) and the column `gallery_items.hall_id`. Additive, safe to run again, deletes no data. Until it runs, the app works as before; the Ancestral hall page says an upgrade is needed.

**Two rules are checked in the database itself by the migration `20261224180000_enforce_rules_in_database.sql`.** It adds two triggers: an incense offering is refused when the hall has incense turned off or while that member's incense at that hall is still burning (one hour), and the time it was lit is always the database's clock; a member who still has relationships cannot be deleted (before, only the app checked). Restoring a backup and merging profiles are not affected. It also adds the function `schema_version()`, which returns the name of the newest migration the database has, for signed-in accounts. Additive, safe to run again, changes no table and deletes no data. The **System upgrade** page lists it. Until it runs, the app works as before.

**Merging profiles keeps the ancestral halls right with the migration `20261227120000_merge_persons_keeps_hall_links.sql`.** It replaces the function `merge_persons`: a hall that names the merged profile as head of the family, caretaker or among the ancestors worshipped names the kept profile instead, once. It also updates `schema_version()`. No table or row changes, safe to run again. The **System upgrade** page lists it. Until it runs, merging works as before and a hall may keep the name of a merged profile without its link.

**The merit book needs the migration `20261227180000_add_hall_merit_book.sql`.** It adds two columns to `ancestral_halls` (`merit_enabled`, `merit_account`) and two tables: `hall_merit_entries` (the book every approved member reads, administrators write) and `hall_merit_private` (who gave an anonymous entry; administrators only). It replaces `merge_persons` so a merged profile's contributions follow the kept profile, and updates `schema_version()`. Additive, safe to run again, deletes no data. The **System upgrade** page lists it. Until it runs, the hall page works as before: the merit book is empty, entries cannot be recorded and the hall is saved without its account.

**The app connects to your family's site once the migration `20261228160000_schema_version_for_the_app.sql` has run.** It changes no table: it updates `schema_version()` and lets it be read before sign-in (it returns the name of the newest migration, nothing else), so the app can tell whether the site is recent enough. Safe to run again, deletes no data. The **System upgrade** page lists this migration by itself. Until it runs, the website works as before; the app refuses to connect and asks for the upgrade.

**Only an administrator can create username accounts once the migration `20261229180000_username_accounts_by_administrators.sql` has run.** It adds one rule on the accounts table: a sign-up, or a change of address, that ends in `@username.invalid` is refused unless an administrator makes it on the Users page. It also updates `schema_version()`. No table or row changes; existing accounts, username ones included, sign in as before; backup and restore are unchanged. Safe to run again. The **System upgrade** page lists this migration by itself.

**The family introduction and custom kinship terms need the migration `20261223120000_add_family_settings.sql`.** It adds the table `family_settings` (one row: the introduction and the custom terms; approved members read it, only admins edit it). Additive, safe to run again, deletes no data. The **System upgrade** page lists this migration by itself. Until it runs, the app works as before; the introduction and the terms just cannot be edited.

## Source code updates

When `/dashboard/upgrade` reports that the source code is outdated, update the **entire source tree** to the latest version. Do not only change the `version` number in `package.json` to bypass the warning, because migrations may require corresponding code changes.

**If deployed on Vercel** (all in the browser, no commands):

First download a backup from **Backup & Restore**. The steps below only change the source code, not your data or environment variables. Do not delete the project in Vercel or Supabase.

Open your repository on GitHub (Vercel → project → **Settings → Git** shows its name). If "forked from homielab/giapha-os" appears under the repository name, you already have a fork: only follow **For each new version**. If not, it is a separate copy made by the Deploy button and cannot fetch new versions by itself: follow **The first time** once.

The first time, move Vercel to a fork:

1. Sign in to GitHub, open the [fork page](https://github.com/homielab/giapha-os/fork), set a **Repository name** different from the repository you have, for example `giapha-os-new`, and click **Create fork**. The fork is public, but it only holds the source code, not your family data.
2. In Vercel, open the project → **Settings → Git**, click **Disconnect**, choose **GitHub**, then **Connect** the new fork. If the fork is not listed, give Vercel access to that repository on GitHub.
3. Open **Deployments**, click **Create Deployment**, enter `main` and confirm. Wait until the status is **Ready**.
4. Reopen `/dashboard/upgrade` and click **Check again**. Once the current version is not lower than the GitHub version, click **Apply changes** if migrations are pending.

For each new version:

1. Open your fork on GitHub and click **Sync fork → Update branch**. Vercel deploys the new version by itself.
2. When Vercel shows **Ready**, repeat step 4 above.

The migration list may include `schema.sql` and old files if you first installed the database by pasting the SQL. Running them again does not lose data.

If you changed the source code yourself, the new fork does not have those changes: copy them to the fork before you switch.

**If running locally or self-hosted:**

```bash
git fetch origin
git pull --ff-only origin main
bun install
bun run build
```

Restart the application with the command you use, such as `bun run start`. Once the source code is updated, an administrator can return to `/dashboard/upgrade` and run the database migrations. Back up the database before upgrading. If `SUPABASE_DB_URL` is not configured, use the SQL bundle at `/setup` as described above.
