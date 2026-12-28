import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

import { Glob } from 'bun'
import { describe, expect, test } from 'bun:test'
import ts from 'typescript'

// On the server, everything a 'use client' file exports is a reference for React to pass
// on, not the value: a component can be rendered, but a constant is empty, without any
// error. So server files take only components from such files. The type-check cannot see
// this, and neither can a test that imports the file as an ordinary module.

const root = path.join(import.meta.dir, '..')
// Capitalized; all capitals is a constant, but one letter (`T`) is a component.
const COMPONENT = /^[A-Z]([A-Za-z0-9]*[a-z][A-Za-z0-9]*)?$/

type Import = { names: string[]; file: string }
type Source = { client: boolean; imports: Import[] }

function resolve(from: string, name: string): string | null {
  const base = name.startsWith('@/')
    ? path.join(root, name.slice(2))
    : name.startsWith('.')
      ? path.join(path.dirname(from), name)
      : null
  if (!base) return null
  const tries = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
  const found = tries.map((end) => base + end)
  return found.find((f) => existsSync(f) && statSync(f).isFile()) ?? null
}

/** The names a file takes as values; types are gone when the code runs. */
function parse(file: string, code: string): Source {
  const tree = ts.createSourceFile(file, code, ts.ScriptTarget.Latest)
  const first = tree.statements[0]
  const client =
    !!first &&
    ts.isExpressionStatement(first) &&
    ts.isStringLiteral(first.expression) &&
    first.expression.text === 'use client'
  const imports: Import[] = []
  for (const node of tree.statements) {
    const names: string[] = []
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause
      if (clause?.isTypeOnly) continue
      // The local name of a default import says what it is.
      if (clause?.name) names.push(clause.name.text)
      const bindings = clause?.namedBindings
      if (bindings && ts.isNamespaceImport(bindings)) names.push('*')
      else if (bindings)
        for (const item of bindings.elements)
          if (!item.isTypeOnly)
            names.push((item.propertyName ?? item.name).text)
      if (clause && names.length === 0) continue
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      if (node.isTypeOnly) continue
      if (node.exportClause && ts.isNamedExports(node.exportClause)) {
        for (const item of node.exportClause.elements)
          if (!item.isTypeOnly)
            names.push((item.propertyName ?? item.name).text)
      } else names.push('*')
    } else continue
    const target = resolve(
      file,
      (node.moduleSpecifier as ts.StringLiteral).text
    )
    if (target) imports.push({ names, file: target })
  }
  return { client, imports }
}

/** Follows the imports of the server's entry files, up to the first 'use client' file. */
function clientValues(entries: string[], read: (file: string) => string) {
  const wrong: string[] = []
  const queue = [...entries]
  const seen = new Set(queue)
  const parsed = new Map<string, Source>()
  const source = (file: string) => {
    if (!parsed.has(file)) parsed.set(file, parse(file, read(file)))
    return parsed.get(file)!
  }
  for (const file of queue) {
    if (!/\.tsx?$/.test(file) || source(file).client) continue
    for (const { names, file: target } of source(file).imports) {
      if (/\.tsx?$/.test(target) && source(target).client)
        for (const name of names.filter((n) => !COMPONENT.test(n)))
          wrong.push(
            `${path.relative(root, file)}: ${name} from ${path.relative(root, target)}`
          )
      if (!seen.has(target)) {
        seen.add(target)
        queue.push(target)
      }
    }
  }
  return { wrong, seen }
}

const read = (file: string) => readFileSync(file, 'utf8')
const layout = path.join(root, 'app/dashboard/layout.cloud.tsx')

describe('server files and the constants of client files', () => {
  test('no server file takes a constant from a client file', () => {
    const entries = [...new Glob('app/**/*.{ts,tsx}').scanSync(root)]
      .filter((file) => !/\.test\.tsx?$/.test(file))
      .map((file) => path.join(root, file))
    const { wrong, seen } = clientValues(entries, read)
    expect(seen.has(layout)).toBe(true)
    expect(wrong).toEqual([])
  })

  test('one that does is found', () => {
    const provider = path.join(root, 'lib/data/AppConfigProvider.tsx')
    const code = `import { AppConfigProvider, WEB_FEATURES, type AppConfig } from '@/lib/data/AppConfigProvider'\n`
    const { wrong } = clientValues([layout], (file) =>
      file === layout ? code : read(file)
    )
    expect(wrong).toEqual([
      `app/dashboard/layout.cloud.tsx: WEB_FEATURES from ${path.relative(root, provider)}`
    ])
  })
})
