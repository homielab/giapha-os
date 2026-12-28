import { createHash, generateKeyPairSync, sign } from 'node:crypto'

import { describe, expect, test } from 'bun:test'

import {
  changelogOf,
  checkUpdate,
  releaseFiles,
  updateManifest
} from './releaseFiles'

const base64 = (text: string) => Buffer.from(text).toString('base64')

/** A key pair and its signatures, in the texts `tauri signer` and `tauri build` write. */
function signer(id: string) {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const raw = Buffer.from(publicKey.export({ format: 'jwk' }).x!, 'base64url')
  const publicLine = Buffer.concat([Buffer.from(`Ed${id}`), raw])
  return {
    publicKey: base64(
      `untrusted comment: key\n${publicLine.toString('base64')}\n`
    ),
    sign(file: Uint8Array, version: string) {
      const own = sign(
        null,
        createHash('blake2b512').update(file).digest(),
        privateKey
      )
      const trusted = `timestamp:1\tfile:app\tversion:${version}`
      const whole = sign(
        null,
        Buffer.concat([own, Buffer.from(trusted)]),
        privateKey
      )
      const line = Buffer.concat([Buffer.from(`ED${id}`), own])
      return base64(
        `untrusted comment: signature\n${line.toString('base64')}\ntrusted comment: ${trusted}\n${whole.toString('base64')}\n`
      )
    }
  }
}

describe('checkUpdate', () => {
  const key = signer('12345678')
  const file = Buffer.from('the app')
  const signature = key.sign(file, '3.0.0')

  test('accepts a file signed for the version with the key of the app', () => {
    expect(() =>
      checkUpdate(file, signature, key.publicKey, '3.0.0')
    ).not.toThrow()
  })

  test('refuses what the installed app would refuse', () => {
    const changed = Buffer.from('another app')
    expect(() =>
      checkUpdate(changed, signature, key.publicKey, '3.0.0')
    ).toThrow('does not match')
    expect(() => checkUpdate(file, signature, key.publicKey, '3.0.1')).toThrow(
      'version 3.0.1'
    )
    expect(() =>
      checkUpdate(file, signature, signer('87654321').publicKey, '3.0.0')
    ).toThrow('another key')
    expect(() =>
      checkUpdate(file, signature, signer('12345678').publicKey, '3.0.0')
    ).toThrow('does not match')
  })

  test('refuses a changed version in the signature', () => {
    const forged = base64(
      Buffer.from(signature, 'base64')
        .toString()
        .replace('version:3.0.0', 'version:9.0.0')
    )
    expect(() => checkUpdate(file, forged, key.publicKey, '9.0.0')).toThrow(
      'does not match'
    )
  })

  test('refuses a missing key or signature', () => {
    expect(() => checkUpdate(file, signature, '', '3.0.0')).toThrow(
      'public key'
    )
    expect(() => checkUpdate(file, '', key.publicKey, '3.0.0')).toThrow(
      'signature'
    )
  })
})

test('the manifest names a signed file of the release for every system', () => {
  const files = releaseFiles('3.0.0')
  const signatures = Object.fromEntries(
    files.map(({ name }) => [name, `signature of ${name}`])
  )
  const { version, platforms } = updateManifest(
    '3.0.0',
    signatures,
    new Date(0)
  )

  expect(version).toBe('3.0.0')
  expect(Object.keys(platforms).sort()).toEqual([
    'darwin-aarch64',
    'darwin-x86_64',
    'windows-x86_64'
  ])
  for (const { url, signature } of Object.values(platforms)) {
    const name = url.split('/').pop()!
    expect(url).toContain('/v3.0.0/')
    expect(signature).toBe(`signature of ${name}`)
  }
})

test('the release notes are the part of the version only', () => {
  const changelog =
    '# Changelog\n\n## [Unreleased]\n\n- later\n\n## [3.0.0] - 2027-01-01\n\n### Added\n\n- now\n\n## [2.0.0]\n\n- before\n'
  expect(changelogOf(changelog, '3.0.0')).toBe('### Added\n\n- now')
  expect(changelogOf(changelog, '4.0.0')).toBe('')
})
