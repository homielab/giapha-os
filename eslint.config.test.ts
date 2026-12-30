import { describe, expect, setDefaultTimeout, test } from 'bun:test'
import { ESLint } from 'eslint'

// The layer rules of docs/architecture.md, checked on files that don't exist on disk.
const eslint = new ESLint({ cwd: import.meta.dir })

// ESLint loads its config and plugins on the first call: over bun's 5 s on a busy machine.
setDefaultTimeout(60_000)

async function restricted(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath })
  return result.messages.filter((m) => m.ruleId === 'no-restricted-imports')
    .length
}

const supabase = `import { createClient } from '@supabase/supabase-js'\nexport const c = createClient\n`

describe('layer import rules', () => {
  test('nothing outside connectors/cloud imports Supabase', async () => {
    for (const file of [
      'app/dashboard/layer-rule/page.tsx',
      'app/api/health/route.cloud.ts',
      'components/LayerRule.tsx',
      'components/layout/UserProvider.tsx',
      'hooks/useLayerRule.ts',
      'lib/layerRule.ts',
      'utils/layerRule.ts',
      'connectors/local/layerRule.ts',
      'connectors/contract/layerRule.test.ts',
      'proxy.cloud.ts'
    ]) {
      expect(await restricted(file, supabase)).toBe(1)
    }
  })

  test('repositories and services cannot import Supabase or a concrete connector', async () => {
    expect(await restricted('repositories/layerRule.ts', supabase)).toBe(1)
    expect(await restricted('services/layerRule.ts', supabase)).toBe(1)
    for (const source of [
      '@/connectors/cloud',
      '@/connectors/local/db',
      '../connectors/cloud',
      '@/connectors/cloud/client'
    ]) {
      const code = `import * as x from '${source}'\nexport default x\n`
      expect(await restricted('repositories/layerRule.ts', code)).toBe(1)
      expect(await restricted('services/layerRule.ts', code)).toBe(1)
    }
    const allowed = `import * as x from '@/connectors'\nimport * as y from '@/core'\nexport default [x, y]\n`
    expect(await restricted('services/layerRule.ts', allowed)).toBe(0)
  })

  test('core imports only core', async () => {
    for (const source of [
      '@/utils/dateHelpers',
      '@/repositories',
      'react',
      '@supabase/supabase-js'
    ]) {
      const code = `import * as x from '${source}'\nexport default x\n`
      expect(await restricted('core/layerRule.ts', code)).toBe(1)
    }
    const allowed = `import * as x from '@/core/schema'\nimport * as y from './dates'\nexport default [x, y]\n`
    expect(await restricted('core/layerRule.ts', allowed)).toBe(0)
  })

  test('connectors/cloud may import Supabase', async () => {
    expect(await restricted('connectors/cloud/layerRule.ts', supabase)).toBe(0)
  })
})

describe('hand-written component classes', () => {
  const refused = async (filePath: string, attribute: string) => {
    const code = `export const x = (on: boolean) => <div className=${attribute}>{String(on)}</div>\n`
    const [result] = await eslint.lintText(code, { filePath })
    return result.messages.filter((m) => m.ruleId === 'no-restricted-syntax')
      .length
  }
  const anywhere = 'components/LayerRule.tsx'

  test('a class that a component brings is refused', async () => {
    for (const name of [
      'vui-btn',
      'vui-input',
      'vui-select',
      'vui-dialog',
      'vui-menu',
      'vui-menu-item',
      'vui-alert',
      'vui-card',
      'vui-toggle'
    ]) {
      expect(await refused(anywhere, `'mt-2 ${name}'`)).toBe(1)
      expect(await refused(anywhere, `{\`${name} \${on ? 'a' : 'b'}\`}`)).toBe(
        1
      )
    }
  })

  test('other classes and selectors that style a component are fine', async () => {
    for (const name of ['vui-table-muted', 'vui-label', '[&>.vui-card]:p-4'])
      expect(await refused(anywhere, `'${name}'`)).toBe(0)
  })

  test('an exception covers its own classes only', async () => {
    const file = 'components/home/FeatureCards.tsx'
    expect(await refused(file, `'enter vui-card'`)).toBe(0)
    expect(await refused(file, `'vui-card-body'`)).toBe(1)
    expect(await refused(file, `'vui-card vui-btn'`)).toBe(1)
  })
})
