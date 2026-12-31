<p align="center">
  <img src="https://raw.githubusercontent.com/homielab/giapha-os/main/public/icon.png" alt="Gia Pha OS Icon" width="100" height="100" style="border-radius: 22%; border: 0.5px solid rgba(0,0,0,0.1);" />
</p>

# Gia Pha OS (Gia Pha Open Source)

[English](README.en.md) | [Tiếng Việt](README.md)

An open-source family genealogy application with an intuitive interface for exploring family trees, managing members, and finding Vietnamese kinship terms.

The project was created to solve a practical need: a cloud-based system that allows family members in different places to update information together, such as marriages and births, instead of relying on a single local computer. Self-hosting this open-source project gives your family full control over sensitive data rather than handing it to third-party services. I initially built it for my own family, but decided to share it publicly after receiving interest from others.

Designed primarily for Vietnamese families.

## Two ways to use it: the app and the web

There are two ways to use Gia Pha OS. "The app" is installed on a computer or a phone; "the web" is the cloud version a family hosts for itself.

|                       | App: a tree on your device                                               | Web: your family's shared tree                                                                  |
| --------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Where the data is     | In a folder on your own device                                           | On a server your family set up and runs itself                                                  |
| Who can read and edit | Whoever uses that device                                                 | The whole family, each person with an account that may read or edit                             |
| Account               | None                                                                     | Email (or a username) and password, approved by your family's administrator                     |
| Internet              | Not needed                                                               | Needed                                                                                          |
| Getting started       | Name the tree and start right away                                       | Someone in the family sets up the web version first ([Installation](docs/en/install.md))        |
| Backups               | You save backups to a file; the app reminds you when it has been a while | Whoever runs the family's server takes care of them; administrators can still download a backup |

- **The app** is made for Windows and Mac; iPhone, iPad and Android are coming soon. [Download the app](https://github.com/homielab/giapha-os/releases/latest): the `.dmg` file for a Mac, `setup.exe` for Windows 10 and 11. The Windows installer is not signed, so Windows shows a warning when you open it: choose "More info", then "Run anyway".
- **The web** is what the rest of this document covers: installed once for the whole family, and everyone signs in with a browser.
- **The app can also open your family's shared tree**: choose "Connect" on the app's start screen, type the address of the family's website (the one you open in your browser), check the name it shows, then sign in with your usual email or username and password. Rights are the same as on the web. Google and Facebook sign-in, setup and upgrades stay on the website.
- The two ways do not sync with each other: a tree on a device and a family's shared tree are separate sets of data. To move data from one to the other, back up on one side and restore on the other.
- The app sends your family data nowhere: [PRIVACY.md](PRIVACY.md).

## Documentation

| Document                                    | What it covers                                                              |
| ------------------------------------------- | --------------------------------------------------------------------------- |
| [Installation](docs/en/install.md)          | Supabase database, Vercel deploy, running locally, Docker, sign-up errors   |
| [Accounts and sign-in](docs/en/accounts.md) | First account, approving new accounts, email notifications, Google/Facebook |
| [Upgrading](docs/en/upgrade.md)             | Upgrades in the Dashboard, database migrations, updating the source code    |
| [Features in detail](docs/en/features.md)   | Lunar calendar and anniversaries, .ics files, data checks, backups, photos  |
| [GEDCOM](docs/en/gedcom.md)                 | GEDCOM export and import with Gramps, MyHeritage and other programs         |

## Key features

- **Interactive family trees**: explore the family as a Tree, Mindmap or Bubble view; drag and zoom with a mouse, touch or the keyboard; the tree opens fitted to the screen and can go full screen.
- **Image and PDF export**: export the tree as an image, a single-page PDF, or a multi-page A4/A3 PDF to print and glue together.
- **Kinship finder**: work out the correct Vietnamese form of address (Bác, Chú, Cô, Dì...) between two members.
- **Members and relationships**: details, profile photos, burial place and branch order; polygamous marriages and adopted children are supported. Press ⌘/Ctrl + K to find a member quickly.
- **Data checks**: warnings for impossible relationships, wrong dates and possible duplicates; merge two duplicate profiles.
- **Statistics and events**: birthdays, death anniversaries on the Vietnamese lunar calendar, custom events and family statistics; add them all to Google/Apple Calendar with an .ics file.
- **Ancestral hall and online incense**: an altar drawn from the family's own data (board, couplet, tablets) whose parts open their details; relatives far away offer incense, and its smoke rises for an hour for the whole family to see.
- **Profiles and family book**: print one member's profile, or the whole family tree as a book, generation by generation, with one numbered entry per family.
- **Photo gallery**: keep family photos and tag the members in them.
- **Backup and restore**: one Zip file with all data, the profile photos and the photo gallery; JSON, CSV and GEDCOM export and import as well; replace the whole tree or add a branch to the current one.
- **Security**: Admin, Editor and Member roles, with data protected by Supabase.
- **Responsive, bilingual, light and dark**: works on desktop and mobile, switches between Vietnamese and English and between a light (Men ngọc) and a dark (Sơn mài) theme, and can be added to the home screen.

Every feature in full: [docs/en/features.md](docs/en/features.md).

## Demo

- Demo: [giapha-os.homielab.com](https://giapha-os.homielab.com)
- Account: `giaphaos@homielab.com`
- Password: `giaphaos`

## Screenshots

![Family tree](docs/screenshots/tree.png)

![Kinship finder](docs/screenshots/kinship.png)

![Dark theme](docs/screenshots/tree-dark.png)

More screenshots: [docs/screenshots/](docs/screenshots/)

## Installation

The easiest way takes about 5 minutes, with no keys to copy and no commands to run:

1. Press [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fhomielab%2Fgiapha-os&project-name=giapha-os&repository-name=giapha-os&env=SITE_NAME&envDescription=The+name+shown+on+your+family+tree+site%2C+for+example%3A+Nguyen+family+tree&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22supabase%22%2C%22productSlug%22%3A%22supabase%22%7D%5D), sign in to Vercel (a GitHub account is recommended) and enter the name of your family tree.
2. At the **Supabase** step, create a new database. Vercel creates a free database and fills in every setting.
3. When the deploy finishes, open the site: the **Set up the database** page appears; press **Install the database**.
4. Register: the first account automatically becomes **admin**.

To let other people register, also follow "Let other people register" in the guide. To use an existing Supabase project, run locally or use Docker: see [docs/en/install.md](docs/en/install.md).

### Sign in with Google and Facebook

Enable Google or Facebook in Supabase (**Authentication → Sign In / Providers**), then add your domain under **Authentication → URL Configuration**. If you have not set this up, set `NEXT_PUBLIC_DISABLE_SSO=true` and deploy again. Full guide: [docs/en/accounts.md](docs/en/accounts.md#sign-in-with-google-and-facebook).

### Source code updates

When `/dashboard/upgrade` says the source code is out of date, update **the whole source code** to the latest version (do not just change `version` in `package.json`):

- **Vercel**: click **Sync fork** on GitHub and wait for Vercel to finish deploying. A repository made by the Deploy button does not have it: move to a fork once with the [step-by-step guide](docs/en/upgrade.md#source-code-updates).
- **Locally or self-hosted**: run `git pull --ff-only origin main`, `bun install` and `bun run build`, then restart the app. With Docker, run `docker compose --env-file .env.local up -d --build` again.

Then open `/dashboard/upgrade` to run any missing database migrations. Back up your data first. Details for each migration: [docs/en/upgrade.md](docs/en/upgrade.md).

## User roles

1. **Admin**: full access to the system.
2. **Editor**: can add, edit and delete member profiles and relationships.
3. **Member**: can view the family tree and statistics, and add, edit or delete the custom events they created.

Accounts registered after the first one are **Members** and wait for admin approval. See [docs/en/accounts.md](docs/en/accounts.md).

## Design

The interface uses [Vietnam UI](https://vui.homielab.com) (`@homielab/vui`), a design system drawn from Vietnamese celadon, lacquer and the lotus. Rules for UI changes: [DESIGN.md](DESIGN.md).

## Contributing

Issue reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Found a security problem? Report it privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## Disclaimer and privacy

> **This project provides source code only. The author does not collect or store any personal data.**

- **Fully self-hosted:** all family tree data (names, birth dates, relationships, contact information and more) is stored **in your own Supabase account**. The project author has no access to that database.
- **No data collection:** the source code includes no analytics, tracking or telemetry.
- **You control your data:** you can delete, export or move it at any time.
- **Public demo:** the demo at `giapha-os.homielab.com` uses fictional sample data. Do not enter real personal information on the demo site.

The full promise, including the desktop app: [PRIVACY.md](PRIVACY.md).

## License

This project is distributed under the [MIT License](LICENSE). Copyright (c) 2026 HomieLab.
