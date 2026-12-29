# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.14.0] - 2026-12-29

### Added

- Desktop app for Windows and Mac: your family tree and its photos live in a file on your own computer, with no account and no server. It reminds you to back up after a week of changes, and tells you when a new version is out so you can update it in one click.
- On phones a bar at the bottom of the screen takes you to Home, the family tree, Events, Search and the rest of the menu in one tap.
- A guest account for relatives who only want to look: the administrator turns it on with a password on the Users page and shares it; guests sign in as `khach`, see what members see and cannot change anything. Turning it off stops it at once.
- Relatives without an email can have an account: the administrator creates it with a username (for example `bactu`) on the Users page, and they sign in with that username on the website and in the app. A mistyped email or username is pointed out right under the field.
- Text is larger and easier to read on every page, and a new Text size choice in the menu and on the login page makes it larger still (Medium, Large, Extra large). The device remembers your choice.
- An eye button in the password fields shows what you typed, so a mistyped password is easy to spot.
- The sample family now has a story of its own and a gallery of eight photos with tagged members, so the demo shows what a finished site looks like.
- Desktop app for Windows and Mac: your family tree and its photos live in a file on your own computer, with no account and no server. It reminds you to back up after a week of changes, and tells you when a new version is out so you can update it in one click. If you got it from the Microsoft Store, uninstalling it leaves your family trees on the computer.
- Desktop app: a start screen explains the two ways to keep a family tree (on this device, or connected to your family's own website), compares them and states what the app does with your data. "My family trees" keeps several trees on one computer: add, switch, or delete one after a confirmation that offers a backup first. The promise is written in full in `PRIVACY.md`.
- Desktop app: connect to your family's website. Type its address, check the family name the app shows, then sign in with your usual email and password; you get the same rights as on the web. The app says so when the website needs an upgrade first. Needs the migration `20261228160000_schema_version_for_the_app.sql`.

### Changed

- The home page, the About page and the "Use the app" page link to the downloads for Windows and Mac. The Windows installer is not signed, so Windows shows a warning when you open it: choose "More info", then "Run anyway".

### Fixed

- Tree, mind map and bubble map export: the first PNG or PDF saved in Safari, on an iPhone or iPad, or in the Mac app no longer comes out without the profile photos.
- Home page: each feature has its own larger two-colour picture (a tree of people, a hand scroll, the ancestral hall's roof, a thread-bound book…), so the cards are easy to tell apart at a glance.
- The family book prints as a real book on A4: the cover alone on the first page, each part and generation on a new page, a wider inner margin for binding, and in Chrome and Edge the title at the top and the page number at the foot of every page. It ends with an index of names from A to Z with each person's number in the book.
- The family book now looks and reads like a book: a title page, the family introduction as the preface, contents, a chapter for each generation, and every person told in sentences instead of labels and icons.
- The home page puts the family tree first as one large card that opens the tree itself; the other features sit in a tidy grid below, two a row on phones, with plainer descriptions.
- Forms of address: choose "I am" and "The other person" and the answer reads as one sentence right below; the device remembers who you are, and the guide and tables sit under "Learn more".
- Events are listed month by month, death anniversaries and family events stand out from birthdays, and "Add to calendar" is one button that opens the reminder choice.
- The member form is much shorter: name, gender and birth date come first, rarely used fields open when you need them, and Save stays at the bottom of the screen.
- The footer is one quiet line, and the tree, mind map and bubble views now use the whole window; the note about missing content sits on the family introduction and at the end of the family book.
- On phones the header shows the family's short name beside the logo, so every page says whose family tree it is; in the app connected to your family's website, it is your family's name.
- Cards, boxes and borders stand apart from the page in both themes: near-white cards on a paler page in the light theme, lighter cards on a near-black page in the dark theme (Vietnam UI 0.12.0). The share image uses the same colours.
- Colours are calmer and easier to read: the names of deceased members are no longer faded on the tree and the mind map (their photo turns grey and the years show under the name), red is kept for buttons, links and the chosen item, and the member page and form have fewer grey boxes.
- The front page of a family's site now shows only the family's name, a short sentence and the Log in button. What the software does and how to get the app is on the About page.
- Data page: after a restore or an added file, "Export one branch only" lists the new people right away, and the button that drops the chosen branch is now called "Clear the branch".
- After importing a GEDCOM file from another program, the message points to Lineage order, where generations and in-law marks are filled in with a preview first.
- The demo site's front page shows the sample family's tree, says in plain words what the software does, and has one button to try the demo and one to install it for your family.
- Family tree: it opens sized to your screen, with the names still readable. A new button fits it again, and another shows the tree full screen without losing your place.
- Family book: husband and wife now share one entry with their children listed once, and every entry has a number like 2.1, so relatives are easy to find.
- Home page: today's date is a small calendar leaf, and the card stays short when no events are coming up, so everything else is closer at hand.
- Member list: easier to read, with couples on one card, small headings for each family, and many more people on one screen.
- Member list on phones: search, filter and add now share one row, and the four views show their names.
- Backup & restore page: one short line per tool, one main button for the full backup with photos, and everything else a press away. Choosing a single branch now says clearly that it is not a full backup.
- Login page: tidier, with one clear Log in button, no notice about sign-in methods your site doesn't use, error messages you can select and copy, and a clear message when a Google or Facebook sign-in or an emailed link did not go through.
- A member's page on phones: the buttons fit on one row, with Print and Delete tucked into a "⋯" menu, away from a hurried thumb. The cover is shorter, a living member's age sits with the birth date, and the generation reads “Generation 3”.
- Statistics opens with four numbers (members, generations, living, average lifespan), then compares men and women, married or not, in-laws and first children in bars with the count and percent written out. The longest-lived and the oldest living member show their photo.
- Lineage order: numbering a family again by birth date is now a choice of its own, off until you turn it on.
- Lineage order says in one line what it does and has one "Preview changes" button; how it works is under "Details", in plain words.
- A member's Family section is calmer: the add and delete buttons appear only after you press "Edit relationships", so nothing gets deleted by a stray tap.

### Fixed

- Security improvements for accounts. Needs the migration `20261229180000_username_accounts_by_administrators.sql`.
- The menu shows your account and Sign out again, and administrators get back the links to Users, Upgrade and the "Use the app" page.
- Lineage order: in a family tree imported from another app, the first couple is no longer left as two family-line members; the wife is marked as married in, so the family book shows them as one entry.
- Lineage order: a first-generation husband you entered as married in, with his wife as the family line, stays that way when he has another wife.
- Lineage order keeps the birth orders you entered by hand. It fills in only the missing ones, and lists the people it needs you to number.
- Sample family: loading it again works after a sample photo's image was replaced, and the sample photo comes back.
- Family tree on phones: the years under a husband and his wife no longer run into each other.
- Members: the search box keeps its width when the text size is Large, and a tick box next to the Save bar of the member form takes your first click.
- Clearer wording: forms of address between two people with no specific term, "Save 1 change" on the generation order page, and "Deceased" on the mind map when the year is not known.

## [2.13.0] - 2026-12-28

### Added

- The home page and the About page explain the two ways to use Gia Phả OS, the app and the web, with the comparison, the promise about your data and the platforms of the app (all coming soon). The dashboard has a new "Use the app" page with this family tree's address as text and as a QR code; the code holds the address only, never an account. The coming app checks the database version with the migration `20261228160000_schema_version_for_the_app.sql`.
- Ancestral hall page (Nhà thờ họ): a picture of the altar drawn from the family's own data (the board, the couplet in Hán Nôm or Vietnamese, up to five tablets) whose parts open their details, with the introduction, building milestones, the ancestors worshipped (linked to their profiles), yearly ceremonies and photos below. Administrators edit it; every approved member reads it. Needs the migration `20261224120000_add_ancestral_halls.sql`.
- Online incense: a member offers incense in their name, with an optional prayer only they can read. The sticks burn for an hour with smoke everyone visiting the hall sees, and the offering book lists who came, day by day. An administrator can turn it off. The smoke stops when the picture is off screen, and is a still image for people who ask their device for less motion.
- The altar follows the calendar: peach blossom and bánh chưng from 23 Chạp to the 15th of Giêng, a feast tray on a ceremony day, and a glowing tablet on that ancestor's death anniversary. On such a day the dashboard links to the hall.
- The hall's yearly ceremonies appear on the Events page, the dashboard and in the calendar file (.ics).
- Gallery: a photo can be marked as a photo of the ancestral hall.
- Several ancestral halls (main hall, branch halls, family shrine): an administrator adds halls, sets their order and can delete one (its offering book and prayers go with it, its photos stay in the gallery). With more than one hall the page lets visitors pick, each hall has its own link, and incense, the offering book, ceremonies and photos are per hall.
- Merit book (sổ công đức) for each ancestral hall: an administrator records contributions (who, amount, day, purpose, optionally anonymous), members read them by year with totals, and the hall can show a VietQR code and the receiving account to copy. A record only: the app never talks to a bank, and the code is drawn on the device. JSON and Zip backups (version 9) include the book and the account. Needs the migration `20261227180000_add_hall_merit_book.sql`.
- Full backup with photos: one Zip holds the whole tree, every profile photo and the gallery, and restoring it brings the photos back too, even on a new install.

### Changed

- A member who still has relationships can no longer be deleted by any route, and incense is limited to one offering per member an hour at a hall even when two requests arrive together. Needs the migration `20261224180000_enforce_rules_in_database.sql`.
- Restoring a backup on Vercel is no longer limited to 4.5 MB of data.
- The dashboard, the members list and tree, a member's page and forms, the lineage tools, the family book, the statistics, the kinship page, the gallery, the ancestral hall, the family introduction and the users page now load their data in the browser, so they show a short loading state first. A member's page moved to `/dashboard/members/detail?id=…` and the edit form to `/dashboard/members/edit?id=…`; old links and bookmarks are redirected.
- Users page: a new account appears in the list right after it is created, without the page reloading.
- JSON backups (version 8) now include the ancestral hall, the family introduction and the family's own kinship terms. Incense offerings are not part of a backup.
- Merging two profiles updates the ancestral halls: a hall naming the merged profile (head of the family, caretaker, an ancestor worshipped) names the kept one, once. Needs the migration `20261227120000_merge_persons_keeps_hall_links.sql`.
- Family tree: a large tree with every branch open (thousands of people) zooms and scrolls smoothly; people off screen are no longer drawn until they come into view.
- Tree export: a very large tree with every branch open now exports to a multi-page A4/A3 PDF, showing the page it is on, and you can cancel. When it cannot fit one image or one page, the app says so and offers the multi-page PDF.
- Gallery and ancestral hall: the member pickers (the gallery filter, tagging people in a photo, the merit book, the hall's edit form) show each member's photo, so people with the same name are easier to tell apart.
- Internal (for forks): files moved, no behaviour change. The shared types are in `core/types.ts` (was `types/index.ts`; import `@/core/types`). Pure logic left `utils/` for `core/kinship/`, `core/lunar/` (`lunar-vn.ts` is now `lunarVn.ts`), `core/gedcom/`, `core/tree/`, `core/members/`, `core/gallery/`, `core/backup/` and `core/uuid.ts`. The components at the root of `components/` are grouped by area (`tree/`, `member/`, `gallery/`, `data/`, `stats/`, `family/`, `home/`, `layout/`…), the member page components moved from `context/` to `components/member/`, and `components/ui/empty-state.tsx`, `theme-toggle.tsx` and `lotus-paths.ts` are `EmptyState.tsx`, `ThemeToggle.tsx` and `lotusPaths.ts`. `git log --follow <file>` shows a moved file's history.

### Fixed

- Tree, mind map and bubble map: the export menu stays inside the screen.
- Family tree: zooming with Ctrl/⌘ and the mouse wheel keeps the person under the pointer in place, also when the whole page scrolls.
- Printing a member's page no longer cuts off the zodiac sign next to the birth date.

## [2.12.1] - 2026-12-28

### Fixed

- Editing a member who has contact details (phone, job, address) no longer stops with "someone else has just changed this person" when nobody did.
- A family tree exported to PDF in the dark theme shows the names clearly again.

## [2.12.0] - 2026-12-23

### Added

- "About our family" page: the administrator writes an introduction to the family (origins, history, traditions); every approved member can read it, and it opens the family book on screen and in print. Needs the migration `20261223120000_add_family_settings.sql`.
- Kinship page: the administrator can replace default terms with the ones used in the family's region (for example "Bố" with "Ba"). Needs the same migration.

### Changed

- Full lunar dates on the member page and in the family book are written in words with the Can Chi year, for example "27 tháng Chạp năm Kỷ Hợi (2019)". The family book now shows the lunar year of death too.

## [2.11.0] - 2026-12-23

### Added

- The dashboard has a card for the family book (Phả ký).
- Search (Ctrl/⌘ + K): members you opened recently, shortcuts to every page, the matched letters marked, and each person's generation and years. On wide screens the header shows a search box instead of an icon.
- Motion: screens fade in, dashboard cards and people in the family book rise into place, and the search opens and closes smoothly. Nothing moves for people who ask their device for less motion.

### Changed

- The family book is easier to read: a contents list that stays in view and marks the generation you are reading, one card per generation, parents and spouses that link to their own entry like children do, and names that open the member's page. It prints on a plain white page.
- The language switch no longer has an icon beside it.

## [2.10.0] - 2026-12-23

### Changed

- Cards, tables, view and filter buttons, tree toolbars, menus, member pickers, dialogs, loading placeholders and empty screens now use the Vietnam UI 0.9.0 components, so they look the same on every screen.
- Statistics cards show the number large. The title and close button of the event and photo forms stay in place while the form scrolls.

## [2.9.1] - 2026-12-21

### Fixed

- Dark theme: fills inside cards (family groups, descendants, contact details, event chips, neutral labels, locked fields) are a soft tint instead of near-black wells, and names and small headings use the sans font, so the dark theme is easier to read.
- Phones: the dashboard header shows the logo, search and account menu only; language and theme moved into the account menu. The user list shows one card per user instead of a table cut off at the side, and the data cards give their text the full width.
- Member details: the note next to an in-law (for example "daughter-in-law, wife of …") is plain grey text instead of red italics.

## [2.9.0] - 2026-12-21

### Changed

- New look built on [Vietnam UI](https://vui.homielab.com): celadon light theme (Men ngọc) and black lacquer dark theme (Sơn mài), Be Vietnam Pro and Alegreya fonts, and the same buttons, fields, messages and labels on every screen. Women are shown in lotus pink and men in indigo; generations are marked with a red seal.
- A theme button next to the language switch picks light or dark; until you choose, the app follows your device.
- Image export keeps the theme on screen; PDF export always prints in the light theme.
- The landing page shows a large lotus instead of colour blobs; the footer credits Vietnam UI.

## [2.8.0] - 2026-11-22

### Added

- `/api/health` reports whether the app reaches its database (200 or 503, no data shown). On Vercel a daily cron calls it, so a Supabase Free project is no longer paused after a week without visits; self-hosted installs can call it from cron or an uptime monitor (see the install guide).

## [2.7.0] - 2026-11-22

### Added

- The member dialog and page show placeholders in the shape of the member view while the member, their family and descendants load, so nothing jumps when the data arrives.
- The bubble map fits the whole family on screen once its layout settles (unless you already moved it); "Fit to screen" brings it back.

### Changed

- The member dialog opens with one short fade at a fixed height instead of a chain of animations, and no longer stretches as it loads; the content no longer blurs the page behind it.
- Dashboard: one amber accent for every feature card, compact cards, a distinct icon for "Lineage order", a plain "Administrator" heading and no move or zoom effects on hover.
- Events say what they are ("…'s birthday", "Death anniversary of …"), and the selected filter and the "Today" badge are easier to read.
- Bubble map: the zoom and export controls sit in the toolbar row like the tree and mind map, and names are 14px.
- Family tree: every spouse is marked with a ring (the "+" before a second spouse looked like an add button). Mind map: the expand buttons are easier to tap.
- Gallery: year headings are smaller than the page title, photo cards are plain without hover zoom, and the member filter has a person icon.

### Fixed

- The timeline dots of the gallery were beside the line instead of on it.

## [2.6.0] - 2026-11-22

### Added

- One-click install on Vercel: the Deploy button creates a free Supabase database and fills in every setting; only the family tree's name is asked. The app also reads the Supabase settings under the names the Vercel integration uses.
- The `/setup` page installs the database with one button when a database connection is configured; copying the SQL into the Supabase editor remains as a fallback. It only ever runs into a database that has no tables yet.

### Changed

- Hints, counts, labels and placeholders that used a very light grey are darker, and every remaining 12px text is 14px, so they are easier to read.

### Fixed

- Signing in with a password no longer shows "An unexpected response was received from the server", and the email asking an administrator to approve a new account is sent again after a password sign-in or sign-up.
- The header search button (and Ctrl/⌘ + K) opens the search box again instead of closing it at once; other dialogs had the same fault in development.
- Members whose id is not a standard versioned UUID, such as those of the demo data, open from search and links instead of showing "Page not found".

## [2.5.1] - 2026-11-15

### Changed

- The README is short; installation, accounts, upgrade, feature and GEDCOM guides moved to `docs/vi/` and `docs/en/`. Links in the app point to the new guides.
- Expanding or collapsing a branch on the family tree is faster on large trees: only that branch re-renders, the +/- button stays under the pointer instead of jumping, and the opened branch fades in.
- Dialogs are native browser modal dialogs: the page behind cannot be clicked or tabbed to, Esc and the phone's back gesture close them (a form with unsaved changes still asks first), and focus goes back to the button that opened them.

### Fixed

- Closing the member details dialog no longer lets the page scroll under another dialog that is still open.
- Gallery photos open from a real button, so screen readers announce them as buttons and the photo title stays a heading.

## [2.5.0] - 2026-11-15

### Added

- Tag family members in gallery photos, filter the gallery by member and see a member's photos on their page.
- The bubble map can be saved as an image or PDF (editors), with the whole map in the file, not only the visible part.
- Data check lists children with only one parent recorded whose parent has a spouse, naming the spouses as the possible missing parent (a hint only; nothing is linked).
- Calendar export (.ics) adds a reminder at 8 AM 1, 3 or 7 days before each event (default 1 day, "No reminder" to turn off); the choice is remembered in the browser.
- Import can add a file to the current tree instead of replacing it: choose "Add to the current tree" after picking a JSON backup, GEDCOM or CSV ZIP (e.g. a relative's branch). Members and events get new ids and are inserted in one transaction without touching existing data; photos are not imported. A "Scan for duplicates now" button then helps merge people who are in both. Needs the migration `20261030180000_add_append_import.sql`.
- Data check and the add-relationship form now flag a marriage between a parent and child, between siblings (sharing a biological parent), or with someone who died before the other was born; the form asks before saving it.
- Kinship finder: spouses of grandparents' siblings and of parents' cousins get their own terms ("Bà Mợ", "Ông Dượng", "Ông Bác" / "Bà Bác", "Mợ họ", "Dượng họ", "Bác gái họ") instead of "Wife of Ông Cậu"; grandchildren and great-grandchildren of a grandparent's sibling are "Cháu", no longer "Chắt" / "Chít".
- Kinship finder: children of two remarried parents (no parent in common) are now "Anh kế" / "Chị kế" / "Em kế" by birth year, and two wives of one husband (or two husbands of one wife) get a description naming that spouse, instead of "Unknown".
- The calendar file (.ics) now holds death anniversaries and lunar events for this year and the next four instead of two; the file name, each event's description and a caption under the export button say until which year it reminds.
- Kinship finder: the parents of a married couple are now "Ông thông gia" / "Bà thông gia" (sui gia) to each other, with the path through their children, instead of "Unknown".
- The gallery photo viewer has Previous/Next buttons, Left/Right arrow keys and an "Image 3 of 12" counter, following the order on screen; deleting a photo moves on to the next one.
- Data check now lists three mistakes common after a GEDCOM/CSV import: people with no parent, spouse or child at all, a biological child whose generation is not the parent's plus one (in-laws and adopted children skipped), and children of one father or mother who share a birth order or whose birth order runs against their known birth dates.
- The member list search finds people by birth or death year (e.g. `1950`); every name word must match the full name or the other names, so `an binh` no longer matches An whose other name is Bình.
- The statistics page has a Lifespan card: average lifespan, the longest-lived person and the oldest living member (linked to their profiles), and average lifespan by birth decade. Only people with both a birth and a death year are counted, and the card says how many.
- A "View on tree" button on the member page and in the member details dialog, for every role, opens the family tree with that person as the root, so a branch can be seen without going back to the list and picking the root by hand.
- Upcoming event cards on the dashboard are now links: a birthday or death anniversary opens that person's profile, a custom event opens the events page. They can be reached and opened with the keyboard.
- Data check now lists people older than 120: living with no date of death at all (common in old GEDCOM/CSV trees, where they still got a birthday every year and counted as living) or with more than 120 years between birth and death year.
- Data check now lists people who have a date of death (solar or lunar) but are not marked deceased, which a CSV/JSON restore can leave behind: such a person had no death anniversary and counted as living in the statistics.
- Data check now also lists a father who died more than 10 months before the child's birth (more than a year when a month or day is missing), a common entry mistake after a GEDCOM/CSV import, like the mother rule the member form already had; adopted children are skipped.
- Data check now lists parent–child loops (someone who ends up as their own ancestor, common after a GEDCOM/CSV import), naming each person on the loop with a link to their profile, and people with a marriage or parent–child link to themselves.
- GEDCOM import keeps the place of birth (`BIRT`/`PLAC`), the place of death (`DEAT`/`PLAC`) and occupations (`OCCU`) from Gramps, MyHeritage and other programs as "Nơi sinh: …", "Nơi mất: …" and "Nghề nghiệp: …" lines at the end of the person's note, instead of dropping them. Exporting and importing again does not repeat the lines.
- GEDCOM import keeps cited sources: a `SOUR @S1@` citation of a person or a family becomes a "Nguồn: <title>" line in the person's or marriage's note. The restore confirmation now warns how many source/repository records the file has and how many note pointers lead to notes missing from the file, instead of dropping them silently.
- The burial place can be entered for a deceased member (under the dates of death in the member form) and shows on the member page, the printed profile and the family book ("An táng tại …"). GEDCOM export writes it as `BURI`/`PLAC` and import reads it back.
- Members can store a burial place ("Nơi an táng"), public like the dates of death, so the family knows where to go for tomb sweeping. JSON (now format v5) and CSV backups carry it, older backups restore it empty, and merging duplicates fills an empty burial place from the merged-away profile. Existing installs need the new `add_burial_place` migration (Dashboard → Upgrade).
- Custom events can repeat every year: a "Repeats" choice in the event dialog offers once, every year on the solar date, or every year on the lunar date (like a death anniversary, leap month kept), so clan meetings or tomb sweeping no longer need to be entered again each year. Backups (JSON/CSV) and the .ics export carry the choice; existing installs need the new `custom_events_recurrence` migration (Dashboard → Upgrade), existing events stay one-off.
- GEDCOM import now reads files saved as UTF-16 or UTF-8 with a BOM and legacy ANSI (windows-1252) files from Family Tree Maker, Legacy and similar programs, using the header's `CHAR` line. ANSEL files and files with unreadable characters show a warning in the restore confirmation before anything is replaced.
- GEDCOM export now writes generation, birth order and the in-law flag as custom `_GEN`, `_ORDER` and `_INLAW` tags (only when set) and import reads them back, so moving a tree between two installs no longer loses the order of children or the in-law flag. Other programs ignore the tags; files without them import as before.
- Members list: the filter now also offers "Living", "Missing birth year" and one "Generation N" entry per generation in the data, next to the existing ones. Changing the filter returns to the first batch.
- SEO: the home page carries `WebSite` and the about page `SoftwareApplication` structured data (JSON-LD) so search engines recognise the app as open source family-tree software. Site-level only: no member data, and none on dashboard pages.
- Contributor and security docs: `CONTRIBUTING.md`, `SECURITY.md` (private vulnerability reporting, never share the service-role key), bug and feature issue forms and a pull request template, linked from both READMEs.
- Dashboard → Lineage: a "Family book" renders the whole tree as a printable book, generation by generation. A cover shows the most common surname, the print date and a table of contents; each generation starts on its own page and numbers its members. Every member lists other names, solar birth and death dates, the lunar death date, parents, spouses (in-law marked), children in birth order with links to their entries and the note; members without a generation get their own section at the end. Printing is black on white without the app header or footer, like the member profile.
- Dashboard → Backup & Restore: a "Data check" tool scans the whole tree for impossible dates and repeated links, common in GEDCOM/CSV imports: death before birth, a child born after the mother died, a parent less than 12 or more than 70 years older than the child (adopted children skipped), birth or death dates in the future, and repeated marriage or parent–child links. Findings are grouped by kind with a link to each profile, including a "Missing info" group (no birth year, deceased but no death year, gender unknown) to know what to ask the elders; view only, nothing is changed. Admins only; no migration.
- Dashboard → Backup & Restore: the "Possible duplicates" tool can merge two duplicate profiles into one. A dialog picks the keeper, previews everything that moves over (relationships re-pointed or removed as duplicates, private details and empty fields filled from the merged-away profile, other names remembered, notes appended), recommends downloading a backup first, and merges in one database transaction after typing the deleted profile's name — nothing is left half-merged when an error occurs. When the kept profile already has its own photo, the merged-away profile's photo file is deleted too, so no unused private photo stays in storage. Needs the new `merge_persons` migration on existing installs (Dashboard → Upgrade); admins only.
- Dashboard → Backup & Restore: a "Possible duplicates" tool scans the whole tree, including data imported from GEDCOM or CSV, and lists members who may be the same person (same name ignoring accents plus the same birth year, or the same name and a shared parent) with a link to each profile. View only; nothing is changed.
- Docker: the image has a `HEALTHCHECK` on the `/login` page, so `docker ps` shows `healthy`/`unhealthy`. The English README now also documents the `update_generations` migration.
- Member page: a "Print profile" button prints the profile on A4 without the header, footer and edit buttons, in black on white, with the photo, the full note and the family list; the page title is the name with birth and death years.
- Dashboard: a search button in the header (also Ctrl/⌘ + K on any dashboard page) finds a member by name without accents ("nguyen van" finds "Nguyễn Văn …"), shows birth/death years to tell namesakes apart, and Enter opens the profile. The list loads only when the search is first opened.
- Member form: a "Leap month" checkbox next to the lunar death date, shown when that lunar year has the typed leap month (e.g. 2023 month 2, 2025 month 6), so a death date in a leap month can be entered from the lunar date alone.
- Keyboard access to the tree views: in the Bubble view every family can be reached with Tab (read out with the names and birth years) and selected with Enter or Space; on the Tree, `+`/`-` zoom around the centre, `0` resets and the arrow keys scroll by 40 px. Both canvases announce how to use them.
- Events page: an "Add to calendar (.ics)" button downloads birthdays (repeating yearly), death anniversaries for this and next year (lunar dates, same solar dates as the page) and custom events, ready to import into Google or Apple Calendar for reminders. The README feature lists (Vietnamese and English) now cover the bubble view, A4/A3 PDF, pinch zoom, duplicate checks, custom events, the lunar recompute tool and the English interface.
- Members list view: shows the first 60 members and a "Show 60 more" button instead of rendering everyone at once; a new search, filter or sort starts again from the first 60. Tree, mind map and bubble views are unchanged.
- Restore: the file is read as soon as you choose it. A broken or invalid file shows its error right away, and the confirmation now says how many members, relationships and events the file holds (and its export date), with a "Download the current backup first" button before anything is deleted.
- A translated (Vietnamese/English) "page not found" page, for example for a wrong member link, and a fallback error page; every dashboard page now has its own browser tab title (the member's name on a member page).
- GEDCOM export writes other names (`NAME` with `TYPE aka`) and the lunar death date as a custom `_LUNAR` tag under `DEAT`; import reads them back, so an export followed by an import keeps both.
- Export: besides the single-page PDF, the menu now offers multi-page A4 and A3 landscape PDFs. The tree is cut into sheets with a 10 mm overlap for gluing and a "row,column / rows x columns" label on every page; the last choice is remembered.
- Family tree: pinch with two fingers on a phone or tablet to zoom around the fingers; one finger still scrolls. Mouse and Ctrl/⌘ + scroll behave as before.
- Member form: a new member with the same name (ignoring accents) and birth year as an existing one now asks "Create another one anyway?" and lists the matches. A mother who died before the child's birth is refused, and a father who died more than 10 months before it (a year when the month or day is unknown) asks for confirmation, when adding a parent link and when editing birth or death dates; adopted children are not checked.
- Adding a relationship: typing a name without accents ("nguyen van duc") now finds "Nguyễn Văn Đức". The member list loads once when the form opens and is filtered in the browser, showing up to 20 matches (names starting with what you typed first); a failed load now shows an error. The English README also covers GEDCOM, the photo gallery and the lunar death date recompute tool.
- Unit tests for the member relationship loader, avatar URL signing and the pending-user approval email.
- Unit tests for the server actions in `app/actions/` (backup export/restore, data check, duplicate scan, lunar recompute, merge, migrations, member delete): every admin action refuses a non-admin before touching the database, and the restore, merge, migration and delete error paths are covered.
- Unit tests (`bun run test`) for GEDCOM and CSV import/export, kinship terms, tree helpers, the lunar calendar and upcoming events; also for generation, in-law and birth-order computation, member sorting and family stats.
- Search and share metadata for the public pages (home, about, login) in Vietnamese and English: page titles, descriptions, Open Graph and Twitter cards with a 1200×630 share image (`public/og-image.png`), plus `robots.txt` (keeps `/dashboard`, `/api`, `/setup` out of search engines) and `sitemap.xml`. Links use `APP_URL`, or the Vercel production domain.
- GitHub Actions workflow running lint, format check, type-check (`bun run typecheck`) and unit tests on every push and pull request.
- The gallery shows 24 images per page with previous/next links (`?page=`), so galleries with more than 1,000 images are no longer cut off silently; a page past the end shows the last page.
- Admin tool "Recompute lunar death dates" on Dashboard → Backup & restore: lists the members whose saved lunar death date differs from the one computed from the solar death date with the Vietnamese calendar; the admin selects rows (none by default) and applies them after a confirmation. A row edited in the meantime is skipped.

### Changed

- The Docker image is now based on `oven/bun:1-alpine` (smaller image).
- Profile photos on the members (tree, list, mind map, bubbles), kinship and member pages keep the same link between page loads for 12 hours (signed links now last 24 hours instead of 1), so the browser shows them from its cache instead of downloading hundreds of photos again on every visit. A changed photo gets a new link right away.
- Member list: "Given name (A-Z)" sorts by the given name (last word) first, then the whole name, so a one-surname family no longer sorts by middle name; search results with equal rank follow the same order.
- The gallery remembers the Timeline/Grid choice across pages and visits.
- Expanding or collapsing a branch, filtering or resizing the window on a large family tree is smoother: lining up the card heights of each generation now makes the browser lay out the page once instead of once per generation (20 times on a 20-generation tree).
- Large family trees (more than 1,000 members or relationships) open faster on the members list, tree, kinship, statistics, events and lineage pages, and back up faster: after the first 1,000 rows, the remaining rows are loaded four pages at a time instead of one after another. Trees under 1,000 rows load as before.
- Pages load less JavaScript up front: the animation library's features now arrive after the first render instead of with every page. First load JS (gzip) drops by about 27 kB: home 226 → 198 kB, login 297 → 269 kB, members 347 → 320 kB.
- Updated Next.js and eslint-config-next to 16.4.3, lucide-react to 1.63 and @types/node to 26.6.6.
- A member page loads the person from the database once instead of twice (the page title and the page share one query).
- Opening a member's relationships is faster: the children's marriages and the grandchildren counts are fetched at the same time instead of one after the other, grandchildren are counted without downloading the rows, and relatives are loaded without their notes.
- Dashboard and login pages make fewer Supabase queries: the check that the database is set up now runs only until it first succeeds (a fresh install still goes to `/setup`), and a dashboard page reads the signed-in user's profile once instead of twice.
- Exporting a branch is now covered by tests and walks the tree without recursion, so very deep or cyclic data cannot overflow or hang it; the README states what a branch export includes (descendants incl. adopted, their spouses; custom events are always exported in full).
- Gallery uploads are scaled down in the browser to at most 2048 px on the long side and stored as WebP (quality 0.85), so a 6 MB phone photo takes well under 1 MB and the gallery page loads much faster on mobile data. GIFs, animated WebP and images that are already small are uploaded unchanged; photos uploaded earlier are not touched. The 10 MB limit still applies to the file you pick.
- Internal: the death-date input logic of the member form (solar/lunar sync and the leap-month flag) is now plain functions in `utils/deathDates.ts` with tests; behaviour is unchanged.
- Backup and restore: the export card and documentation now explain that JSON, CSV, and GEDCOM backups do not include photos or the `gallery_items` table, and that Supabase Storage buckets `avatars` and `gallery` must be copied separately when moving to a new install.
- Data page: if the member list for choosing an export root fails to load, an error is shown instead of a silently incomplete list.
- CI: every push and pull request now also runs `bun run build` and a Docker image build (not pushed), so a broken build no longer slips through.
- Pages no longer download both languages: the server passes only the current language's strings to the browser, removing a 110 KB (34 KB gzip) script from every page; all client scripts together go from 2,777 KB to 2,668 KB (821 KB to 790 KB gzip) in `bun run build`. Switching between Vietnamese and English works as before.
- Events page and dashboard: only members who have a birthday or a death date (solar or lunar day and month) are loaded, and without their photo link, so large trees send far less data. The events shown are the same.
- Lint now fails on any warning (`--max-warnings 0`, also in CI); unused imports and variables across the components were removed, no behaviour change.
- Internal: GEDCOM import (`parseGedcom`) is split into `utils/gedcom/persons.ts` (`readPerson`), `families.ts` (`readFamilies`) and `relationships.ts` (`dedupeRelationships`), with a shared NOTE reader in `notes.ts`; `import.ts` only orchestrates. Imported data is unchanged.
- Internal: relationship mutation logic in `utils/relationshipMutations.ts` is split into `utils/relationships/` (`add`, `bulkChildren`, `spouse`, `shared`; each file under 200 lines) with a barrel re-export. Imports and tests are unchanged.
- Internal: GEDCOM import/export in `utils/gedcom.ts` is split into `utils/gedcom/` (`types`, `dates`, `names`, `export`, `import`; each file under 250 lines). Imports from `@/utils/gedcom` and the exported files are unchanged.
- Internal: the relationship (kinship) logic in `utils/kinshipHelpers.ts` is split into `utils/kinship/` (`types`, `terms`, `graph`, `blood`, `resolve`), with the in-law terms in lookup tables instead of text checks. The terms shown are unchanged; the common-ancestor, deep-generation and in-law cases have more tests.
- Kinship page: the note about ambiguous terms is now decided by the calculation itself instead of searching the text of the answer, so it also appears for the generic "Họ hàng" result.
- Members and lineage pages load only the relationship columns they use (no note or timestamps): for 2,000 people with about 4,800 relationship links the data sent with the page drops from about 1,310 KB to about 810 KB. The language dictionaries were already not part of the page data (only the chosen language code is sent).
- The members and lineage pages no longer load `note`, `created_at` and `updated_at` of every person, which no view reads: about 24% less data for 2,000 members (≈ 983 KB → 743 KB in a synthetic test).
- The gallery signs all image links of a page in one storage request instead of one request per image.
- Profile photos on the members page (tree, list, mindmap, bubble view) and the kinship page load from links signed in one storage request for the whole page, instead of one request through the app server per member. On a member's page the photos of the relatives (parents, spouses, children, children-in-law) are signed the same way, in one request. Other pages still load them through `/api/avatar`.
- The statistics page (`/dashboard/stats`) computes the totals on the server from the few columns it needs and sends only the numbers to the browser: for a family of 2,000 members the page data drops from about 2 MB to about 1 KB.
- The PDF/image export libraries (jspdf, html-to-image) load only when you export: opening the tree or mindmap view downloads 25 KB instead of 446 KB of JavaScript (7 KB instead of 143 KB gzipped). d3 is replaced by the d3 modules the bubble view uses (`d3-selection`, `d3-zoom`, `d3-force`, `d3-drag`, `d3-transition`).
- Updating generations (Lineage page "Apply", or saving a member with "update descendants' generations") saves all members in one call to the new `update_generations` database function (migration `20261026120000_add_update_generations.sql`) instead of one request per member. It runs in one transaction: if any member fails, nothing changes and the Lineage page shows the error instead of "applied". Databases without the migration keep the per-member update, now report failed rows, and show a reminder to upgrade on `/dashboard/upgrade`.
- Lunar dates and death anniversaries use the Vietnamese lunar calendar (UTC+7) instead of the Chinese one, so dates no longer shift by a day or a month in the years where the two calendars differ. The `lunar-javascript` dependency is removed.

### Fixed

- Members and tree: help texts, empty-relationship notes, search and form placeholders, tree menu headings, the inactive view tab and the back and clear buttons are darker so they are easier to read (contrast 4.5:1 or more).
- The saved tree root comes back after moving to another page and back, not only on a full page load; a saved root whose member was deleted is forgotten.
- Photos from an iPhone are no longer saved sideways on Safari older than 17: avatars and gallery photos keep the EXIF orientation when resized.
- A locked account that signs in again no longer sends administrators a new approval email, and locking an account while its approval page is open (even as "Confirm approval" is pressed) keeps it locked; approval now runs in one database transaction. Needs the migration `20261031180000_lock_blocks_approval.sql`.
- Running the `/setup` SQL bundle again on a database that already has the security hardening migration (20260901) no longer fails with "function already exists in schema private"; the README's re-run guidance is now accurate.
- Quick search (⌘K) finds a spouse or children right after they are added, and logging out clears it, so the next account on the same browser no longer sees the previous tree's names.
- Large trees: the in-law list of a member with hundreds of children and the parent/child loop check no longer miss rows past 1000; a self-hosted server with `max_rows` below 1000 no longer cuts lists at the first page.
- Restoring a backup larger than 4.5 MB on Vercel now explains the host limit instead of failing with a bare 413.
- Member form: a lunar death date with day 31, month 13, or day 30 of a 29-day month is now refused ("invalid death date") instead of being saved with no death anniversary ever shown.
- Names are saved in one Unicode form (NFC) with single spaces, and a note of only spaces or blank lines is no longer saved.
- Statistics: the gender bar and legend now include Other, so the parts add up to the total; ages use today's date in Vietnam time.
- Locking a user in Manage users now revokes their emailed approval link: the old link (valid 7 days) shows "Request revoked" (HTTP 410) instead of turning the account back on. Needs the migration `20261031120000_revoke_approval_link_on_lock.sql`.
- Kinship finder: the wife of a grandfather (or of an older ancestor) who is not recorded as the mother of his child on the line, when that child has only one parent recorded, is now "Bà nội" / "Cụ bà" with a note that she may be a later wife and a link to the child's profile to add the parent, instead of "Wife of Ông nội".
- Docker: `robots.txt`, `sitemap.xml` and the web manifest now use `SITE_NAME` / `APP_URL` set when the container starts, instead of `localhost` and the default name baked in at build time.
- Gallery images no longer break in a tab left open over an hour: the page fetches fresh image links before they expire or when an image fails to load.
- README: the Member role can also add, edit and delete the custom events they created.
- Sign-in and sign-up errors (wrong password, unconfirmed email, email already registered, weak password, too many attempts) are shown in Vietnamese or English instead of Supabase's raw English text; unknown errors show a generic message.
- Quick search (Ctrl/⌘K) and the person pickers (tree root, kinship, add relationship, export): pressing Enter to finish a word typed with Telex or VNI no longer opens or picks the first result. The member form asks for the month when a day is entered, and older dates with a day but no month show only the year instead of reading like a month.
- Opening a link with `?rootId=` no longer replaces the tree root you chose; the root is remembered only when you pick it in the root selector.
- Signing in with Google or Facebook from a shared member link now opens that page, as password sign-in already did, instead of the dashboard home. Self-hosted apps on a domain other than the Supabase Site URL need `https://<domain>/**` in Redirect URLs (see README).
- A first visit without a saved language now opens in English when the browser prefers English (Vietnamese otherwise); a language picked in the app still wins.
- `.env.example` no longer quotes values, so `docker run --env-file` no longer keeps the quotes in the site name, sender email or app URL (which broke approval emails and the sitemap).
- Member page: parents are listed father first, spouses and children in the same order as the tree (children with the same birth order by birth date); kinship path lines such as "is the husband of …" end with a period and no longer capitalise mid-sentence; the family book title picks a surname when two are equally common (earliest generation, then by name) instead of leaving it empty.
- Administrators now get the approval email when Supabase "Confirm email" is off: it is sent when the new account signs up or signs in with a password, not only after an email confirmation or SSO login. The email is always in the app's default language (Vietnamese) instead of the new user's.
- The gallery accepts phone photos up to 20 MB (GIFs up to 10 MB) and shrinks them before upload, instead of refusing anything over 10 MB; deleting a photo keeps its file while another gallery entry still uses it.
- Tree and mind map PNG/PDF exports no longer show the +/- branch buttons, and multi-page A4/A3 PDFs use portrait pages when that takes fewer sheets (a tall, narrow tree on A3: 9 sheets instead of 13).
- The backup page says more clearly that JSON/CSV/GEDCOM backups hold no profile or gallery photos, nor photo titles and descriptions.
- The lineage book title uses the family's own surname: in-laws are no longer counted, accented names typed in different Unicode forms count as one, and a tie goes to the earliest generation.
- The age card on a member page no longer shows negative ages, and shows the age when only a lunar death date is known.
- The member form refuses two-digit years (85 instead of 1985) and decimal days, months, years, birth orders and generations with a clear message, instead of saving them or showing a database error.
- GEDCOM: a note, name or burial place starting with '@' is exported as '@@' so other programs no longer read it as a pointer, and '@@' in imported files (e.g. 'a@@b.com' from Gramps) becomes '@'.
- Events: a death anniversary more than 365 days away (after a lunar year with a leap month) now shows in the upcoming tabs instead of only under 'Past'.
- Kinship finder: half siblings (same father, different mothers) are ranked by birth year before birth order, so a child born in 1953 no longer calls a 1965-born half brother "Anh trai" when each mother's children are numbered on their own.
- Data check compares birth orders only between children of the same pair of parents, so half siblings numbered per mother are no longer reported as sharing an order or being numbered against their birth dates.
- Kinship finder: a person whose gender is "Other" is no longer called as a man ("Chồng", "Bố", "Anh trai"): terms list both forms ("Vợ/Chồng", "Bố/Mẹ", "Ông/Bà nội", "Anh/Chị", "Chú/Cô", "Con dâu/Con rể"), with a note that the gender is Other; a parent of gender Other leaves Nội or Ngoại open ("Ông nội/ngoại").
- GEDCOM import: estimated dates (`ABT`, `BEF`, `AFT`, `EST`, `CAL`) are no longer taken as exact; the original text goes into the note (`BIRT: ABT 1950`). Foster, step and sealing children (`PEDI FOSTER`/`STEP`/`SEALING`) become adopted children with a note line, instead of biological children.
- GEDCOM import: a person without a name is saved as "Chưa rõ tên" ("Unknown" in English) in the interface language instead of always "Unknown", and the import confirmation says how many such people the file has.
- Merge preview rejects profile IDs that are not UUIDs before querying.
- Members with several spouses: the tree, mind map and family book list the spouses by the spouse's birth year, then by when the marriage was added, so the order no longer looks random. A restore keeps when each relationship was added, so the order survives a backup and restore (migration `20261030120000_restore_relationship_created_at.sql`; older backups restore with the restore time).
- Kinship finder: the new wife of your father is now "Mẹ kế" and the new husband of your mother "Bố dượng", and they call you "Con riêng của chồng" / "Con riêng của vợ" (was "Vợ của Bố" / "Chồng của Mẹ" and "Con").
- Kinship finder: your spouse's aunts, uncles and grandparents are called as your spouse calls them ("Cô", "Ông nội") instead of "Cô vợ" or "Ông nội vợ" ("Cô vợ" means the wife herself); only parents, siblings and cousins keep vợ/chồng ("Bố vợ", "Anh chồng").
- GEDCOM import from Gramps, MyHeritage and similar programs keeps a family's marriage date and place and its divorce as "Kết hôn: …" / "Ly hôn" lines in the marriage note instead of dropping them.
- The kinship finder names relatives by marriage on both sides with the usual terms, such as "Mợ", "Thím", "Cháu dâu" or "Em rể", instead of "Vợ của Cậu" or "Chồng của Em gái".
- The member list's "Eldest child" filter no longer lists daughters- or sons-in-law, and member cards and the member detail header no longer show a birth order badge next to "In-law".
- The kinship finder calls the wife or husband of a great-grandchild and later generations "Chắt dâu" / "Chắt rể", "Chít dâu"… and of a cousin's child "Cháu dâu (họ)" / "Cháu rể (họ)", instead of "Vợ của Chắt".
- Editing a gallery photo opens with its title, description, date and current image filled in, so saving no longer wipes them; opening and closing it without changes no longer asks to discard.
- The statistics page no longer counts daughters- or sons-in-law with birth order 1 as eldest children.
- Pressing Esc, clicking outside or Close in the Add/Edit event and gallery upload dialogs now asks "Discard changes?" when something was typed or a photo chosen, instead of losing it.
- A custom event entered as a lunar date can no longer be saved with a day missing from that lunar month (e.g. the 30th of a 29-day month) or with an empty day, month or year; it used to be saved on today's date and, when yearly, repeat on that wrong date. A "Leap month" box now appears when the lunar year has that leap month (e.g. month 6 of 2025).
- The gallery no longer shows the timeline for a moment after a reload when Grid is the chosen view.
- Kinship: from great-grandparents up, the paternal or maternal side (nội/ngoại) now follows the younger person's own father or mother, so the maternal grandfather's father is "Cụ ông (ông cố) ngoại", not nội.
- Opening a shared link to a member, event or other dashboard page while signed out now returns to that page after signing in (email and password), instead of the dashboard home. Only pages of this site's dashboard are followed, so a crafted link cannot send anyone to another site.
- The member form asks "Discard changes?" before Cancel throws away what you typed, and the browser asks before a reload or tab close while there are unsaved changes.
- Screen readers now name the gallery's Timeline/Grid buttons on narrow screens and hear which one is on, and they announce an error when deleting a member fails.
- Ctrl+K search and the person pickers match each typed word and the birth or death year like the member list: `nguyen an` finds Nguyễn Văn An and `tran 1950` finds Trần born or died in 1950.
- Screen readers read each person's name once on member cards, the mind map, the tree, the relationship list and the person picker (the photo next to the name no longer repeats it), and now say the gender (Nam/Nữ) on member cards and in the person picker.
- Restoring a GEDCOM file from Gramps, MyHeritage or other programs now reads names surname first (`1 NAME Văn An /Nguyễn/` becomes "Nguyễn Văn An", not "Văn An Nguyễn"). The restore dialog lets you keep the order the file uses instead. Files exported by Giapha OS read as before.
- Kinship terms through marriage when birth data is missing: the wife's sibling of unknown relative age is now "Anh/Em vợ" (and calls you "Anh/Em rể") instead of "Anh/Em trai"/"Chồng của Chị/Em gái", the wife's uncle keeps "vợ" ("Bác/Chú vợ"), and spouses of such relatives get "Anh/Em rể", "Chị/Em dâu", "Bác gái/Thím". The term is still flagged as uncertain.
- Kinship finder: the spouse of a Chú is now Thím, of a Cậu Mợ, of a Cô or Dì Dượng, and of a Bác Bác gái (or Bác), as the guide says, instead of Cô, Dì, Cậu or "Vợ của Bác".
- Kinship finder: siblings or cousins born in the same year are now told apart by birth month and day; when nothing tells them apart (e.g. twins with no birth order) both possible terms are shown instead of calling each the other's older brother.
- Branch backup export now includes children linked only to a spouse of someone in the branch (and their descendants), as the family tree shows them, instead of dropping them silently.
- The member list sorted by generation now orders cousins' families by their blood parent's birth order, even when the mother (an in-law) is linked before the father.
- The restore confirmation shows the backup date in Vietnam time, so it no longer shows the day before on computers set to UTC or US time, nor "Invalid Date" for a broken date.
- The "Past" events tab now shows everything from the last 365 days, not only this year: in early January it lists the December birthdays, death anniversaries and yearly events just gone, and after Tết the anniversaries of the previous lunar year.
- English text with a count of 1 now uses the singular: "1 event today", "1 person", "1 year old", "in 1 week" instead of "1 events today", "1 people", "1 years old" on the dashboard, the events page, the statistics and the family book.
- Member cards and the mind map now show the solar year of death, like the birth year, the member search and the duplicate scan: someone who died on 10/02/2021 (lunar 29/12/2020) shows as 2021 everywhere instead of 2020 on cards. The lunar year is used only when just a lunar date of death is known; the duplicate scan and merge dialog now show it too.
- Member search (Ctrl/⌘ + K) now tells how many members match, also to screen readers, and says when the list stops at the first 20 so you can type a more precise name.
- Zooming the family tree with the +/- buttons or Ctrl/⌘ + scroll no longer makes the tree drift away from what you were looking at: the buttons zoom around the middle of the view (like the `+`/`-` keys) and the wheel zooms around the mouse pointer.
- Merging duplicate profiles now warns before it breaks the tree: when the kept profile would get more than two birth parents, two birth parents of the same gender, or one profile is an ancestor of the other (the person would become their own ancestor), the preview lists the problem and the merge waits for an "I understand" tick. The preview must be loaded before merging.
- The death anniversary count ("năm thứ …") is right for a death in January or early February when only the solar date is stored (GEDCOM without lunar dates, older backups): it counts from the lunar year of death, so the first giỗ shows "năm thứ 1" instead of nothing.
- Screen readers can tell the expand/collapse buttons of the family tree and the mind map apart: each one is named after its person ("Nhánh Nguyễn Văn An" / "Nguyễn Văn An's branch") and announces expanded or collapsed, instead of dozens of identical "Mở rộng"/"Thu gọn" buttons.
- Death anniversaries no longer show up in the lunar year of death: someone who died this lunar year gets no "past" or "today" giỗ on the Events page, the dashboard or the downloaded calendar (.ics); the first one is in the next lunar year. Members without a known year of death are unchanged.
- Restoring a backup now refuses duplicate parent–child relationship rows (same parent, child and type, naming both people) and person numbers that do not fit the database columns (years must be in `1..9999`, `generation` and `birth_order` within 32-bit integers), instead of failing during the database insert.
- Restoring a backup now refuses a file with an invalid custom-event date: the date must be a real `YYYY-MM-DD` calendar day (missing or wrong ones like "abc" used to break the restore halfway with a raw database error). The error names the event and its ID. It also refuses two custom events with the same ID and two private-details rows for the same member, naming the duplicate ID.
- GEDCOM export no longer drops a birthday or death anniversary whose year is unknown: a birth or death date with day and month but no year is written as the custom tag `_DATEDM`, a lunar death date without a year as `_LUNAR <day> <month>`, and import reads both back, so moving a tree between two installs keeps them.
- The printed family book no longer invents a death anniversary (giỗ) for someone whose death year alone is known, and marks a leap lunar month only when the stored lunar day and month match the death date.
- The footer credit "Gia Phả OS by HomieLab" now reads "bởi" in the Vietnamese interface.
- The Deploy to Vercel button and the README steps now ask for `SITE_NAME` and `SHORT_NAME`, so the home-screen icon name can be set at deploy time.
- Gallery photo captions (title and date) and the expand icon now show on phones and tablets, which have no mouse to hover, and when a photo is focused with the keyboard.
- The account approval page title and the About page now use `SITE_NAME` instead of a hard-coded "Gia Phả OS".
- Screen readers now name the icon-only buttons of the tree (zoom in/out, centre), the mind map (expand/collapse all, also on small screens where the text is hidden), the kinship swap button and the admin delete-user button instead of reading an empty "button". These buttons and the admin status toggle no longer submit a surrounding form on Enter.
- Quick-adding a spouse no longer leaves a stray profile when the marriage cannot be saved: the new person is removed again, and if that is refused too, a message names the profile left without the marriage so it is not added twice.
- A failed merge of duplicate profiles (e.g. lost connection) now shows a full message instead of one ending in an empty space.
- Mind map: "Expand all" no longer freezes the tab when the data has a parent-child loop (for example A recorded as a child of B and B as a child of A). A person already above a branch is not drawn again under it, like the tree view.
- Quick add spouse refuses a birth year that is not a whole number from 1 to the current year (such as 2099, -5 or 1.5) with a message, like adding children, instead of saving it into the tree and backups.
- Members list (by generation): siblings, cousins' families and a member's spouses born in the same year now follow the month and day of birth, like the family tree and the family book, instead of the order they were entered. A set birth order still comes first; members without a known date come last.
- Changing a member's generation no longer shifts that member a second time when old imported data has a parent-child loop back to them; only their descendants move.
- Keyboard and screen reader: the cards on the Events page that open a profile or an event can be reached with Tab and opened with Enter or Space; cards that open nothing stay out of the Tab order. The day/month/year boxes of the birth date, the solar and lunar death dates and the lunar event date are now grouped under their label, so a screen reader says which date they belong to, and the birth order and birth year boxes of "add several children" have a name.
- An `APP_URL` without `https://` (e.g. `giapha.example.com`) or with a path no longer breaks every page with "Invalid URL": the app adds `https://` and keeps only the origin for share links, `sitemap.xml`, `robots.txt`, JSON-LD and approval emails. A value that is not an http(s) address falls back to the Vercel domain.
- The quick "add spouse" form, "add several children" and the custom event dialog now stop names over 200 characters and notes, places and event details over 2,000 characters, like the member form. Before, such text saved but a backup holding it was refused on restore.
- The account menu and the export menu now close with Esc and put focus back on their button; screen readers hear that the button opens a menu and whether it is open, and export errors are read out.
- GEDCOM import: notes and sources of a family with only a husband or only a wife are no longer dropped silently; the restore confirmation now counts them in its warning (they are still not imported, since there is no marriage to hold them).
- New custom events default to today in Vietnam, like the rest of the dashboard, instead of the device's date, which was a day off when the family member opening the dialog lives in another time zone.
- Cleaning up replaced gallery photos and merged avatars no longer treats a `*` in a file path as a wildcard (PostgREST reads `*` as `%`), so a file whose name contains a star is matched as itself.
- GEDCOM export no longer drops marriage notes (including the "Nguồn: …" lines kept from an import): they are written as `NOTE` on the family record, and import reads a family's `NOTE` (inline or pointer, a missing pointer counted in the restore warning) back into the marriage's note.
- Data checks list people with the same Vietnamese alphabetical order as the other lists (Ân after An, Đ after D) whatever the server's locale, and people with the same name always in the same order.
- Cleaning up the photo of a merged member or a replaced gallery image matches its file path literally, so a `_` or `%` in a file name can no longer make another file count as still in use.
- GEDCOM import no longer rejects the whole file when one person has a day that does not exist (`31 APR 1850`, `29 FEB 1900`): the day is left empty, month and year are kept, and the original date is written in the person's note.
- GEDCOM export turns a `/` inside a name ("Nguyễn Văn A/B") into a space, so Gramps, Family Tree Maker and other programs no longer read it as a surname delimiter and split the name wrongly.
- Screen readers now name the list/tree/mind map/bubble view buttons and the "Show" filter button on phones, where only their icons show, and announce which view or event filter is selected, whether the filter panel is open, and the new event count after changing the filter.
- Siblings born in the same year are now ordered by birth month and day (then name) everywhere: the tree, "Recompute generations", the member list and the family book no longer disagree about who is the elder.
- The SSO setup link on the login page opens the English README for English users, and the Vietnamese upgrade page no longer shows an English "Source code" label.
- GEDCOM export writes the `LEAP` flag for a death in a leap lunar month (worked out from the solar date of death), and import fills a missing solar death date from a leap lunar date, so death anniversaries in leap months no longer move to the regular month after a move between installs.
- GEDCOM import no longer produces the same couple twice when two family records list the husband and wife in opposite order, so the file can be restored instead of being refused for a couple saved twice.
- Exported file names (backup ZIP/JSON/CSV, tree PNG/PDF) carry the Vietnamese date instead of the UTC date, so a file saved between 0h and 7h in Vietnam no longer gets yesterday's date. Ages are computed from the same Vietnamese date and are right around midnight in any browser time zone.
- "Add several children" now checks birth year and birth order like the member form: whole numbers only, a year from 1 up to the current year and an order from 1. A row such as `12abc`, `-5` or `2099` is refused with the child's name before any child is saved.
- Gallery no longer shows empty cards when image links cannot be created: an image that cannot be signed shows an "Image could not be loaded" placeholder, and a failed signing request (missing `gallery` bucket, wrong policy, Storage down) shows a message naming the bucket and logs the cause.
- The account approval link in the admin email is no longer used up when activating the account fails (database or network error, account not found): the link keeps working, so the admin can click "Confirm" again. A double click still approves only once.
- The .ics export now repeats a 29/2 birthday on the last day of February (29/2 in leap years), so calendars no longer show it on 28/2 every year.
- GEDCOM files with old Mac (CR-only) line endings are no longer read as empty.
- GEDCOM import now reads notes written as a pointer (`1 NOTE @N1@`, used by Gramps, Family Tree Maker, Legacy and Ancestry) instead of importing the text `@N1@` and losing the note; GEDCOM export splits long notes into `CONC` lines of at most 255 characters.
- A long biography no longer makes your own backup unrestorable: the member form now limits names to 200, notes, other names and burial place to 2,000 and phone, occupation and residence to 500 characters (with an "n/2000" counter under the note), and a GEDCOM or CSV file with longer text is restored with the excess cut, after a warning in the restore confirmation.
- Gallery: replacing a photo now deletes the old file from storage, and a failed save no longer leaves the newly uploaded file behind, so edits stop using up the free storage quota.
- Members list: sorting by "Recently updated" / "Least recently updated" now works; the list no longer loaded the update time, so the order never changed. The extra column adds about 60 KB for 2,000 members.
- Members page: when the tree root saved in the browser or in a shared link no longer exists (for example after merging duplicates), the "Show from" selector now falls back to the default root and clears the stale value instead of showing an empty field. A temporary database error while loading the in-laws or grandchildren of a member now shows the usual error instead of silently showing no in-laws and 0 grandchildren.
- English interface and calendar (.ics) no longer show the Vietnamese "nhuận" for leap-month anniversaries and lunar events: the upcoming-events card, the event cards and the calendar description use the interface language ("10/04 L leap").
- A member link with a cut-off or mistyped id (for example one shortened when shared in a chat) now opens the "not found" page instead of the generic error page.
- Exporting a large tree as PNG or PDF no longer fails with a generic error: wide or tall trees are now rendered at a lower resolution that fits the browser's canvas limits (Safari caps the area at about 16.7 million pixels, phones cap each side at 8192 pixels), and a tree too large for any canvas shows a clear message suggesting a smaller root or a computer.
- Sign-in no longer drops out at random: when the session was refreshed on a request that redirects (opening the dashboard while signed out, the login page while signed in, or the setup redirect), the new session cookies were lost, which could sign the user out again or loop between pages. Redirects now keep them.
- Adding a parent or child link that already exists, or a third biological parent (or a second mother or father) to a child, now shows a clear message instead of a raw database error, also when adding children in bulk. Dashboard → Backup & Restore → "Data check" lists children who already have more than two biological parents (or two of the same gender) in imported data. Adopted links are not counted.
- Root selector (tree root and export root): typing "nguyen" now finds "Nguyễn" and results are ranked like the other pickers, also by birth year; the list works with the keyboard (arrow keys, Enter, Esc) and is announced to screen readers.
- Today's lunar date on the dashboard and the lunar death-anniversary label in event lists now say "leap" (nhuận) during a leap lunar month instead of showing the plain month number.
- Family tree, mind map and bubble views now show children linked only to a spouse (for example added from an in-law's page or with the other parent "unknown"); they no longer disappear from every tree.
- Accessibility: error messages and notices (sign-in, import/export, admin toasts, gallery upload, events, lineage, setup) are now announced by screen readers; a second admin notification is no longer dismissed early by the first one's timer.
- Importing a backup, CSV or GEDCOM file now refuses impossible dates (month 13, 31 February, lunar day 31), non-numeric years and negative generation or birth order, naming the member and field, instead of silently saving them and shifting anniversaries and birthdays.
- The family tree now opens on the earliest ancestor of generation 1 instead of whichever married-in spouse or person happened to be born first.
- The calendar file (.ics) escapes semicolons in event names, descriptions and locations as RFC 5545 requires, so a name such as "Giỗ cụ; họp họ" is no longer cut short or misread by Google, Apple or Outlook calendars.
- The ⌘K / Ctrl+K search no longer keeps showing the member list from the first time it was opened: it reloads in the background when the list is older than a minute and right after a member is added, edited, deleted or merged, or a backup is restored (a deleted member no longer opens a 404, a new one is found).
- Member details: clicking one member and then another before the first has loaded (for example on a slow connection) no longer shows the first member in the window, and Edit / View now always act on the member that was clicked last. The relationship list of a member ignores late answers for a previously shown member the same way.
- An unknown `?view=` value on the members page (for example a mistyped or old link) now opens the list instead of an empty page.
- The Users page shows an error with a retry button when the user list cannot be loaded (for example before the migrations are applied) instead of an empty list that looks like there are no users.
- Event cards show the age and the "anniversary no. N" of the occurrence being listed, not of the current year: a birthday on 5 January seen in December shows the age the person turns, and a death anniversary in the 12th lunar month or after the lunar new year counts the right lunar year.
- Dashboard "Upcoming events" no longer lists birthdays of deceased family members, and on the Events page the "today" / "this week" banner counts only the events actually listed (deceased birthdays are counted only when shown). The .ics export is unchanged.
- Restoring from a CSV ZIP no longer goes ahead when a file has a row with too few or too many cells or a broken double quote (for example after editing it in Excel): the file is rejected as soon as it is chosen, naming the file and line, before any data is replaced. Blank lines, including rows of only commas, are still skipped.
- Accessibility: the "Recompute lunar dates" confirmation dialog now closes with Esc (not while changes are being saved), keeps Tab inside and returns focus to the button that opened it. Default avatars and the header logo no longer announce a fixed English "Male"/"Female"/"Logo" next to the person's name, and the photo preview uses the translated label. The sign-in page now has a heading level 1, and dashboard pages have exactly one (the site name in the header is no longer a heading).
- Text with the same placeholder twice now fills in both, and a name containing `$&` or `$1` shows exactly as typed instead of being mangled.
- Phones and tablets: "Add to Home Screen" showed an empty app name because the manifest had no name and no page linked it. The manifest is now generated with the site name, a short name (`SITE_NAME`/`SHORT_NAME`), the dashboard as the start page, the app language and the design's theme colour, with the existing icons; every page links it, and the iOS home-screen icon is declared too. No service worker.
- Dialogs: Tab and Shift+Tab now stay inside an open dialog instead of reaching the page behind it.
- Relationship finder: when nobody knows who is older (neither birth order nor birth year on one side or both), the result no longer silently picks one. Siblings, cousins and a father's brothers show both terms ("Anh/Em trai", "Bác/Chú", "Anh/Em họ") with a note linking to the two people whose birth year or order would settle it. Results with enough data are unchanged.
- Member form: a birth or death date after today (for example 2062 typed instead of 1962) is refused with a message. A date with only the year or month is compared as far as it is known; CSV and GEDCOM imports are not affected.
- Member dialog: focus moves into it when it opens, it is announced with the member's name, and closing it returns focus to the button that opened it. Escape still closes the detail view but not a form being edited.
- Kinship page: an uncle or aunt 11 or more generations up is now titled "Tổ đời 10 Chú" instead of "undefined Chú".
- CSV export: cells that start with `=`, `+`, `-` or `@` (a name, note or phone number such as `+84…`) are written with a leading apostrophe so Excel and LibreOffice no longer run them as formulas; importing the CSV removes that apostrophe again, so values come back unchanged.
- Member form: saving an edit no longer silently overwrites a change someone else saved to the same person in the meantime. The save is refused with "someone else just edited this person" and a Reload button; nothing is written.
- Member form: when an edit saved the person but a later step (photo upload, private details) failed, saving again no longer reports "someone else changed this person"; the form keeps the new modification time, and a real concurrent edit is still reported.
- Member form: if a new member is saved but the photo or private details then fail to save, the form now switches to editing that member with a clear message, so saving again retries instead of creating the same person twice.
- Adding a spouse: if the database creates no person (for example the session expired or the account may no longer add members), the form now says so in Vietnamese or English instead of showing an empty error.
- The upgrade page's version comparison (prerelease and build suffixes, `1.10.0` vs `1.9.0`, invalid strings) now has tests; behaviour is unchanged.
- Kinship page and the "add relationship" form: the member pickers now find names without accents ("nguyen" finds "Nguyễn") like the other searches, and work from the keyboard and a screen reader: Up/Down and Enter choose, Esc closes, and the lists are announced as comboboxes with the number of results.
- Editing the lunar death date of someone who died in a leap month no longer moves the solar date a month earlier: the leap month is kept while the lunar month and year are unchanged.
- English interface: the relationship (kinship) page no longer shows Vietnamese sentences (relation type, common ancestor, path steps; the kinship terms such as Bác or Chú stay Vietnamese), and a not-updated person or an invalid CSV ZIP now shows its error in the chosen language. A failed log out now shows an error and stays on the page instead of going to the login page.
- Editing a member no longer wipes their private details (phone, occupation, residence) when those could not be read, for example after a network error: the fields are locked with a message and saving leaves them untouched. A database error on a member or edit page now shows the error page instead of "not found"; only a missing member is a 404.
- Deleting a member now also removes their profile photo from storage, after the member is deleted (a failed file removal is only logged), so photos are no longer left behind forever.
- Saving a member, changing or deleting a relationship, deleting a member and editing a gallery photo no longer say "saved" when the database refused the change (for example after your role was lowered or your session expired). You now see a clear message to reload the page, and the form keeps what you typed.
- GEDCOM import no longer cuts long notes (`CONC` lines are now joined), keeps the first date of `BET … AND …` and `FROM … TO …` ranges (the original text goes to the note), ignores `@#DJULIAN@` escapes and keeps second and later names as other names.
- Dashboard pages (home, family tree, kinship, lineage, events, statistics) now show the "could not load data, try again" error when a page of rows fails to load, instead of a family with missing people; the lineage page no longer offers Apply on partial data.
- Gallery: deleting an image removes the database row first and reports an error when it is refused (the file is kept); the stored file is removed only after that.
- Create user (Dashboard → Users): the password hint and field now say "At least 8 characters" (they said 6), and a shorter password is refused with a translated message before reaching the database instead of showing a database error.
- Events: custom events created by someone else are no longer clickable for members (only the creator or an admin can edit or delete them). If the database still refuses an edit or delete, the form now shows "You can only edit or delete events you created" instead of closing as if it had saved.
- Upcoming events: "today" now follows the date in Vietnam on the dashboard and the events page, so an anniversary or birthday is no longer shown as "tomorrow" between midnight and 7 a.m. Vietnam time. A 29 February birthday is on 28 February in a common year (it used to jump to 1 March), and an anniversary with only a solar day and month of death (no year, no lunar date) is labelled "(estimated)" because its lunar date depends on the current year.
- Accessibility: the custom event, gallery upload, restore confirmation and create-user dialogs and the gallery lightbox now announce themselves as dialogs to screen readers, close with Escape, move keyboard focus into the dialog and give it back to the button that opened it. The page behind no longer scrolls while they are open.
- Family tree: zooming in no longer cuts off the leftmost branches (the canvas now scrolls to the full width) and zooming out leaves no empty space.
- User management (Dashboard → Users): creating users, changing roles, locking and deleting now check on the server that you are an active admin before reaching the database, and database refusals ("Cannot remove the last active administrator.", "Access denied.", a taken email…) are shown as translated messages in Vietnamese and English; an unexpected error shows a generic message and is logged on the server.
- A member name of only spaces is refused, and extra spaces around names are trimmed when saving.
- A profile photo is checked by its content, not its name or the type the browser reports: a text file renamed to `.jpg` is refused, and the photo is stored with the extension of its real type.
- Adding several children at once no longer reports success for a child whose parent link was refused: that child is removed again, its row shows the reason and stays in the form for another try.
- Adding a relationship or saving a member now warns when the generation update that follows it fails, instead of only logging it; the member family list shows a load error with a retry button instead of an empty list.
- Recomputing generations (Lineage) no longer freezes when the data contains a parent–child loop; the members of the loop stop at a bounded generation.
- The English interface no longer shows Vietnamese text in dates and stats: "Unknown", leap-month marker, zodiac signs and animals, today's lunar date on the dashboard and the family tree label. The email to admins about a new account waiting for approval follows the language of the browser that signed up.
- Editing a member's birth date now checks it against their parents and children with the same rule as a new parent link, naming the relative it conflicts with; before, only the member's own dates were checked.
- Restoring a backup with a parent–child loop or a couple stored twice (in either order) is refused before any data is touched, listing up to the first 10 problems with the members' names.
- Adding a relationship now refuses a couple that is already married (in either order), a parent–child link that would create a loop, and a child born before the parent (comparing month and day when both are known); the "add several children" form checks birth years before creating anyone.
- A death date earlier in the same year as the birth date is refused (it was only compared by year).
- Restoring a JSON backup made by a newer version of the app is refused with a hint to upgrade, instead of silently dropping the columns this version does not know; files without a version are read as old backups.
- Docker image: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` and `NEXT_PUBLIC_DISABLE_SSO` are now build args (`docker compose --env-file .env.local up -d --build`), so sign-in, editing members and uploads work in the browser; the build stops when they are missing. The image now contains `docs/schema.sql` and `docs/migrations/`, so `/setup` and `/dashboard/upgrade` work. README has a "Run with Docker" section.
- Dashboard page titles end with the site name, and the gallery title uses `SITE_NAME` instead of a hard-coded "Gia Phả OS".
- README examples use a placeholder domain (`your-domain.vercel.app`) instead of a real-looking project URL; the demo is giapha-os.homielab.com.
- A death anniversary on day 30 of a lunar month no longer disappears in years where that month has 29 days: it falls on day 29.
- A death in a leap month keeps its leap month: the anniversary falls in the leap month in years that have it, otherwise in the regular month.
- CSV import keeps text columns as text: phone numbers keep their leading zero, ids and dates are no longer turned into numbers or dates. Only the number and yes/no columns of `persons.csv` are converted.
- Kinship terms through marriage: no more double spaces ("Em vợ (họ)"), and a younger sibling's husband or wife is "Em rể" / "Em dâu" instead of "Em rể (họ)" / "Em dâu (họ)".
- Restoring a backup no longer leaves the family tree half deleted when something fails: the delete and all inserts run in one database transaction (`restore_backup` function, migration `20261026000000_add_restore_backup.sql`), so on any error the current data stays as it was. Databases that have not run the migration yet keep the old restore and show a reminder to upgrade on `/dashboard/upgrade`.
- Restoring a backup larger than 1 MB (a few thousand members) is no longer rejected by the server: server actions accept up to 25 MB, the limit of the restore file picker.
- Gallery uploads check the size (10 MB), the type (JPG, PNG, GIF, WEBP) and the file's content for both the file picker and drag-and-drop; a renamed non-image file is rejected before anything is uploaded, and the stored file extension follows the real image type instead of the file name.
- GEDCOM export puts each child in the family of its own two parents: a child of a man's second wife is no longer also linked to his first wife, and a child linked only to the father no longer becomes a child of his wife after re-import. A parent with gender "other" and no spouse keeps the link to the children.
- GEDCOM keeps adopted children adopted (`PEDI ADOPTED`) on export and import.
- GEDCOM export writes the first word of a Vietnamese name as the surname (`/Nguyễn/ Văn An`, with `SURN` and `GIVN`); import reads `SURN`/`GIVN` when present, and files from earlier versions still import as before.

### Known issues

- Lunar death dates saved before this change were computed with the Chinese calendar and are not recomputed automatically; in the years where the calendars differ they can be a day or a month off. Admins can review and fix them with the "Recompute lunar death dates" tool. A lunar date typed in by hand (with the solar date derived from it) cannot be told apart, so leave those rows unselected.
- GEDCOM has no date with a day but no month, or without a year: export keeps only the year, or leaves such a date out. Lunar dates stay in the file only as a custom `_LUNAR` tag, which other genealogy programs ignore.

## [2.4.0] - 2026-10-18

Last release before this changelog was started.
