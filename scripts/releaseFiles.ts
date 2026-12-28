import { createHash, createPublicKey, verify } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// The files of a desktop release that are made from the others (docs/desktop-release.md):
//
//   bun scripts/releaseFiles.ts <folder with the built files>
//
// It checks each update file against the public key built into the app, then writes
// `latest.json` (what the installed apps read to find a new version), `SHA256SUMS` and
// `notes.md` (the version's part of CHANGELOG.md). It publishes nothing.

const DOWNLOADS = 'https://github.com/homielab/giapha-os/releases/download'

/** What a release holds; `systems` = the ones that update themselves from the file. */
export const releaseFiles = (version: string) => [
  { name: `GiaPhaOS_${version}_universal.dmg`, systems: [] },
  {
    name: `GiaPhaOS_${version}_universal.app.tar.gz`,
    systems: ['darwin-aarch64', 'darwin-x86_64']
  },
  { name: `GiaPhaOS_${version}_x64-setup.exe`, systems: ['windows-x86_64'] }
]

const text = (base64: string) => Buffer.from(base64, 'base64').toString('utf8')

/**
 * Throws unless the app would accept the file: signed (minisign, as `tauri build` does it)
 * with the private half of `publicKey`, for this very version. Both the key and the
 * signature are the base64 texts Tauri writes.
 */
export function checkUpdate(
  file: Uint8Array,
  signature: string,
  publicKey: string,
  version: string
): void {
  // Two bytes of algorithm, eight of key id, then the key or the signature itself.
  const key = Buffer.from(text(publicKey).trim().split('\n')[1] ?? '', 'base64')
  const [, signed = '', comment = '', whole = ''] = text(signature)
    .trim()
    .split('\n')
  const own = Buffer.from(signed, 'base64')
  if (key.length !== 42) throw new Error('the public key is not a minisign key')
  if (own.length !== 74 || own.toString('latin1', 0, 2) !== 'ED') {
    throw new Error('the signature is not a minisign signature')
  }
  if (!own.subarray(2, 10).equals(key.subarray(2, 10))) {
    throw new Error('signed with another key than the one in the app')
  }
  const jwk = {
    kty: 'OKP',
    crv: 'Ed25519',
    x: key.subarray(10).toString('base64url')
  }
  const verifier = createPublicKey({ key: jwk, format: 'jwk' })
  const trusted = comment.replace(/^trusted comment: /, '')
  const valid =
    verify(
      null,
      createHash('blake2b512').update(file).digest(),
      verifier,
      own.subarray(10)
    ) &&
    verify(
      null,
      Buffer.concat([own.subarray(10), Buffer.from(trusted)]),
      verifier,
      Buffer.from(whole, 'base64')
    )
  if (!valid) throw new Error('the signature does not match the file')
  if (!trusted.split('\t').includes(`version:${version}`)) {
    throw new Error(`not signed for version ${version}`)
  }
}

/** A version's part of the changelog, without its heading; empty when it has none. */
export function changelogOf(changelog: string, version: string): string {
  const parts = changelog.split(/^## /m)
  const part = parts.find((one) => one.startsWith(`[${version}]`))
  return part?.slice(part.indexOf('\n') + 1).trim() ?? ''
}

/** The `latest.json` of Tauri's updater. */
export function updateManifest(
  version: string,
  signatures: Record<string, string>,
  date: Date
) {
  const platforms: Record<string, { url: string; signature: string }> = {}
  for (const { name, systems } of releaseFiles(version)) {
    const url = `${DOWNLOADS}/v${version}/${name}`
    for (const system of systems) {
      platforms[system] = { url, signature: signatures[name] }
    }
  }
  return {
    version,
    pub_date: date.toISOString(),
    platforms
  }
}

function main(folder: string) {
  const root = join(import.meta.dirname, '..')
  const read = (path: string) => readFileSync(join(root, path), 'utf8')
  const { version } = JSON.parse(read('package.json'))
  const { pubkey } = JSON.parse(read('src-tauri/tauri.release.conf.json'))
    .plugins.updater

  const signatures: Record<string, string> = {}
  const sums = releaseFiles(version).map(({ name, systems }) => {
    const file = readFileSync(join(folder, name))
    if (systems.length > 0) {
      signatures[name] = readFileSync(
        join(folder, `${name}.sig`),
        'utf8'
      ).trim()
      try {
        checkUpdate(file, signatures[name], pubkey, version)
      } catch (error) {
        throw new Error(`${name}: ${(error as Error).message}`, {
          cause: error
        })
      }
    }
    return `${createHash('sha256').update(file).digest('hex')}  ${name}\n`
  })

  const manifest = updateManifest(version, signatures, new Date())
  writeFileSync(
    join(folder, 'latest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`
  )
  writeFileSync(join(folder, 'SHA256SUMS'), sums.join(''))
  writeFileSync(
    join(folder, 'notes.md'),
    `${changelogOf(read('CHANGELOG.md'), version)}\n`
  )
  console.log(`Version ${version}: update files checked\n${sums.join('')}`)
}

if (import.meta.main) {
  const folder = process.argv[2]
  if (!folder) throw new Error('usage: bun scripts/releaseFiles.ts <folder>')
  main(folder)
}
