# Releasing the desktop app

The web version and the desktop app share one version, the one in `package.json`. Pushing the tag `v<version>` starts two workflows:

- `test.yml`: lint, types, unit tests and the Docker image, once per tag.
- `release.yml`: builds the app on macOS and Windows and, once `test.yml` has passed for the same tag, publishes a GitHub release.

Started by hand (Actions → Release → Run workflow, on any branch or tag), `release.yml` is a trial run: the same builds, signatures and checks, and nothing is published. Its files stay with the run. Do one before the tag.

## What a release holds

| File                                | For                                                                                                   |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GiaPhaOS_<v>_universal.dmg`        | Mac, Apple silicon and Intel: signed with a Developer ID and notarized.                               |
| `GiaPhaOS_<v>_x64-setup.exe`        | Windows 10 and 11. Not signed, so Windows shows a warning; also the file the app updates itself with. |
| `GiaPhaOS_<v>_universal.app.tar.gz` | The file the Mac app updates itself with.                                                             |
| `latest.json`                       | What an installed app reads to find the new version, with the signature of each update file.          |
| `SHA256SUMS`                        | The checksums of the downloads.                                                                       |

The Microsoft Store package is not part of the release: it is the run's `microsoft-store` artifact, uploaded by hand in Partner Center.

## How the app updates itself

`src-tauri/tauri.release.conf.json` is laid over `tauri.conf.json` for the published builds only. It turns on the Cargo feature `self-update`, names the address of `latest.json` and holds the public update key. At start the app asks once for a newer version (`components/layout/UpdateNotice.tsx`) and installs it only when the user agrees. The updater refuses a file that is not signed with the update key for that very version.

Every other build, from source or for the Microsoft Store, has no updater in it and never asks.

## Secrets

`release.yml` stops in its first job and names what is missing.

| Secret                                                                      | What it is                                                                          |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY` | The Developer ID Application certificate (`.p12` in base64), its password, its name |
| `APPLE_API_KEY`, `APPLE_API_ISSUER`, `APPLE_API_KEY_P8`                     | The App Store Connect key for notarization: its id, its issuer, the `.p8` text      |
| `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`           | The private update key (the content of the key file) and its password               |

## The update key

Made once:

```bash
bun run tauri signer generate -w ~/giapha-os-update.key
```

The public half (`~/giapha-os-update.key.pub`) goes into `plugins.updater.pubkey` of `src-tauri/tauri.release.conf.json`, the private half into the secrets above. Keep a copy of the private key and its password somewhere safe: installed apps accept updates from this key only, so without it their users have to download the app again by hand.

A fork that publishes its own app needs its own key, its own `endpoints` address in that file, its own address in `scripts/releaseFiles.ts`, and its repository name in the first job of `release.yml`.

## The Microsoft Store package

Tauri has no MSIX output. `src-tauri/msix/build-msix.ps1` (on Windows, with the Windows SDK) runs `tauri build --no-bundle --features microsoft-store`, puts the program next to `AppxManifest.xml` and the logos, and packs them with `makeappx`. The package is unsigned, because the Store signs what it publishes. `-Install` also signs a copy with a throwaway certificate, installs it, starts it, and removes it again.

Windows deletes a packaged app's AppData when the app is uninstalled, so this build (Cargo feature `microsoft-store`) keeps the family trees in `%USERPROFILE%\GiaPhaOS`, and "My family trees" says so. Every other build uses the system's folder for app data; `GIAPHA_OS_DATA_DIR` wins in all of them. `-Install` fails when that folder is missing after the start or gone after the uninstall, then deletes it. It refuses to run on a computer where the folder already exists, because it may hold real family trees.

The choice of the folder has its own test: `cargo test --manifest-path src-tauri/Cargo.toml --lib` (the release workflow runs it on macOS).

`Name` and `Publisher` in `AppxManifest.xml` must be the ones Partner Center shows under "Product identity"; the Store refuses a package with others.

## Building the published app on your own machine

```bash
bun run tauri build --config src-tauri/tauri.release.conf.json
```

This needs a key in `pubkey` and its private half in `TAURI_SIGNING_PRIVATE_KEY`. For a trial, make a throwaway key and pass its public half with a second `--config '{"plugins":{"updater":{"pubkey":"…"}}}'`.
